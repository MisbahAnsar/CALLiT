"use client"

import { useEffect, useRef } from "react"

export function Arena() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let stopped = false
    let dispose = () => {}

    void import("three").then((THREE) => {
      if (stopped) return
      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 40)
      camera.position.set(0, 0.4, 9)

      function ring(count: number, radius: number, color: number, size: number) {
        const positions = new Float32Array(count * 3)
        for (let i = 0; i < count; i += 1) {
          const angle = (i / count) * Math.PI * 2
          const wobble = 1 + ((i % 5) - 2) * 0.03
          positions[i * 3] = Math.cos(angle) * radius * wobble
          positions[i * 3 + 1] = Math.sin(angle * 2) * 0.28
          positions[i * 3 + 2] = Math.sin(angle) * radius * 0.42
        }
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
        const material = new THREE.PointsMaterial({
          color,
          size,
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
        })
        return { points: new THREE.Points(geometry, material), geometry, material }
      }

      const gold = ring(420, 3.4, 0xf5c451, 0.045)
      const live = ring(180, 2.1, 0x3dff9a, 0.06)
      scene.add(gold.points, live.points)

      const resize = () => {
        const width = window.innerWidth
        const height = window.innerHeight
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
      resize()
      window.addEventListener("resize", resize)

      let frame = 0
      const tick = () => {
        frame = requestAnimationFrame(tick)
        if (document.hidden) return
        const t = performance.now() * 0.001
        gold.points.rotation.y = t * 0.12
        live.points.rotation.y = -t * 0.18
        gold.points.rotation.x = Math.sin(t * 0.3) * 0.08
        renderer.render(scene, camera)
      }
      tick()
      canvas.style.opacity = "1"

      dispose = () => {
        cancelAnimationFrame(frame)
        window.removeEventListener("resize", resize)
        gold.geometry.dispose()
        gold.material.dispose()
        live.geometry.dispose()
        live.material.dispose()
        renderer.dispose()
      }
    })

    return () => {
      stopped = true
      dispose()
    }
  }, [])

  return <canvas ref={ref} className="arena-canvas" aria-hidden="true" />
}
