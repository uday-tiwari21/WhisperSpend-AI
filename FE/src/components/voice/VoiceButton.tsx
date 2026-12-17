import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, Check, Loader2, Mic, Square } from 'lucide-react'
import { voiceStateLabels, type VoiceState } from '../../lib/voice'

interface VoiceButtonProps {
  state: VoiceState
  onClick?: () => void
  /** Optional: shows a countdown + progress line while recording. */
  maxSeconds?: number
  /** Optional: fires once when maxSeconds is reached. Skip it if your parent already stops the recording. */
  onTimeout?: () => void
}

const spring = { type: 'spring', stiffness: 320, damping: 30 } as const
const BAR_HEIGHTS = [14, 26, 18, 32, 22, 30, 16, 24, 12]

// One look per state. Full class names so Tailwind can detect them.
interface Look {
  btn: string
  glow: string
  ring: string
  blobA: string
  blobB: string
  text: string
}

function getLook(state: VoiceState): Look {
  switch (state) {
    case 'listening':
      return {
        btn: 'from-[#f43f5e] via-[#e11d48] to-[#fb7185] border-white/25',
        glow: 'shadow-[0_0_44px_rgba(244,63,94,0.55),0_8px_32px_rgba(6,20,27,0.5)]',
        ring: 'border-[#fb7185]/40',
        blobA: 'bg-[#f43f5e]/35',
        blobB: 'bg-[#fb923c]/25',
        text: 'text-[#fda4af]',
      }
    case 'transcribing':
    case 'understanding':
      return {
        btn: 'from-[#0ea5e9] via-[#3b82f6] to-[#6366f1] border-white/25',
        glow: 'shadow-[0_0_44px_rgba(56,189,248,0.5),0_8px_32px_rgba(6,20,27,0.5)]',
        ring: 'border-[#38bdf8]/40',
        blobA: 'bg-[#0ea5e9]/35',
        blobB: 'bg-[#6366f1]/30',
        text: 'text-[#7dd3fc]',
      }
    case 'saved':
      return {
        btn: 'from-[#10b981] via-[#34d399] to-[#2dd4bf] border-white/25',
        glow: 'shadow-[0_0_44px_rgba(52,211,153,0.55),0_8px_32px_rgba(6,20,27,0.5)]',
        ring: 'border-[#34d399]/40',
        blobA: 'bg-[#10b981]/35',
        blobB: 'bg-[#2dd4bf]/25',
        text: 'text-[#6ee7b7]',
      }
    case 'error':
      return {
        btn: 'from-[#f59e0b] via-[#f97316] to-[#f43f5e] border-white/25',
        glow: 'shadow-[0_0_44px_rgba(249,115,22,0.5),0_8px_32px_rgba(6,20,27,0.5)]',
        ring: 'border-[#fb923c]/40',
        blobA: 'bg-[#f59e0b]/30',
        blobB: 'bg-[#f43f5e]/30',
        text: 'text-[#fdba74]',
      }
    default:
      return {
        btn: 'from-[#8b5cf6] via-[#6366f1] to-[#38bdf8] border-white/25',
        glow: 'shadow-[0_0_44px_rgba(129,140,248,0.55),0_8px_32px_rgba(6,20,27,0.5)]',
        ring: 'border-[#a78bfa]/40',
        blobA: 'bg-[#8b5cf6]/35',
        blobB: 'bg-[#38bdf8]/30',
        text: 'text-[#c4b5fd]',
      }
  }
}

function useElapsed(active: boolean) {
  const [ms, setMs] = useState(0)
  useEffect(() => {
    if (!active) return
    const start = performance.now()
    const id = setInterval(() => setMs(performance.now() - start), 100)
    return () => {
      clearInterval(id)
      setMs(0)
    }
  }, [active])
  return ms
}

