"use client"

import { ArrowLeft, Eye, Music, Target, Zap } from "lucide-react"

interface InstructionsScreenProps {
  onBack: () => void
}

const steps = [
  {
    icon: <Eye className="w-6 h-6" />,
    title: "Track with Your Eyes",
    desc: "Follow the glowing path on screen using your gaze. The system tracks your eye position in real-time.",
    color: "text-neon-cyan",
    border: "border-neon-cyan/20",
    glow: "shadow-[0_0_20px_rgba(0,255,255,0.08)]",
    num: "01",
  },
  {
    icon: <Music className="w-6 h-6" />,
    title: "Rhythm Responds to You",
    desc: "Stay on the path for a smooth rhythm. Drift away and the waveform distorts.",
    color: "text-neon-green",
    border: "border-neon-green/20",
    glow: "shadow-[0_0_20px_rgba(0,255,136,0.08)]",
    num: "02",
  },
  {
    icon: <Target className="w-6 h-6" />,
    title: "Maintain Accuracy",
    desc: "Your accuracy is tracked live. Green means on track, red means you're off.",
    color: "text-neon-orange",
    border: "border-neon-orange/20",
    glow: "shadow-[0_0_20px_rgba(255,170,0,0.08)]",
    num: "03",
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: "Blink at Checkpoints",
    desc: "When your accuracy is high enough, blink at corner markers. Correct timing earns +500 bonus points.",
    color: "text-neon-pink",
    border: "border-neon-pink/20",
    glow: "shadow-[0_0_20px_rgba(255,0,255,0.08)]",
    num: "04",
  },
]

export function InstructionsScreen({ onBack }: InstructionsScreenProps) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xl z-20">
      <div className="w-full max-w-2xl px-6 flex flex-col gap-8">

        {/* Header */}
        <div className="flex flex-col items-center gap-3">
          <div className="glass-panel p-4 rounded-2xl border border-neon-cyan/20">
            <Eye className="w-8 h-8 text-neon-cyan" />
          </div>
          <h2 className="text-3xl font-mono font-bold text-neon-cyan animate-pulse-glow tracking-wider">
            HOW TO PLAY
          </h2>
          <p className="text-sm font-mono text-muted-foreground uppercase tracking-widest">
            Eye tracking interface
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-2 gap-4">
          {steps.map((step) => (
            <div
              key={step.num}
              className={`glass-panel p-5 rounded-xl border ${step.border} ${step.glow} flex gap-4`}
            >
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div className={`${step.color}`}>{step.icon}</div>
                <span className={`text-[10px] font-mono ${step.color} opacity-40 tracking-widest`}>
                  {step.num}
                </span>
              </div>
              <div>
                <h3 className={`font-mono text-sm tracking-wider uppercase ${step.color} mb-1`}>
                  {step.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Back */}
        <div className="flex justify-center">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer pointer-events-auto"
          >
            <ArrowLeft className="w-4 h-4" /> Back to menu
          </button>
        </div>

      </div>
    </div>
  )
}
