"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { GameCanvas } from "./game-canvas"
import { GameHUD } from "./game-hud"
import { useExternalInput } from "./external-input-context"
import { cn } from "@/lib/utils"

interface Point {
  x: number
  y: number
}

// Generate different path types
const generatePath = (type: "straight" | "curved" | "zigzag"): Point[] => {
  const points: Point[] = []
  const segments = 50

  switch (type) {
    case "straight":
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        points.push({
          x: 0.2 + t * 0.6,
          y: 0.3 + Math.sin(t * Math.PI * 2) * 0.15,
        })
      }
      break
    case "curved":
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        points.push({
          x: 0.2 + t * 0.6,
          y: 0.5 + Math.sin(t * Math.PI * 3) * 0.2 * Math.sin(t * Math.PI),
        })
      }
      break
    case "zigzag":
      const zigzagCount = 5
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        const zigzagPhase = (t * zigzagCount) % 1
        const zigzagY = zigzagPhase < 0.5 ? zigzagPhase * 2 : 2 - zigzagPhase * 2
        points.push({
          x: 0.15 + t * 0.7,
          y: 0.3 + (zigzagY - 0.5) * 0.4,
        })
      }
      break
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
    triggerMouseBlink,
    clearBlink,
    isExternalInput,
  } = useExternalInput()

 
  // ✅ 3. WebSocket
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8765")

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)

      console.log("👁 Eye data:", data)

      const rect = containerRef.current?.getBoundingClientRect()

      if (rect) {
        const x = data.x * rect.width
        const y = data.y * rect.height

        setMouseCursor(x, y)
      }
    }

    return () => ws.close()
  }, [setMouseCursor])


