"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { Eye, HelpCircle, Play } from "lucide-react"
import { GameCanvas } from "./game-canvas"
import { GameHUD } from "./game-hud"
import { EndScreen } from "./end-screen"
import { InstructionsScreen } from "./instructions-screen"
import { useExternalInput } from "./external-input-context"
import { cn } from "@/lib/utils"

interface Point {
  x: number
  y: number
}

// Single adaptive path: smoothly transitions from gentle sine → sharp zigzag
const generateAdaptivePath = (): Point[] => {
  const points: Point[] = []
  const segments = 120

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const x = 0.07 + t * 0.86

    // Frequency increases: ~1 cycle at start → ~3.5 at end
    const phase = 2 * Math.PI * (t + 1.2 * t * t)

    // Amplitude grows slightly along the path
    const amplitude = 0.12 + t * 0.06

    // Shape blends from smooth sine (start) to sharp triangle/zigzag (end)
    const sharpness = t * t
    const sineVal = Math.sin(phase)
    const clampedSin = Math.max(-1, Math.min(1, sineVal))
    const triangleVal = (2 / Math.PI) * Math.asin(clampedSin)
    const shaped = sineVal * (1 - sharpness) + triangleVal * sharpness

    points.push({ x, y: 0.5 + shaped * amplitude })
  }

  return points
}

// Get checkpoints for zigzag path (corners)
const getZigzagCheckpoints = (points: Point[]): Point[] => {
  const checkpoints: Point[] = []
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]

    const dy1 = curr.y - prev.y
    const dy2 = next.y - curr.y

    if (Math.sign(dy1) !== Math.sign(dy2) && Math.abs(dy1) > 0.01) {
      checkpoints.push(curr)
    }
  }
  return checkpoints
}

