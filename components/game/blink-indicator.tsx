"use client"

import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

interface BlinkIndicatorProps {
  shouldBlink: boolean
  blinkFeedback: "good" | "wrong" | "missed" | null
}

export function BlinkIndicator({ shouldBlink, blinkFeedback }: BlinkIndicatorProps) {
  const [showFeedback, setShowFeedback] = useState(false)

  useEffect(() => {
    if (blinkFeedback) {
      setShowFeedback(true)
      const timer = setTimeout(() => setShowFeedback(false), 1500)
      return () => clearTimeout(timer)
    }
  }, [blinkFeedback])

  const getFeedbackStyles = () => {
    switch (blinkFeedback) {
      case "good":
        return {
          bg: "bg-neon-green/20",
          text: "text-neon-green",
          shadow: "shadow-[0_0_30px_rgba(0,255,136,0.6)]",
          label: "Good Blink",
        }
      case "wrong":
        return {
          bg: "bg-neon-orange/20",
          text: "text-neon-orange",
          shadow: "shadow-[0_0_30px_rgba(255,170,0,0.6)]",
          label: "Wrong Blink",
        }
      case "missed":
        return {
          bg: "bg-neon-red/20",
          text: "text-neon-red",
          shadow: "shadow-[0_0_30px_rgba(255,68,68,0.6)]",
          label: "Missed Blink",
        }
      default:
        return null
    }
  }

  const feedbackStyles = getFeedbackStyles()

  return (
    <div className="flex flex-col items-center gap-4">
      {shouldBlink && !showFeedback && (
        <div
          className={cn(
            "px-6 py-3 rounded-xl font-mono font-bold text-lg uppercase tracking-widest",
            "bg-neon-cyan/20 text-neon-cyan",
            "shadow-[0_0_40px_rgba(0,255,255,0.6)]",
            "animate-blink-pulse",
            "border-2 border-neon-cyan/50"
          )}
        >
          Blink Now
        </div>
      )}

      {showFeedback && feedbackStyles && (
        <div
          className={cn(
            "px-6 py-3 rounded-xl font-mono font-bold text-lg uppercase tracking-widest",
            "animate-in zoom-in-95 duration-300",
            feedbackStyles.bg,
            feedbackStyles.text,
            feedbackStyles.shadow,
            "border-2",
            blinkFeedback === "good"
              ? "border-neon-green/50"
              : blinkFeedback === "wrong"
              ? "border-neon-orange/50"
              : "border-neon-red/50"
          )}
        >
          {feedbackStyles.label}
        </div>
      )}
    </div>
  )
}
