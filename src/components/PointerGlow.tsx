"use client"

import { useEffect, useRef } from "react"

export function PointerGlow() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const glow = ref.current
    if (!glow) return

    const enabled = window.matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)")
    let x = 0
    let y = 0
    let frame: number | undefined

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !enabled.matches) return
      x = event.clientX
      y = event.clientY
      if (frame !== undefined) return
      frame = window.requestAnimationFrame(() => {
        frame = undefined
        glow!.style.transform = "translate3d(" + x + "px, " + y + "px, 0)"
        glow!.dataset.active = "true"
      })
    }

    function hide() {
      if (frame !== undefined) window.cancelAnimationFrame(frame)
      frame = undefined
      delete glow!.dataset.active
    }

    window.addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", hide)
    window.addEventListener("blur", hide)
    enabled.addEventListener("change", hide)
    return () => {
      hide()
      window.removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", hide)
      window.removeEventListener("blur", hide)
      enabled.removeEventListener("change", hide)
    }
  }, [])

  return <div className="pointer-glow" ref={ref} aria-hidden="true" />
}