function formatTime(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function StateIcon({ state }: { state: VoiceState }) {
  switch (state) {
    case 'transcribing':
    case 'understanding':
      return (
        <motion.span
          animate={{ rotate: 360 }}
          transition={{ duration: 1, ease: 'linear', repeat: Infinity }}
          className="flex"
        >
          <Loader2 className="h-7 w-7" aria-hidden="true" />
        </motion.span>
      )
    case 'saved':
      return <Check className="h-8 w-8" aria-hidden="true" />
    case 'error':
      return <AlertCircle className="h-8 w-8" aria-hidden="true" />
    default:
      return <Mic className="h-8 w-8" aria-hidden="true" />
  }
}

function Waveform() {
  return (
    <div className="flex h-8 items-center gap-[3px]" aria-hidden="true">
      {BAR_HEIGHTS.map((h, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-white/90"
          animate={{ height: [6, h, 6] }}
          transition={{
            duration: 0.9 + (i % 3) * 0.15,
            ease: 'easeInOut',
            repeat: Infinity,
            delay: i * 0.07,
          }}
        />
      ))}
    </div>
  )
}

export default function VoiceButton({ state, onClick, maxSeconds, onTimeout }: VoiceButtonProps) {
  const busy = state === 'transcribing' || state === 'understanding'
  const listening = state === 'listening'
  const idle = state === 'idle'
  const look = getLook(state)

  const elapsed = useElapsed(listening)
  const limitMs = maxSeconds ? maxSeconds * 1000 : undefined
  const progress = limitMs ? Math.min(elapsed / limitMs, 1) : 0
  const timeLabel = limitMs ? formatTime(limitMs - elapsed) : formatTime(elapsed)

  // Fire onTimeout once per recording.
  const firedRef = useRef(false)
  useEffect(() => {
    if (!listening) {
      firedRef.current = false
      return
    }
    if (limitMs && elapsed >= limitMs && !firedRef.current) {
      firedRef.current = true
      onTimeout?.()
    }
  }, [listening, elapsed, limitMs, onTimeout])

  return (
    <div className="relative isolate flex flex-col items-center gap-3">
      {/* Aurora background: two slow-drifting colored blobs, tinted by state */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-24 -inset-y-10 -z-10">
        <motion.div
          className={`absolute left-[18%] top-0 h-44 w-44 rounded-full blur-3xl transition-colors duration-700 ${look.blobA}`}
          animate={{ x: [0, 40, -10, 0], y: [0, 14, -8, 0], scale: [1, 1.15, 0.95, 1] }}
          transition={{ duration: 9, ease: 'easeInOut', repeat: Infinity }}
        />
        <motion.div
          className={`absolute right-[18%] top-6 h-48 w-48 rounded-full blur-3xl transition-colors duration-700 ${look.blobB}`}
          animate={{ x: [0, -36, 12, 0], y: [0, -10, 12, 0], scale: [1, 0.9, 1.12, 1] }}
          transition={{ duration: 11, ease: 'easeInOut', repeat: Infinity }}
        />
      </div>

      <div className="relative flex h-28 w-full items-center justify-center">
        {/* Colored halo rings while idle */}
        {idle &&
          [0, 1].map((i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              className={`absolute h-20 w-20 rounded-full border ${look.ring}`}
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 1.7, opacity: 0 }}
              transition={{ duration: 2.4, ease: 'easeOut', repeat: Infinity, delay: i * 1.2 }}
            />
          ))}

        {/* Soft pulsing glow behind the recording pill */}
        {listening && (
          <motion.span
            aria-hidden="true"
            className="absolute h-20 w-[260px] rounded-full bg-[#f43f5e]/40 blur-2xl"
            animate={{ opacity: [0.35, 0.8, 0.35], scale: [1, 1.08, 1] }}
            transition={{ duration: 1.6, ease: 'easeInOut', repeat: Infinity }}
          />
        )}

        <motion.button
          type="button"
          onClick={onClick}
          disabled={busy}
          aria-label={listening ? 'Stop recording' : 'Start recording'}
          whileTap={{ scale: 0.96 }}
          initial={false}
          animate={{
            width: listening ? 260 : 80,
            scale: idle ? [1, 1.05, 1] : 1,
          }}
          transition={{
            width: spring,
            scale: idle
              ? { duration: 3, ease: 'easeInOut', repeat: Infinity }
              : { duration: 0.2 },
          }}
          className={`relative z-10 flex h-20 items-center justify-center overflow-hidden rounded-full
                      border bg-gradient-to-br text-white
                      shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-[box-shadow,background-color,border-color] duration-300
                      disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-4
                      focus-visible:outline-white/70 ${look.btn} ${look.glow}`}
        >
          {/* Glossy highlight across the top half */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent"
          />

          <AnimatePresence mode="wait" initial={false}>
            {listening ? (
              <motion.div
                key="recording"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                className="relative flex w-full items-center justify-between gap-3 px-5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                </span>
                <Waveform />
                <span className="w-11 shrink-0 text-right text-sm font-medium tabular-nums">
                  {timeLabel}
                </span>
              </motion.div>
            ) : (
              <motion.span
                key={state}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.18 }}
                className="relative flex"
              >
                <StateIcon state={state} />
              </motion.span>
            )}
          </AnimatePresence>

          {/* Countdown progress line (only when maxSeconds is set) */}
          {listening && limitMs && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-0.5 bg-white/80"
              style={{ width: `${progress * 100}%` }}
            />
          )}
        </motion.button>
      </div>

      {/* Screen readers announce each state change */}
      <p
        role="status"
        aria-live="polite"
        className={`text-sm font-medium transition-colors duration-500 ${look.text}`}
      >
        {voiceStateLabels[state]}
      </p>
    </div>
  )
}