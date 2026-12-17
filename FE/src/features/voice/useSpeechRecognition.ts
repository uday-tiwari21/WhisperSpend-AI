import { useCallback, useRef, useState } from 'react'

interface SpeechRecognitionLike extends EventTarget {
  lang: string
  interimResults: boolean
  start(): void
  stop(): void
  onresult: ((event: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null
   onerror: ((event: unknown) => void) | null
  onend: (() => void) | null
}

function getRecognitionClass(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>
  const ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
    | (new () => SpeechRecognitionLike)
    | undefined
  return ctor ?? null
}

export const speechRecognitionSupported = getRecognitionClass() !== null

export function useSpeechRecognition() {
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const gotResultRef = useRef(false)

   const start = useCallback((onResult: (text: string) => void, onEnd: (reason?: string) => void, lang = 'en-IN') => {
    const RecognitionClass = getRecognitionClass()
    if (!RecognitionClass) return

    gotResultRef.current = false
    const recognition = new RecognitionClass()
    recognition.lang = lang
    recognition.interimResults = false
    recognition.onresult = (event) => {
      gotResultRef.current = true
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      onResult(transcript)
    }
    recognition.onerror = (event: unknown) => {
      const errorCode = (event as { error?: string } | undefined)?.error ?? 'unknown'
      setListening(false)
      onEnd(errorCode)
    }
    recognition.onend = () => {
      setListening(false)
      if (!gotResultRef.current) onEnd()
    }

    recognitionRef.current = recognition
    setListening(true)
    recognition.start()
  }, [])

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
  }, [])

  return { start, stop, listening }
}