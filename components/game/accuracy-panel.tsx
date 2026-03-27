"use client"

import { cn } from "@/lib/utils"

interface AccuracyPanelProps {
  accuracy: number
  isOnTrack: boolean
}

export function AccuracyPanel({ accuracy, isOnTrack }: AccuracyPanelProps) {
  const getAccuracyColor = () => {
    if (accuracy >= 80) return "text-neon-green"
    if (accuracy >= 50) return "text-neon-orange"
    return "text-neon-red"
  }

  const getBarColor = () => {
    if (accuracy >= 80) return "bg-neon-green"
    if (accuracy >= 50) return "bg-neon-orange"
    return "bg-neon-red"
  }

  const getGlowColor = () => {
    if (accuracy >= 80) return "shadow-[0_0_20px_rgba(0,255,136,0.5)]"
    if (accuracy >= 50) return "shadow-[0_0_20px_rgba(255,170,0,0.5)]"
    return "shadow-[0_0_20px_rgba(255,68,68,0.5)]"
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-neon-cyan animate-pulse" />
        <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
          Accuracy
        </span>
      </div>

      <div className="flex items-baseline gap-1">
        <span
          className={cn(
            "text-4xl font-mono font-bold tabular-nums transition-colors duration-300",
            getAccuracyColor()
          )}
        >
          {Math.round(accuracy)}
        </span>
        <span className={cn("text-xl font-mono", getAccuracyColor())}>%</span>
      </div>

      <div
        className={cn(
          "h-2 w-full rounded-full bg-secondary overflow-hidden transition-shadow duration-300",
          getGlowColor()
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300 ease-out",
            getBarColor()
          )}
          style={{ width: `${accuracy}%` }}
        />
      </div>

      {!isOnTrack && (
        <div className="flex items-center gap-2 mt-2 animate-pulse">
          <div className="w-3 h-3 rounded-full bg-neon-red animate-ping" />
          <span className="text-sm font-mono font-bold text-neon-red uppercase tracking-wider">
            OFF TRACK
          </span>
        </div>
      )}
    </div>
  )
}
