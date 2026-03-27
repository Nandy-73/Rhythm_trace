import { RhythmTraceGame } from "@/components/game/rhythm-trace-game"
import { ExternalInputProvider } from "@/components/game/external-input-context"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <ExternalInputProvider>
        <RhythmTraceGame />
      </ExternalInputProvider>
    </main>
  )
}
