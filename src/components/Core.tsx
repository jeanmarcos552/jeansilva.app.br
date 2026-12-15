"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { AdditiveBlending, Color, Group, Vector3 } from "three"

type CoreProps = {
  paused: boolean
  busy: boolean
  topic?: string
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

function Particles({ paused, drag, busy, topic }: CoreProps) {
  const cloud = useMemo(() => makeCloud(), [])
  const group = useRef<Group>(null)
  const rotation = useRef(0)
  useFrame(({ pointer }, delta) => {
    const object = group.current!
    if (!paused) rotation.current += Math.min(delta, 0.06) * (busy ? 1.5 : 0.105)
    object.rotation.set(0.13 + drag.y - pointer.y * 0.16, drag.x + pointer.x * 0.16, -0.06)
    object.children[0].rotation.y = rotation.current + (topic?.length ?? 0) * 0.24
  })
  return (
    <group ref={group}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[cloud.positions, 3]}/>
          <bufferAttribute attach="attributes-color" args={[cloud.colors, 3]}/>
          <bufferAttribute attach="attributes-size" args={[cloud.sizes, 1]}/>
        </bufferGeometry>
        <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
          vertexShader={`
            attribute float size;
            attribute vec3 color;
            varying vec3 tint;
            varying float brightness;
            void main() {
              vec4 view = modelViewMatrix * vec4(position, 1.);
              gl_Position = projectionMatrix * view;
              gl_PointSize = max(1., size * 11. / -view.z);
              brightness = 1. - smoothstep(5.0, 8.6, -view.z);
              tint = color;
            }
          `}
          fragmentShader={`
            varying vec3 tint;
            varying float brightness;
            void main() {
              float d = distance(gl_PointCoord, vec2(.5));
              float glow = exp(-d * d * 15.);
              gl_FragColor = vec4(tint, glow * (.24 + .76 * brightness));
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
