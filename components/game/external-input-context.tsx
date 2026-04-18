"use client"

import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from "react"

export interface ExternalInputState {
  // Position inputs (normalized 0-1 or pixel values)
  cursorX: number
  cursorY: number
  // Accuracy input (0-100)
  accuracy: number | null // null means use internal calculation
  // Blink event
  blink: boolean
  // Source tracking
  inputSource: "mouse" | "external"
}

interface ExternalInputContextType {
  // Current state
  state: ExternalInputState
  // Methods to update from external source (e.g., Python/Tobii)
  setExternalCursor: (x: number, y: number) => void
  setExternalAccuracy: (accuracy: number) => void
  triggerExternalBlink: () => void
  // Methods for internal mouse fallback
  setMouseCursor: (x: number, y: number) => void
  setInternalAccuracy: (accuracy: number) => void
  triggerMouseBlink: () => void
  // Reset blink state
  clearBlink: () => void
  // Switch input source
  setInputSource: (source: "mouse" | "external") => void
  // Check if using external input
  isExternalInput: boolean
}

const ExternalInputContext = createContext<ExternalInputContextType | null>(null)

export function ExternalInputProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ExternalInputState>({
    cursorX: 0,
    cursorY: 0,
    accuracy: null,
    blink: false,
    inputSource: "mouse",
  })

  // Track internal accuracy when external is not provided
  const internalAccuracyRef = useRef(100)

  // External input methods (for Python/Tobii integration)
  const setExternalCursor = useCallback((x: number, y: number) => {
    setState(prev => ({
      ...prev,
      cursorX: x,
      cursorY: y,
      inputSource: "external",
    }))
  }, [])

  const setExternalAccuracy = useCallback((accuracy: number) => {
    setState(prev => ({
      ...prev,
      accuracy: Math.max(0, Math.min(100, accuracy)),
      inputSource: "external",
    }))
  }, [])

  const triggerExternalBlink = useCallback(() => {
    setState(prev => ({
      ...prev,
      blink: true,
      inputSource: "external",
    }))
  }, [])

  // Mouse fallback methods
  const setMouseCursor = useCallback((x: number, y: number) => {
    setState(prev => {
      // Don't override external input
      if (prev.inputSource === "external") return prev
      // No change
      if (prev.cursorX === x && prev.cursorY === y) return prev
      return {
        ...prev,
        cursorX: x,
        cursorY: y,
        inputSource: "mouse",
      }
    })
  }, [])

  const setInternalAccuracy = useCallback((accuracy: number) => {
    internalAccuracyRef.current = accuracy
    setState(prev => {
      // Only use internal accuracy if external is not set
      if (prev.accuracy !== null && prev.inputSource === "external") return prev
      return {
        ...prev,
        accuracy: null, // null indicates internal calculation should be used
      }
    })
  }, [])

  const triggerMouseBlink = useCallback(() => {
    setState(prev => {
      if (prev.inputSource === "external") return prev
      return {
        ...prev,
        blink: true,
      }
    })
  }, [])

  const clearBlink = useCallback(() => {
    setState(prev => ({
      ...prev,
      blink: false,
    }))
  }, [])

  const setInputSource = useCallback((source: "mouse" | "external") => {
    setState(prev => ({
      ...prev,
      inputSource: source,
      accuracy: source === "mouse" ? null : prev.accuracy,
    }))
  }, [])

  // Expose API globally for external access (Python/WebSocket integration)
  useEffect(() => {
    // Create global API for external systems to call
    const externalAPI = {
      setCursor: setExternalCursor,
      setAccuracy: setExternalAccuracy,
      triggerBlink: triggerExternalBlink,
      getState: () => state,
    }

    // Attach to window for external access
    ;(window as Window & { rhythmTraceAPI?: typeof externalAPI }).rhythmTraceAPI = externalAPI

    return () => {
      delete (window as Window & { rhythmTraceAPI?: typeof externalAPI }).rhythmTraceAPI
    }
  }, [setExternalCursor, setExternalAccuracy, triggerExternalBlink, state])

  const value: ExternalInputContextType = {
    state,
    setExternalCursor,
    setExternalAccuracy,
    triggerExternalBlink,
    setMouseCursor,
    setInternalAccuracy,
    triggerMouseBlink,
    clearBlink,
    setInputSource,
    isExternalInput: state.inputSource === "external",
  }

  return (
    <ExternalInputContext.Provider value={value}>
      {children}
    </ExternalInputContext.Provider>
  )
}

export function useExternalInput() {
  const context = useContext(ExternalInputContext)
  if (!context) {
    throw new Error("useExternalInput must be used within ExternalInputProvider")
  }
  return context
}

// Hook for getting the effective accuracy (external or internal)
export function useEffectiveAccuracy(internalAccuracy: number): number {
  const { state } = useExternalInput()
  return state.accuracy !== null ? state.accuracy : internalAccuracy
}
