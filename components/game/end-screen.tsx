"use client"

import { RotateCcw, Home, Eye, Target, Zap, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"

interface EndScreenProps {
  score: number
  accuracy: number
  blinkStats: { correct: number; wrong: number; missed: number }
  onRetry: () => void
  onMenu: () => void
}

export function EndScreen({ score, accuracy, blinkStats, onRetry, onMenu }: EndScreenProps) {
  const totalBlinks = blinkStats.correct + blinkStats.wrong + blinkStats.missed
  const hasBlinks = totalBlinks > 0

  const performanceLabel =
    accuracy >= 80 ? "Great performance" : accuracy >= 50 ? "Good effort" : "Keep practicing"

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xl z-20">
      <div className="flex flex-col items-center gap-6 w-full max-w-md px-6">

        {/* Trophy */}
        <div className="glass-panel p-5 rounded-2xl border border-neon-cyan/20">
          <Trophy className="w-10 h-10 text-neon-cyan" />
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          <h2 className="text-3xl font-mono font-bold text-neon-cyan animate-pulse-glow">
            SESSION COMPLETE
          </h2>
          <p className="text-sm font-mono text-muted-foreground uppercase tracking-widest">
            {performanceLabel}
          </p>
        </div>

        {/* Stats */}
        <div className={cn("grid gap-4 w-full", hasBlinks ? "grid-cols-3" : "grid-cols-2")}>
          <div className="glass-panel rounded-xl p-4 text-center border border-neon-cyan/20">
            <Target className="w-5 h-5 text-neon-cyan mx-auto mb-2" />
            <p className="text-2xl font-mono font-bold text-foreground">{score.toLocaleString()}</p>
            <p className="text-[10px] font-mono tracking-[0.3em] text-muted-foreground uppercase mt-1">Score</p>
          </div>
          <div className="glass-panel rounded-xl p-4 text-center border border-neon-green/20">
            <Eye className="w-5 h-5 text-neon-green mx-auto mb-2" />
            <p className={cn(
              "text-2xl font-mono font-bold",
              accuracy >= 80 ? "text-neon-green" : accuracy >= 50 ? "text-neon-orange" : "text-neon-red"
            )}>
              {Math.round(accuracy)}%
            </p>
            <p className="text-[10px] font-mono tracking-[0.3em] text-muted-foreground uppercase mt-1">Accuracy</p>
          </div>
          {hasBlinks && (
            <div className="glass-panel rounded-xl p-4 text-center border border-neon-pink/20">
              <Zap className="w-5 h-5 text-neon-pink mx-auto mb-2" />
              <p className="text-2xl font-mono font-bold text-neon-pink">
                {blinkStats.correct}/{totalBlinks}
              </p>
              <p className="text-[10px] font-mono tracking-[0.3em] text-muted-foreground uppercase mt-1">Blinks</p>
            </div>
          )}
        </div>

        {/* Blink breakdown */}
        {hasBlinks && (
          <div className="flex gap-6 font-mono text-sm">
            <span className="text-neon-green">✓ {blinkStats.correct} correct</span>
            <span className="text-neon-red">✗ {blinkStats.wrong} wrong</span>
            <span className="text-neon-orange">— {blinkStats.missed} missed</span>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onRetry}
            className="glass-panel px-6 py-3 rounded-xl font-mono text-xs uppercase tracking-widest border border-neon-cyan/30 text-neon-cyan hover:border-neon-cyan/60 hover:shadow-[0_0_20px_rgba(0,255,255,0.3)] transition-all flex items-center gap-2 cursor-pointer pointer-events-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Play Again
          </button>
          <button
            onClick={onMenu}
            className="glass-panel px-6 py-3 rounded-xl font-mono text-xs uppercase tracking-widest border border-white/10 text-muted-foreground hover:text-foreground hover:border-white/20 transition-all flex items-center gap-2 cursor-pointer pointer-events-auto"
          >
            <Home className="w-3.5 h-3.5" /> Menu
          </button>
        </div>

      </div>
    </div>
  )
}
