"use client"

import { AccuracyPanel } from "./accuracy-panel"
import { RhythmPanel } from "./rhythm-panel"
import { BlinkIndicator } from "./blink-indicator"
import { cn } from "@/lib/utils"

interface GameHUDProps {
  accuracy: number
  isOnTrack: boolean
  isGoodRhythm: boolean
  shouldBlink: boolean
  blinkFeedback: "good" | "wrong" | "missed" | null
  score: number
  level: string
}

export function GameHUD({
  accuracy,
  isOnTrack,
  isGoodRhythm,
  shouldBlink,
  blinkFeedback,
  score,
  level,
}: GameHUDProps) {
  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 flex items-start justify-between p-6">
        {/* Left - Accuracy */}
        <div className="bg-card/80 backdrop-blur-md rounded-xl p-4 border border-border/50 shadow-[0_0_30px_rgba(0,255,255,0.1)]">
          <AccuracyPanel accuracy={accuracy} isOnTrack={isOnTrack} />
        </div>

        {/* Center - Score & Level */}
        <div className="flex flex-col items-center gap-2">
          <div className="bg-card/80 backdrop-blur-md rounded-xl px-6 py-3 border border-border/50 shadow-[0_0_30px_rgba(0,255,255,0.1)]">
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-center">
                <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                  Score
                </span>
                <span className="text-2xl font-mono font-bold text-neon-cyan tabular-nums">
                  {score.toLocaleString()}
                </span>
              </div>
              <div className="w-px h-10 bg-border" />
              <div className="flex flex-col items-center">
                <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                  Level
                </span>
                <span
                  className={cn(
                    "text-lg font-mono font-bold uppercase",
                    level === "Easy"
                      ? "text-neon-green"
                      : level === "Medium"
                      ? "text-neon-orange"
                      : "text-neon-pink"
                  )}
                >
                  {level}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right - Rhythm */}
        <div className="bg-card/80 backdrop-blur-md rounded-xl p-4 border border-border/50 shadow-[0_0_30px_rgba(0,255,255,0.1)]">
          <RhythmPanel isGoodRhythm={isGoodRhythm} />
        </div>
      </div>

      {/* Bottom center - Blink indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
        <BlinkIndicator shouldBlink={shouldBlink} blinkFeedback={blinkFeedback} />
      </div>

      {/* Corner decorations */}
      <div className="absolute top-0 left-0 w-24 h-24 border-l-2 border-t-2 border-neon-cyan/30" />
      <div className="absolute top-0 right-0 w-24 h-24 border-r-2 border-t-2 border-neon-cyan/30" />
      <div className="absolute bottom-0 left-0 w-24 h-24 border-l-2 border-b-2 border-neon-cyan/30" />
      <div className="absolute bottom-0 right-0 w-24 h-24 border-r-2 border-b-2 border-neon-cyan/30" />
    </div>
  )
}
