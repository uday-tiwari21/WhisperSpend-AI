import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Send, X, Sparkles, MessageCircle } from 'lucide-react'
import Dime from './Dime'
import { sendChatMessage } from '../../lib/endpoints'
import { describeApiError } from '../../lib/api'

interface Message {
  role: 'user' | 'dime'
  text: string
}

const GREET_EVENT = 'dime:greet'
const GREET_KEY = 'dime-greeted-session'

type Mood = 'idle' | 'greeting' | 'thinking' | 'happy'

export default function DimeWidget() {
  const [open, setOpen] = useState(false)
  const [mood, setMood] = useState<Mood>('idle')
  const [bubble, setBubble] = useState<string | null>(null)

  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'dime',
      text: "Hey there! 👋 I'm Dime, your personal money companion. Ask me anything about your spending, debts, budgets or financial habits!",
    },
  ])

  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Clear existing timers
  function clearTimers() {
    if (moodTimer.current) clearTimeout(moodTimer.current)
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current)
  }

  // Temporarily change Dime's expression
  function changeMood(nextMood: Mood, duration = 1200) {
    if (moodTimer.current) clearTimeout(moodTimer.current)

    setMood(nextMood)

    if (nextMood !== 'idle' && nextMood !== 'thinking') {
      moodTimer.current = setTimeout(() => {
        setMood('idle')
      }, duration)
    }
  }

  // Greeting animation
  useEffect(() => {
    function handleGreet() {
      try {
        if (sessionStorage.getItem(GREET_KEY)) return
        sessionStorage.setItem(GREET_KEY, '1')
      } catch {
        // Continue without session storage if unavailable.
      }

      clearTimers()

      setMood('greeting')
      setBubble("Welcome back! 👋 Ready to make your money smarter?")

      moodTimer.current = setTimeout(() => {
        setMood('idle')
      }, 1200)

      bubbleTimer.current = setTimeout(() => {
        setBubble(null)
      }, 5500)
    }

    window.addEventListener(GREET_EVENT, handleGreet)

    return () => {
      window.removeEventListener(GREET_EVENT, handleGreet)
      clearTimers()
    }
  }, [])

  // Automatically scroll to latest message
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, open, sending])

  // Focus input when chat opens
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 250)
      return () => clearTimeout(timer)
    }
  }, [open])

  // Send message
  async function handleSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const text = input.trim()

    if (!text || sending) return

    setMessages((previous) => [
      ...previous,
      { role: 'user', text },
    ])

    setInput('')
    setError('')
    setSending(true)

    clearTimers()
    setMood('thinking')

    try {
            const recentHistory = messages.slice(-8).map((m) => ({
        role: (m.role === 'dime' ? 'assistant' : 'user') as 'user' | 'assistant',
        text: m.text,
      }))
      const { reply } = await sendChatMessage(text, recentHistory)

      setMessages((previous) => [
        ...previous,
        { role: 'dime', text: reply },
      ])

      changeMood('happy', 1800)
    } catch (err) {
      setError(describeApiError(err))
      setMood('idle')
    } finally {
      setSending(false)
    }
  }

  // Open and close chat
  function toggleChat() {
    setOpen((previous) => !previous)
    setBubble(null)

    if (bubbleTimer.current) {
      clearTimeout(bubbleTimer.current)
    }
  }

  return (
    <div className="fixed bottom-20 right-5 z-30 lg:bottom-6">

      {/* Greeting bubble */}
      <AnimatePresence>
        {bubble && !open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="mb-3 ml-auto max-w-[240px] rounded-2xl rounded-br-sm
                       border border-[#f59e0b]/25 bg-[#11212d]
                       px-4 py-3 text-sm text-[#ccd0cf] shadow-2xl"
          >
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-400">
              <Sparkles className="h-3 w-3" />
              Dime says
            </div>

            {bubble}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 25, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="mb-4 flex h-[min(500px,calc(100dvh-8rem))]
                       w-[min(22rem,calc(100vw-2.5rem))]
                       flex-col overflow-hidden rounded-3xl
                       border border-[#ccd0cf]/15 bg-[#0b1b24]
                       shadow-[0_20px_70px_rgba(0,0,0,0.55)]"
          >

            {/* Header */}
            <div className="relative overflow-hidden border-b border-[#ccd0cf]/10
                            bg-gradient-to-br from-[#253745] via-[#11212d] to-[#06141b]
                            px-4 py-4">

              <div className="pointer-events-none absolute -right-8 -top-12
                              h-36 w-36 rounded-full bg-amber-400/10 blur-3xl" />

              <div className="relative flex items-center justify-between">

                <div className="flex items-center gap-3">

                  {/* Animated Dime avatar */}
                  <div className="relative flex h-12 w-12 items-center justify-center
                                  rounded-2xl border border-amber-400/25
                                  bg-amber-400/10 shadow-inner">
                    <Dime mood={mood} size={42} />

                    <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5
                                     rounded-full border-2 border-[#11212d]
                                     bg-emerald-400" />
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-bold tracking-wide text-[#ccd0cf]">
                        Dime
                      </h3>
                      <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                    </div>

                    <p className="text-[11px] text-[#9ba8ab]">
                      {sending
                        ? 'Thinking about your finances...'
                        : 'Your personal money companion'}
                    </p>
                  </div>

                </div>

                <button
                  type="button"
                  aria-label="Close chat"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/5
                             p-2 text-[#9ba8ab] transition-all
                             hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>

              </div>

              {/* Bottom tagline */}
              <div className="relative mt-3 flex items-center gap-1.5 text-[10px]
                              font-medium text-amber-300/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                AI-powered financial insights
              </div>

            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              role="log"
              aria-live="polite"
              aria-label="Chat messages"
              className="flex-1 space-y-4 overflow-y-auto
                         bg-gradient-to-b from-[#06141b] to-[#0b1b24]
                         px-4 py-4"
            >

              {/* Date / welcome separator */}
              <div className="flex justify-center">
                <span className="rounded-full border border-white/5
                                 bg-white/[0.03] px-3 py-1
                                 text-[10px] text-[#9ba8ab]">
                  Your money, made simpler ✨
                </span>
              </div>

              {messages.map((message, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className={`flex items-end gap-2 ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >

                  {/* Dime avatar beside response */}
                  {message.role === 'dime' && (
                    <div className="mb-1 flex h-7 w-7 shrink-0
                                    items-center justify-center rounded-full
                                    border border-amber-400/20 bg-amber-400/10">
                      <Dime size={25} mood="idle" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-3 text-[13px]
                                leading-relaxed shadow-sm ${
                      message.role === 'user'
                        ? 'rounded-br-sm border border-amber-400/20 bg-gradient-to-br from-amber-500 to-amber-600 text-[#1c1917]'
                        : 'rounded-bl-sm border border-[#ccd0cf]/10 bg-[#253745]/65 text-[#ccd0cf]'
                    }`}
                  >
                    {message.text}
                  </div>

                </motion.div>
              ))}

              {/* Animated typing indicator */}
              {sending && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-end gap-2"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center
                                  rounded-full border border-amber-400/20 bg-amber-400/10">
                    <Dime mood="thinking" size={25} />
                  </div>

                  <div className="flex items-center gap-1.5 rounded-2xl
                                  rounded-bl-sm border border-[#ccd0cf]/10
                                  bg-[#253745]/65 px-4 py-3">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="h-1.5 w-1.5 rounded-full bg-amber-400"
                        animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                        transition={{
                          duration: 0.7,
                          repeat: Infinity,
                          delay: dot * 0.15,
                        }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}

            </div>

            {/* Error message */}
            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="px-4 py-2 text-xs text-red-400"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Input area */}
            <form
              onSubmit={handleSend}
              className="border-t border-[#ccd0cf]/10 bg-[#11212d]
                         p-3"
            >

              <div className="flex items-center gap-2 rounded-2xl
                              border border-[#ccd0cf]/10 bg-[#06141b]
                              p-1.5 transition-all
                              focus-within:border-amber-400/40
                              focus-within:ring-2 focus-within:ring-amber-400/10">

                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Dime anything..."
                  aria-label="Message Dime"
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2
                             text-sm text-[#ccd0cf] outline-none
                             placeholder:text-[#71838a]"
                />

                <motion.button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  className="flex h-10 w-10 shrink-0 items-center
                             justify-center rounded-xl
                             bg-gradient-to-br from-amber-400 to-amber-600
                             text-[#451a03] shadow-md shadow-amber-500/20
                             transition-opacity disabled:cursor-not-allowed
                             disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </motion.button>

              </div>

              <p className="mt-2 text-center text-[9px] text-[#71838a]">
                Dime AI · Your friendly financial companion
              </p>

            </form>

          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating mascot button */}
      <div className="flex justify-end">

        <motion.button
          type="button"
          aria-label={open ? 'Close Dime chat' : 'Open Dime chat'}
          aria-expanded={open}
          onClick={toggleChat}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          className="group relative flex h-[68px] w-[68px]
                     items-center justify-center rounded-full
                     border border-amber-300/40
                     bg-gradient-to-br from-[#253745] to-[#06141b]
                     shadow-[0_8px_30px_rgba(0,0,0,0.45)]
                     transition-shadow hover:shadow-[0_8px_35px_rgba(245,158,11,0.25)]"
        >

          {/* Animated glow */}
          <motion.span
            className="absolute inset-0 rounded-full border border-amber-400/30"
            animate={{
              scale: [1, 1.15, 1],
              opacity: [0.6, 0, 0.6],
            }}
            transition={{ duration: 2.5, repeat: Infinity }}
          />

          {/* Mascot */}
          <div className="relative z-10">
            <Dime mood={mood} size={58} />
          </div>

          {/* Chat notification indicator */}
          {!open && (
            <motion.span
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -right-0.5 -top-0.5 flex h-5 w-5
                         items-center justify-center rounded-full
                         border-2 border-[#06141b] bg-amber-400"
            >
              <MessageCircle className="h-2.5 w-2.5 text-[#451a03]" />
            </motion.span>
          )}

        </motion.button>

      </div>

    </div>
  )
}

// Call this from any page to make Dime greet the user once per browser session.
export function triggerDimeGreeting() {
  window.dispatchEvent(new CustomEvent(GREET_EVENT))
}