useEffect(() => {
  if (window.rhythmTraceAPI) {
    
  }
}, [])



  const containerRef = useRef<HTMLDivElement>(null)
  const [gameState, setGameState] = useState<"menu" | "playing" | "paused">("menu")
  const [pathType, setPathType] = useState<"straight" | "curved" | "zigzag">("curved")
  const [level, setLevel] = useState<"Easy" | "Medium" | "Hard">("Easy")
  const [pathPoints, setPathPoints] = useState<Point[]>([])
  const [checkpoints, setCheckpoints] = useState<Point[]>([])
  const [isOnTrack, setIsOnTrack] = useState(true)
  const [internalAccuracy, setInternalAccuracy] = useState(100)
  const [score, setScore] = useState(0)
  const [pathProgress, setPathProgress] = useState(0)
  const [activeCheckpoint, setActiveCheckpoint] = useState<number | null>(null)
  const [shouldBlink, setShouldBlink] = useState(false)
  const [blinkFeedback, setBlinkFeedback] = useState<"good" | "wrong" | "missed" | null>(null)

  const accuracySamplesRef = useRef<boolean[]>([])

  
  // Get effective values from external or internal sources
  const cursorX = inputState.cursorX
  const cursorY = inputState.cursorY
  const effectiveAccuracy = inputState.accuracy !== null ? inputState.accuracy : internalAccuracy
  const blinkTriggered = inputState.blink

  // Player position derived from cursor
  const playerPosition = { x: cursorX, y: cursorY }

  // Initialize path
  useEffect(() => {
    const points = generatePath(pathType)
    setPathPoints(points)
    if (pathType === "zigzag") {
      setCheckpoints(getZigzagCheckpoints(points))
    } else {
      setCheckpoints([])
    }
  }, [pathType])

  // Calculate distance to path
  const getDistanceToPath = useCallback(
    (posX: number, posY: number, containerWidth: number, containerHeight: number) => {
      if (pathPoints.length === 0) return Infinity

      let minDistance = Infinity
      let closestIndex = 0

      pathPoints.forEach((point, index) => {
        const pathX = point.x * containerWidth
        const pathY = point.y * containerHeight
        const distance = Math.sqrt(Math.pow(posX - pathX, 2) + Math.pow(posY - pathY, 2))
        if (distance < minDistance) {
          minDistance = distance
          closestIndex = index
        }
      })

      setPathProgress(closestIndex / (pathPoints.length - 1))
      return minDistance
    },
    [pathPoints]
  )

  // Check proximity to checkpoints
  const checkCheckpointProximity = useCallback(
    (posX: number, posY: number, containerWidth: number, containerHeight: number) => {
      if (level !== "Hard" || checkpoints.length === 0) return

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
          }
        }
      })
    },
    [checkpoints, level, activeCheckpoint, shouldBlink]
  )

  // Process cursor position updates (from mouse or external)
  useEffect(() => {
    if (gameState !== "playing" || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const distance = getDistanceToPath(cursorX, cursorY, rect.width, rect.height)
    const threshold = level === "Hard" ? 25 : level === "Medium" ? 35 : 45
    const onTrack = distance < threshold

    setIsOnTrack(onTrack)

    // Only update internal accuracy if not using external accuracy
    if (inputState.accuracy === null) {
      accuracySamplesRef.current.push(onTrack)

      // Keep last 100 samples
      if (accuracySamplesRef.current.length > 100) {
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
  }, [cursorX, cursorY, gameState, level, getDistanceToPath, checkCheckpointProximity, inputState.accuracy, effectiveAccuracy])

  // Handle blink events (from external or internal)
  useEffect(() => {
    if (!blinkTriggered || gameState !== "playing") return

    if (shouldBlink) {
      setBlinkFeedback("good")
      setScore((prev) => prev + 500)
      setShouldBlink(false)
      setActiveCheckpoint(null)
    } else if (level === "Hard") {
      setBlinkFeedback("wrong")
    }

    // Clear blink state after processing
    clearBlink()
  }, [blinkTriggered, gameState, shouldBlink, level, clearBlink])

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
  const startGame = (selectedLevel: "Easy" | "Medium" | "Hard") => {
    setLevel(selectedLevel)
    setPathType(selectedLevel === "Hard" ? "zigzag" : selectedLevel === "Medium" ? "curved" : "straight")
    setGameState("playing")
    setScore(0)
    setInternalAccuracy(100)
    setPathProgress(0)
    accuracySamplesRef.current = []
  }

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGameState(gameState === "playing" ? "paused" : "menu")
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
      className="relative w-full h-screen overflow-hidden cursor-none select-none"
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
          level={level}
        />
      )}

      {/* External input indicator */}
      {isExternalInput && gameState === "playing" && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-neon-green/20 border border-neon-green/50 rounded-lg z-30">
          <span className="text-xs font-mono text-neon-green uppercase tracking-wider">
            External Input Active
          </span>
        </div>
      )}

      {/* Menu screen */}
      {gameState === "menu" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 backdrop-blur-md z-20">
          <div className="flex flex-col items-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <h1 className="text-6xl font-mono font-bold text-neon-cyan animate-pulse-glow">
                RHYTHM TRACE
              </h1>
              <p className="text-lg font-mono text-muted-foreground">
                Follow the path with your cursor
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {(["Easy", "Medium", "Hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => startGame(lvl)}
                  className={cn(
                    "px-8 py-4 rounded-xl font-mono font-bold text-lg uppercase tracking-wider",
                    "transition-all duration-300 cursor-pointer pointer-events-auto",
                    "border-2",
                    lvl === "Easy" &&
                      "bg-neon-green/10 text-neon-green border-neon-green/50 hover:bg-neon-green/20 hover:shadow-[0_0_30px_rgba(0,255,136,0.5)]",
                    lvl === "Medium" &&
                      "bg-neon-orange/10 text-neon-orange border-neon-orange/50 hover:bg-neon-orange/20 hover:shadow-[0_0_30px_rgba(255,170,0,0.5)]",
                    lvl === "Hard" &&
                      "bg-neon-pink/10 text-neon-pink border-neon-pink/50 hover:bg-neon-pink/20 hover:shadow-[0_0_30px_rgba(255,0,255,0.5)]"
                  )}
                >
                  {lvl}
                  <span className="block text-xs mt-1 opacity-70">
                    {lvl === "Easy" && "Straight path • Wide tracking"}
                    {lvl === "Medium" && "Curved path • Medium tracking"}
                    {lvl === "Hard" && "Zigzag path • Blink checkpoints"}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-8 text-center text-sm font-mono text-muted-foreground">
              <p>Press ESC to pause • Space/Click to blink (Hard mode)</p>
            </div>
          </div>
        </div>
      )}

      {/* Pause screen */}
      {gameState === "paused" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 backdrop-blur-md z-20">
          <div className="flex flex-col items-center gap-6">
            <h2 className="text-4xl font-mono font-bold text-neon-orange">PAUSED</h2>
            <div className="flex gap-4">
              <button
                onClick={() => setGameState("playing")}
                className="px-6 py-3 rounded-xl font-mono font-bold uppercase tracking-wider bg-neon-cyan/10 text-neon-cyan border-2 border-neon-cyan/50 hover:bg-neon-cyan/20 transition-all cursor-pointer pointer-events-auto"
              >
                Resume
              </button>
              <button
                onClick={() => setGameState("menu")}
                className="px-6 py-3 rounded-xl font-mono font-bold uppercase tracking-wider bg-secondary text-secondary-foreground border-2 border-border hover:bg-secondary/80 transition-all cursor-pointer pointer-events-auto"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
