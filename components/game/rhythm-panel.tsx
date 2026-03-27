"use client"

import { cn } from "@/lib/utils"

interface RhythmPanelProps {
  isGoodRhythm: boolean
}

export function RhythmPanel({ isGoodRhythm }: RhythmPanelProps) {
  const barCount = 8
  const bars = Array.from({ length: barCount }, (_, i) => i)

  return (
    <div className="flex flex-col gap-3 items-end">
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
          Rhythm Quality
        </span>
        <div
          className={cn(
            "w-2 h-2 rounded-full animate-pulse",
            isGoodRhythm ? "bg-neon-green" : "bg-neon-red"
          )}
        />
      </div>

      <div
        className={cn(
          "flex items-end gap-1 h-12 px-3 py-2 rounded-lg transition-all duration-300",
          isGoodRhythm
            ? "bg-neon-green/10 shadow-[0_0_20px_rgba(0,255,136,0.3)]"
            : "bg-neon-red/10 shadow-[0_0_20px_rgba(255,68,68,0.3)]"
        )}
      >
        {bars.map((i) => (
          <div
            key={i}
            className={cn(
              "w-1.5 rounded-full transition-all origin-bottom",
              isGoodRhythm
                ? "bg-neon-green animate-bar-wave"
                : "bg-neon-red animate-glitch"
            )}
            style={{
              height: isGoodRhythm ? "100%" : `${30 + Math.random() * 70}%`,
              animationDelay: `${i * 0.08}s`,
            }}
          />
        ))}
      </div>

      <div
        className={cn(
          "px-3 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider transition-all duration-300",
          isGoodRhythm
            ? "bg-neon-green/20 text-neon-green shadow-[0_0_15px_rgba(0,255,136,0.4)]"
            : "bg-neon-red/20 text-neon-red shadow-[0_0_15px_rgba(255,68,68,0.4)] animate-glitch"
        )}
      >
        {isGoodRhythm ? "Good Rhythm" : "Danger Rhythm"}
      </div>
    </div>
  )
}
