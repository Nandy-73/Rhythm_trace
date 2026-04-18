"use client"

import { useRef, useEffect, useCallback } from "react"

interface Point {
  x: number
  y: number
}

interface GameCanvasProps {
  pathPoints: Point[]
  playerPosition: Point
  isOnTrack: boolean
  pathProgress: number
  checkpoints: Point[]
  activeCheckpoint: number | null
}

export function GameCanvas({
  pathPoints,
  playerPosition,
  isOnTrack,
  pathProgress,
  checkpoints,
  activeCheckpoint,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationFrameRef = useRef<number>(0)
  const timeRef = useRef(0)

  const drawPath = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
      if (pathPoints.length < 2) return

      // Draw path glow layers
      const glowLayers = [
        { blur: 30, alpha: 0.1 },
        { blur: 20, alpha: 0.2 },
        { blur: 10, alpha: 0.4 },
        { blur: 5, alpha: 0.6 },
        { blur: 2, alpha: 1 },
      ]

      glowLayers.forEach((layer) => {
        ctx.save()
        ctx.filter = `blur(${layer.blur}px)`
        ctx.globalAlpha = layer.alpha

        ctx.beginPath()
        ctx.moveTo(pathPoints[0].x * width, pathPoints[0].y * height)

        for (let i = 1; i < pathPoints.length; i++) {
          ctx.lineTo(pathPoints[i].x * width, pathPoints[i].y * height)
        }

        const baseColor = isOnTrack ? "#00ffff" : "#ff4444"
        const pulseIntensity = 0.7 + 0.3 * Math.sin(time * 0.003)
        ctx.strokeStyle = baseColor
        ctx.lineWidth = 4 * pulseIntensity
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        ctx.stroke()
        ctx.restore()
      })

      // Draw progress overlay
      if (pathProgress > 0) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(pathPoints[0].x * width, pathPoints[0].y * height)

        const progressIndex = Math.floor(pathProgress * (pathPoints.length - 1))
        for (let i = 1; i <= progressIndex; i++) {
          ctx.lineTo(pathPoints[i].x * width, pathPoints[i].y * height)
        }

        const gradient = ctx.createLinearGradient(0, 0, width, height)
        gradient.addColorStop(0, "#00ff88")
        gradient.addColorStop(0.5, "#00ffff")
        gradient.addColorStop(1, "#ff00ff")
        ctx.strokeStyle = gradient
        ctx.lineWidth = 6
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        ctx.filter = "blur(2px)"
        ctx.stroke()
        ctx.restore()
      }
    },
    [pathPoints, isOnTrack, pathProgress]
  )

  const drawCheckpoints = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
      checkpoints.forEach((checkpoint, index) => {
        const x = checkpoint.x * width
        const y = checkpoint.y * height
        const isActive = activeCheckpoint === index
        const pulseScale = 1 + 0.2 * Math.sin(time * 0.005 + index)

        // Outer glow
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, 25 * pulseScale, 0, Math.PI * 2)
        const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, 25 * pulseScale)
        glowGradient.addColorStop(0, isActive ? "rgba(255, 255, 0, 0.8)" : "rgba(255, 0, 255, 0.4)")
        glowGradient.addColorStop(1, "rgba(0, 0, 0, 0)")
        ctx.fillStyle = glowGradient
        ctx.fill()
        ctx.restore()

        // Inner circle
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, 8, 0, Math.PI * 2)
        ctx.fillStyle = isActive ? "#ffff00" : "#ff00ff"
        ctx.fill()
        ctx.strokeStyle = "#ffffff"
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
      })
    },
    [checkpoints, activeCheckpoint]
  )

  const drawPlayer = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
      const x = playerPosition.x
      const y = playerPosition.y
      const pulseRadius = 12 + 3 * Math.sin(time * 0.008)

      // Outer glow rings
      for (let i = 3; i >= 0; i--) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, pulseRadius + i * 8, 0, Math.PI * 2)
        const alpha = (3 - i) * 0.1
        ctx.strokeStyle = isOnTrack ? `rgba(0, 255, 255, ${alpha})` : `rgba(255, 68, 68, ${alpha})`
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
      }

      // Main player circle
      ctx.save()
      ctx.beginPath()
      ctx.arc(x, y, pulseRadius, 0, Math.PI * 2)
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, pulseRadius)
      if (isOnTrack) {
        gradient.addColorStop(0, "#ffffff")
        gradient.addColorStop(0.5, "#00ffff")
        gradient.addColorStop(1, "#0088ff")
      } else {
        gradient.addColorStop(0, "#ffffff")
        gradient.addColorStop(0.5, "#ff4444")
        gradient.addColorStop(1, "#ff0000")
      }
      ctx.fillStyle = gradient
      ctx.fill()
      ctx.restore()

      // Center dot
      ctx.save()
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fillStyle = "#ffffff"
      ctx.fill()
      ctx.restore()
    },
    [playerPosition, isOnTrack]
  )

  const drawGrid = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.save()
    ctx.strokeStyle = "rgba(0, 255, 255, 0.05)"
    ctx.lineWidth = 1

    const gridSize = 50
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
    ctx.restore()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const animate = (timestamp: number) => {
      timeRef.current = timestamp
      const { width, height } = canvas

      // Clear canvas
      ctx.fillStyle = "rgba(8, 8, 20, 1)"
      ctx.fillRect(0, 0, width, height)

      // Draw elements
      drawGrid(ctx, width, height)
      drawPath(ctx, width, height, timestamp)
      drawCheckpoints(ctx, width, height, timestamp)
      drawPlayer(ctx, width, height, timestamp)

      animationFrameRef.current = requestAnimationFrame(animate)
    }

    animationFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [drawPath, drawCheckpoints, drawPlayer, drawGrid])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.scale(dpr, dpr)
      }
    }

    resizeCanvas()
    window.addEventListener("resize", resizeCanvas)
    return () => window.removeEventListener("resize", resizeCanvas)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ width: "100%", height: "100%" }}
    />
  )
}