export function RhythmTraceGame() {

  // ✅ 1. external input
  const {
    state: inputState,
    setMouseCursor,
    setExternalCursor,
    triggerExternalBlink,
    triggerMouseBlink,
    clearBlink,
    isExternalInput,
  } = useExternalInput()


  // ✅ 3. WebSocket — eye tracker sends normalized {x, y} in [0,1]
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8765")

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)

      const rect = containerRef.current?.getBoundingClientRect()

      if (rect) {
        // Convert normalized [0,1] coords to pixel coords within the container
        const x = data.x * rect.width
        const y = data.y * rect.height

        setExternalCursor(x, y)
      }

      // If the eye tracker sends a blink event
      if (data.blink) {
        triggerExternalBlink()
      }
    }

    return () => ws.close()
  }, [setExternalCursor, triggerExternalBlink])





  const containerRef = useRef<HTMLDivElement>(null)
  const [gameState, setGameState] = useState<"menu" | "instructions" | "playing" | "paused" | "finished">("menu")
  const gameCompletedRef = useRef(false)
  const [pathPoints, setPathPoints] = useState<Point[]>([])
  const [checkpoints, setCheckpoints] = useState<Point[]>([])
  const [isOnTrack, setIsOnTrack] = useState(true)
  const [internalAccuracy, setInternalAccuracy] = useState(50)
  const [score, setScore] = useState(0)
  const [pathProgress, setPathProgress] = useState(0)
  const [activeCheckpoint, setActiveCheckpoint] = useState<number | null>(null)
  const [shouldBlink, setShouldBlink] = useState(false)
  const [blinkFeedback, setBlinkFeedback] = useState<"good" | "wrong" | "missed" | null>(null)
  const [blinkStats, setBlinkStats] = useState({ correct: 0, wrong: 0, missed: 0 })

  const accuracySamplesRef = useRef<boolean[]>([])
  const pathProgressRef = useRef(0)
  const hasReachedPathRef = useRef(false) // true once player first touches the path

  
  // Get effective values from external or internal sources
  const cursorX = inputState.cursorX
  const cursorY = inputState.cursorY
  const effectiveAccuracy = inputState.accuracy !== null ? inputState.accuracy : internalAccuracy
  const blinkTriggered = inputState.blink

  // Player position derived from cursor
  const playerPosition = { x: cursorX, y: cursorY }

  // Initialize path once
  useEffect(() => {
    const points = generateAdaptivePath()
    setPathPoints(points)
    setCheckpoints(getZigzagCheckpoints(points))
  }, [])

  // Calculate distance to path — only searches a window ahead to prevent
  // backtracking at sharp corners
  const getDistanceToPath = useCallback(
    (posX: number, posY: number, containerWidth: number, containerHeight: number) => {
      if (pathPoints.length === 0) return Infinity

      const currentIndex = Math.floor(pathProgressRef.current * (pathPoints.length - 1))
      const searchStart = Math.max(0, currentIndex - 8)
      const searchEnd = Math.min(pathPoints.length - 1, currentIndex + 25)

      let minDistance = Infinity
      let closestIndex = currentIndex

      for (let index = searchStart; index <= searchEnd; index++) {
        const point = pathPoints[index]
        const pathX = point.x * containerWidth
        const pathY = point.y * containerHeight
        const distance = Math.sqrt(Math.pow(posX - pathX, 2) + Math.pow(posY - pathY, 2))
        if (distance < minDistance) {
          minDistance = distance
          closestIndex = index
        }
      }

      const progress = closestIndex / (pathPoints.length - 1)

      // Only advance the search window when cursor is reasonably close to the path.
      // Prevents the window from sliding forward while cursor sits far away at game start.
      // Use a generous 150px so it doesn't stall near sharp end-of-path zigzags.
      if (minDistance < 150) {
        pathProgressRef.current = progress
      }

      // Only show progress bar after player has first reached the path
      if (hasReachedPathRef.current) {
        setPathProgress(pathProgressRef.current)
      }

      return minDistance
    },
    [pathPoints]
  )

  // Adaptive difficulty: threshold widens when accuracy is low, tightens when high
  // At 50% accuracy → 50px, at 100% accuracy → 28px
  const adaptiveThreshold = Math.round(Math.max(28, Math.min(50, 50 - (effectiveAccuracy - 50) * 0.44)))
  const checkpointsEnabled = effectiveAccuracy >= 75

  // Check proximity to checkpoints
  const checkCheckpointProximity = useCallback(
    (posX: number, posY: number, containerWidth: number, containerHeight: number) => {
      if (!checkpointsEnabled || checkpoints.length === 0) return

      checkpoints.forEach((checkpoint, index) => {
        const cpX = checkpoint.x * containerWidth
        const cpY = checkpoint.y * containerHeight
        const distance = Math.sqrt(Math.pow(posX - cpX, 2) + Math.pow(posY - cpY, 2))

        if (distance < 40) {
          setActiveCheckpoint(index)
          setShouldBlink(true)
        } else if (activeCheckpoint === index && distance > 60) {
          setShouldBlink(false)
          setActiveCheckpoint(null)
          if (shouldBlink) {
            setBlinkFeedback("missed")
            setBlinkStats((prev) => ({ ...prev, missed: prev.missed + 1 }))
          }
        }
      })
    },
    [checkpoints, checkpointsEnabled, activeCheckpoint, shouldBlink]
  )

  // Process cursor position updates (from mouse or external)
  useEffect(() => {
    if (gameState !== "playing" || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const distance = getDistanceToPath(cursorX, cursorY, rect.width, rect.height)
    const threshold = adaptiveThreshold
    const onTrack = distance < threshold

    setIsOnTrack(onTrack)

    // Mark that player has reached the path — enables progress bar display
    if (onTrack && !hasReachedPathRef.current) {
      hasReachedPathRef.current = true
    }

    // Only update internal accuracy if not using external accuracy,
    // and only after player has actually reached the path (avoids tanking
    // accuracy when cursor starts at 0,0 before gameplay begins)
    if (inputState.accuracy === null && hasReachedPathRef.current) {
      accuracySamplesRef.current.push(onTrack)

      // Keep last 120 samples (rolling window)
      if (accuracySamplesRef.current.length > 120) {
        accuracySamplesRef.current.shift()
      }

      // Calculate rolling accuracy
      const onTrackCount = accuracySamplesRef.current.filter(Boolean).length
      const newAccuracy = (onTrackCount / accuracySamplesRef.current.length) * 100
      setInternalAccuracy(newAccuracy)
    }

    // Update score based on effective accuracy
    if (onTrack) {
      setScore((prev) => prev + Math.floor(effectiveAccuracy / 10))
    }

    checkCheckpointProximity(cursorX, cursorY, rect.width, rect.height)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursorX, cursorY, gameState, getDistanceToPath, checkCheckpointProximity, inputState.accuracy])

  // Handle blink events (from external or internal)
  useEffect(() => {
    if (!blinkTriggered || gameState !== "playing") return

    if (shouldBlink) {
      setBlinkFeedback("good")
      setScore((prev) => prev + 500)
      setShouldBlink(false)
      setActiveCheckpoint(null)
      setBlinkStats((prev) => ({ ...prev, correct: prev.correct + 1 }))
    } else if (checkpointsEnabled) {
      setBlinkFeedback("wrong")
      setBlinkStats((prev) => ({ ...prev, wrong: prev.wrong + 1 }))
    }

    // Clear blink state after processing
    clearBlink()
  }, [blinkTriggered, gameState, shouldBlink, checkpointsEnabled, clearBlink])

  // Detect path completion
  useEffect(() => {
    if (gameState !== "playing") return
    if (pathProgress >= 0.98 && !gameCompletedRef.current) {
      gameCompletedRef.current = true
      setGameState("finished")
    }
  }, [pathProgress, gameState])

  // Handle mouse movement (fallback input)
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (gameState !== "playing" || !containerRef.current || isExternalInput) return

      const rect = containerRef.current.getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top

      setMouseCursor(mouseX, mouseY)
    },
    [gameState, isExternalInput, setMouseCursor]
  )

  // Handle click (fallback blink)
  const handleClick = useCallback(() => {
    if (gameState !== "playing" || isExternalInput) return
    triggerMouseBlink()
  }, [gameState, isExternalInput, triggerMouseBlink])

  // Start game
  const startGame = () => {
    setGameState("playing")
    setScore(0)
    setInternalAccuracy(50)
    setPathProgress(0)
    setBlinkStats({ correct: 0, wrong: 0, missed: 0 })
    gameCompletedRef.current = false
    accuracySamplesRef.current = []
    pathProgressRef.current = 0
    hasReachedPathRef.current = false
  }

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (gameState === "playing") setGameState("paused")
        else if (gameState === "paused" || gameState === "instructions" || gameState === "finished") setGameState("menu")
      }
      if (e.key === " " && gameState === "playing" && !isExternalInput) {
        triggerMouseBlink()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [gameState, isExternalInput, triggerMouseBlink])

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full h-screen overflow-hidden select-none",
        gameState === "playing" ? "cursor-none" : "cursor-default"
      )}
      onMouseMove={handleMouseMove}
      onClick={handleClick}
    >
      {/* Game canvas */}
      <GameCanvas
        pathPoints={pathPoints}
        playerPosition={playerPosition}
        isOnTrack={isOnTrack}
        pathProgress={pathProgress}
        checkpoints={checkpoints}
        activeCheckpoint={activeCheckpoint}
      />

      {/* HUD overlay */}
      {gameState === "playing" && (
        <GameHUD
          accuracy={effectiveAccuracy}
          isOnTrack={isOnTrack}
          isGoodRhythm={effectiveAccuracy >= 60}
          shouldBlink={shouldBlink}
          blinkFeedback={blinkFeedback}
          score={score}
          pathProgress={pathProgress}
        />
      )}

      {/* External input indicator */}
      {isExternalInput && gameState === "playing" && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 glass-panel rounded-lg z-30 border border-neon-green/20">
          <span className="text-xs font-mono text-neon-green uppercase tracking-wider">
            External Input Active
          </span>
        </div>
      )}

      {/* Menu screen */}
      {gameState === "menu" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xl z-20">
          <div className="flex flex-col items-center gap-8">

            {/* Eye icon */}
            <div className="relative">
              <div className="glass-panel p-5 rounded-full border border-neon-cyan/20">
                <Eye className="w-12 h-12 text-neon-cyan animate-pulse-glow" />
              </div>
              <div className="absolute inset-0 rounded-full animate-ping opacity-20 border-2 border-neon-cyan" />
            </div>

            {/* Title */}
            <div className="flex flex-col items-center gap-2">
              <h1 className="text-6xl font-mono font-bold text-neon-cyan animate-pulse-glow">
                RHYTHM TRACE
              </h1>
              <p className="text-lg font-mono text-muted-foreground uppercase tracking-widest">
                Follow the rhythm with your eyes
              </p>
            </div>

            {/* Separator */}
            <div className="w-48 h-px bg-gradient-to-r from-transparent via-neon-cyan/40 to-transparent" />

            {/* Start button */}
            <button
              onClick={() => startGame()}
              className="flex items-center gap-3 px-10 py-4 rounded-xl font-mono font-bold text-lg uppercase tracking-wider glass-panel border border-neon-cyan/30 text-neon-cyan hover:border-neon-cyan/60 hover:shadow-[0_0_40px_rgba(0,255,255,0.3)] transition-all duration-300 cursor-pointer pointer-events-auto"
            >
              <Play className="w-5 h-5" /> Start
            </button>

            <button
              onClick={() => setGameState("instructions")}
              className="flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer pointer-events-auto"
            >
              <HelpCircle className="w-4 h-4" /> How to Play
            </button>

            <p className="text-xs font-mono text-muted-foreground/40 uppercase tracking-[0.3em]">
              v1.0 — Eye Tracking Interface
            </p>
          </div>
        </div>
      )}

      {/* Pause screen */}
      {gameState === "paused" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xl z-20">
          <div className="flex flex-col items-center gap-6">
            <h2 className="text-4xl font-mono font-bold text-neon-orange">PAUSED</h2>
            <div className="flex gap-4">
              <button
                onClick={() => setGameState("playing")}
                className="px-6 py-3 rounded-xl font-mono font-bold uppercase tracking-wider glass-panel border border-neon-cyan/30 text-neon-cyan hover:border-neon-cyan/60 hover:bg-neon-cyan/10 hover:shadow-[0_0_20px_rgba(0,255,255,0.3)] transition-all cursor-pointer pointer-events-auto"
              >
                Resume
              </button>
              <button
                onClick={() => setGameState("finished")}
                className="px-6 py-3 rounded-xl font-mono font-bold uppercase tracking-wider glass-panel border border-neon-orange/30 text-neon-orange hover:border-neon-orange/60 hover:bg-neon-orange/10 transition-all cursor-pointer pointer-events-auto"
              >
                Results
              </button>
              <button
                onClick={() => setGameState("menu")}
                className="px-6 py-3 rounded-xl font-mono font-bold uppercase tracking-wider glass-panel border border-white/10 text-secondary-foreground hover:border-white/20 hover:bg-white/5 transition-all cursor-pointer pointer-events-auto"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions screen */}
      {gameState === "instructions" && (
        <InstructionsScreen onBack={() => setGameState("menu")} />
      )}

      {/* End screen */}
      {gameState === "finished" && (
        <EndScreen
          score={score}
          accuracy={effectiveAccuracy}
          blinkStats={blinkStats}
          onRetry={() => startGame()}
          onMenu={() => setGameState("menu")}
        />
      )}
    </div>
  )
}
