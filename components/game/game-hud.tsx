"use client"

import { AccuracyPanel } from "./accuracy-panel"
import { RhythmPanel } from "./rhythm-panel"
import { BlinkIndicator } from "./blink-indicator"

interface GameHUDProps {
  accuracy: number
  isOnTrack: boolean
  isGoodRhythm: boolean
  shouldBlink: boolean
  blinkFeedback: "good" | "wrong" | "missed" | null
  score: number
  pathProgress: number
}

export function GameHUD({
  accuracy,
  isOnTrack,
  isGoodRhythm,
  shouldBlink,
  blinkFeedback,
  score,
  pathProgress,
}: GameHUDProps) {
  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 flex items-start justify-between p-6">
        {/* Left - Accuracy */}
        <div className="glass-panel rounded-xl p-4 shadow-[0_0_30px_rgba(0,255,255,0.08)]">
          <AccuracyPanel accuracy={accuracy} isOnTrack={isOnTrack} />
        </div>

        {/* Center - Score */}
        <div className="flex flex-col items-center gap-2">
          <div className="glass-panel rounded-xl px-6 py-3 shadow-[0_0_30px_rgba(0,255,255,0.08)]">
            <div className="flex flex-col items-center">
              <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                Score
              </span>
              <span className="text-2xl font-mono font-bold text-neon-cyan tabular-nums">
                {score.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Right - Rhythm */}
        <div className="glass-panel rounded-xl p-4 shadow-[0_0_30px_rgba(0,255,255,0.08)]">
          <RhythmPanel isGoodRhythm={isGoodRhythm} />
        </div>
      </div>

      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5">
        <div
          className="h-full bg-gradient-to-r from-neon-green via-neon-cyan to-neon-pink transition-all duration-300"
          style={{ width: `${pathProgress * 100}%` }}
        />
      </div>

      {/* Bottom center - Blink indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
        <BlinkIndicator shouldBlink={shouldBlink} blinkFeedback={blinkFeedback} />
      </div>

      {/* ESC hint */}
      <div className="absolute bottom-4 right-6 text-[10px] font-mono text-muted-foreground/40 uppercase tracking-widest">
        ESC — pause
      </div>

      {/* Corner decorations */}
      <div className="absolute top-0 left-0 w-24 h-24 border-l-2 border-t-2 border-neon-cyan/30" />
      <div className="absolute top-0 right-0 w-24 h-24 border-r-2 border-t-2 border-neon-cyan/30" />
      <div className="absolute bottom-0 left-0 w-24 h-24 border-l-2 border-b-2 border-neon-cyan/30" />
      <div className="absolute bottom-0 right-0 w-24 h-24 border-r-2 border-b-2 border-neon-cyan/30" />
    </div>
  )
}
