"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { AdditiveBlending, Color, Group, MathUtils, ShaderMaterial, Vector2, Vector3 } from "three"

export type CorePhase = "idle" | "thinking" | "done"

type CoreProps = {
  paused: boolean
  phase: CorePhase
  focus: readonly [number, number]
  drag: { x: number, y: number }
}

// A warped spherical mesh with a finer band of particles on each crest.
function makeCloud() {
  const positions: number[] = []
  const colors: number[] = []
  const sizes: number[] = []
  const tau = Math.PI * 2
  let seed = 1187
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function point(x: number, y: number, z: number, color: Color, size: number) {
    positions.push(x, y, z)
    colors.push(color.r, color.g, color.b)
    sizes.push(size)
  }

  const blue = new Color("#277eff")
  const cyan = new Color("#73eeff")
  const purple = new Color("#8563ff")
  for (let row = 1; row < 155; row++) {
    const latitude = Math.PI * row / 155
    const n = Math.ceil(305 * Math.sin(latitude))
    for (let i = 0; i < n; i++) {
      const angle = tau * i / n + 0.35 * Math.sin(3 * latitude)
      const wave = Math.sin(4 * latitude + 2 * angle) * Math.sin(latitude)
      const phi = latitude + wave * 0.22 + 0.14 * Math.cos(3 * angle - latitude) * Math.sin(latitude)
      const radius = 1.52 + 0.19 * wave + 0.1 * Math.cos(6 * phi - angle) + random() * 0.015
      const x = radius * Math.sin(phi) * Math.cos(angle)
      const y = radius * Math.cos(phi)
      const z = radius * Math.sin(phi) * Math.sin(angle)
      const color = blue.clone().lerp(y > 0 ? cyan : purple, Math.pow(Math.abs(wave), 3))
      color.multiplyScalar(0.68 + random() * 0.93)
      point(x, y, z, color, 0.8 + random() * 1.3)
      if (random() < 0.008) point(x, y, z, cyan, 6)
    }
  }
  // Inclined elliptical orbits, with bright points spaced along their paths.
  for (let ring = 0; ring < 7; ring++) {
    const radius = 2.04 + ring * 0.052
    for (let i = 0; i < 1150; i++) {
      const a = tau * i / 1150
      const p = new Vector3(radius * Math.cos(a), 0, radius * Math.sin(a))
      p.applyAxisAngle(new Vector3(1, 0, 0), 0.17 + ring * 0.055)
      p.applyAxisAngle(new Vector3(0, 0, 1), 0.36 + 0.065 * Math.sin(ring))
      const color = blue.clone().lerp(cyan, random() * 0.7)
      point(p.x, p.y, p.z, color, random() < 0.0025 ? 7 : 0.85)
    }
  }
  for (let i = 0; i < 1900; i++) {
    const p = new Vector3().setFromSphericalCoords(1.52 + random() ** 2 * 1.3, Math.acos(random() * 2 - 1), tau * random())
    point(p.x, p.y, p.z, blue.clone().lerp(cyan, random()), 0.6 + random() ** 4 * 2.6)
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors), sizes: new Float32Array(sizes) }
}

function Particles({ paused, drag, phase, focus }: CoreProps) {
  const cloud = useMemo(() => makeCloud(), [])
  const uniforms = useMemo(() => ({
    warm: { value: 0 },
    success: { value: 0 },
    pulse: { value: 0 },
    focusCenter: { value: new Vector2() },
  }), [])
  const group = useRef<Group>(null)
  const material = useRef<ShaderMaterial>(null)
  const rotation = useRef(0)
  const speed = useRef(0.105)
  const pulseTime = useRef(0)
  const invalidate = useThree(state => state.invalidate)

  useEffect(() => { invalidate() }, [invalidate, paused, phase, focus, drag])

  useFrame(({ pointer }, delta) => {
    const object = group.current
    const shader = material.current?.uniforms
    if (!object || !shader) return

    const dt = Math.min(delta, 0.06)
    const thinking = phase === "thinking"
    const blend = paused ? 1 : 1 - Math.exp(-dt * 6)
    shader.warm.value = MathUtils.lerp(shader.warm.value, Number(thinking), blend)
    shader.success.value = MathUtils.lerp(shader.success.value, Number(phase === "done"), blend)
    const center = shader.focusCenter.value as Vector2
    center.set(MathUtils.lerp(center.x, focus[0], blend), MathUtils.lerp(center.y, focus[1], blend))

    if (!paused) {
      speed.current = MathUtils.damp(speed.current, thinking ? 0.28 : 0.105, 3, dt)
      rotation.current += dt * speed.current
      pulseTime.current = thinking ? pulseTime.current + dt : 0
    }
    shader.pulse.value = paused ? 0 : (1 - Math.cos(pulseTime.current * 2.7)) * 0.5
    object.scale.setScalar(1 + shader.warm.value * shader.pulse.value * 0.02)
    object.rotation.set(0.13 + drag.y - pointer.y * 0.16, drag.x + pointer.x * 0.16, -0.06)
    object.children[0].rotation.y = rotation.current
  })
  return (
    <group ref={group}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[cloud.positions, 3]}/>
          <bufferAttribute attach="attributes-color" args={[cloud.colors, 3]}/>
          <bufferAttribute attach="attributes-size" args={[cloud.sizes, 1]}/>
        </bufferGeometry>
        <shaderMaterial ref={material} uniforms={uniforms} transparent depthWrite={false} blending={AdditiveBlending}
          vertexShader={`
            attribute float size;
            attribute vec3 color;
            uniform float warm;
            uniform float success;
            uniform float pulse;
            uniform vec2 focusCenter;
            varying vec3 tint;
            varying float brightness;
            varying float emphasis;
            void main() {
              vec4 view = modelViewMatrix * vec4(position, 1.);
              gl_Position = projectionMatrix * view;
              brightness = 1. - smoothstep(5.0, 8.6, -view.z);
              float front = 1. - smoothstep(5.65, 6.85, -view.z);
              float region = 1. - smoothstep(0.12, 0.65, distance(view.xy, focusCenter));
              emphasis = region * front * min(1., warm + success * 0.42);
              gl_PointSize = max(1., size * 11. / -view.z) * (1. + emphasis * (0.34 + warm * pulse * 0.13));
              float luminosity = max(color.r, max(color.g, color.b));
              tint = mix(color, vec3(1., 0.72, 0.28) * luminosity, warm * 0.78);
              tint = mix(tint, vec3(0.24, 0.92, 0.61) * luminosity, success * 0.82);
              tint = mix(tint, mix(vec3(1., 0.92, 0.61), vec3(0.58, 1., 0.76), success), emphasis * 0.55);
            }
          `}
          fragmentShader={`
            uniform float warm;
            uniform float pulse;
            varying vec3 tint;
            varying float brightness;
            varying float emphasis;
            void main() {
              float d = distance(gl_PointCoord, vec2(.5));
              float glow = exp(-d * d * 15.);
              float intensity = 1. - warm * 0.14 + emphasis * (0.65 + warm * pulse * 0.24);
              gl_FragColor = vec4(tint, glow * (.24 + .76 * brightness) * intensity);
            }
          `}/>
      </points>
    </group>
  )
}

export default function Core(props: CoreProps) {
  return <Canvas camera={{ position: [0, 0, 7], fov: 43 }} dpr={[1, 1.5]}
    frameloop={props.paused ? "demand" : "always"} gl={{ alpha: true, antialias: false }}
    fallback={<div className="fallback"/>}>
    <Particles {...props}/>
  </Canvas>
}
