import { motion } from 'motion/react'

type Mood = 'idle' | 'greeting' | 'thinking' | 'happy'

interface DimeProps {
  mood?: Mood
  size?: number
}

export default function Dime({
  mood = 'idle',
  size = 56,
}: DimeProps) {
  const happy = mood === 'happy'
  const thinking = mood === 'thinking'
  const greeting = mood === 'greeting'

  return (
    <motion.svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      style={{ overflow: 'visible' }}
      animate={
        greeting
          ? { y: [0, -12, 0], rotate: [0, -10, 10, -8, 0] }
          : thinking
            ? { rotate: [0, -5, 0, 5, 0] }
            : happy
              ? { y: [0, -9, 0, -5, 0] }
              : { y: [0, -5, 0] }
      }
      transition={
        greeting
          ? { duration: 1, ease: 'easeInOut' }
          : thinking
            ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
            : happy
              ? { duration: 0.8, repeat: 2 }
              : { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
      }
    >
      <defs>
        {/* Main gold gradient */}
        <radialGradient id="dimeGold" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#fff7ae" />
          <stop offset="30%" stopColor="#fcd34d" />
          <stop offset="65%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>

        {/* Outer rim */}
        <linearGradient id="dimeRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>

        {/* Face shine */}
        <linearGradient id="dimeShine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        <filter id="dimeShadow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* Ground shadow */}
      <ellipse
        cx="60"
        cy="109"
        rx="27"
        ry="5"
        fill="#000000"
        opacity="0.2"
        filter="url(#dimeShadow)"
      />

      {/* Floating sparkles */}
      <motion.g
        animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{ transformOrigin: '60px 60px' }}
      >
        <path d="M17 23 L20 16 L23 23 L30 26 L23 29 L20 36 L17 29 L10 26 Z"
          fill="#fcd34d" />
        <path d="M94 25 L96 20 L98 25 L103 27 L98 29 L96 34 L94 29 L89 27 Z"
          fill="#fde68a" />
      </motion.g>

      {/* Arms */}
      <motion.g
        animate={
          greeting
            ? { rotate: [0, 30, -15, 30, 0] }
            : happy
              ? { rotate: [0, -10, 10, 0] }
              : { rotate: 0 }
        }
        transition={{
          duration: greeting ? 0.7 : 1.2,
          repeat: greeting ? 1 : happy ? 2 : 0,
        }}
        style={{ transformOrigin: '23px 65px' }}
      >
        <path
          d="M25 65 Q14 64 12 53"
          fill="none"
          stroke="#b45309"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle cx="12" cy="51" r="5" fill="#fcd34d" />
      </motion.g>

      <motion.g
        animate={happy ? { rotate: [0, 10, -10, 0] } : { rotate: 0 }}
        style={{ transformOrigin: '97px 65px' }}
      >
        <path
          d="M95 65 Q106 64 108 53"
          fill="none"
          stroke="#b45309"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle cx="108" cy="51" r="5" fill="#fcd34d" />
      </motion.g>

      {/* Main coin body */}
      <circle
        cx="60"
        cy="62"
        r="43"
        fill="url(#dimeRim)"
        stroke="#92400e"
        strokeWidth="2"
      />

      {/* Inner coin */}
      <circle
        cx="60"
        cy="60"
        r="38"
        fill="url(#dimeGold)"
        stroke="#fde68a"
        strokeWidth="2"
      />

      {/* Decorative inner border */}
      <circle
        cx="60"
        cy="60"
        r="34"
        fill="none"
        stroke="#b45309"
        strokeWidth="0.8"
        opacity="0.4"
      />

      {/* Coin shine */}
      <path
        d="M31 42 Q39 22 60 23 Q76 23 86 36 Q67 27 49 35 Q39 39 31 42"
        fill="url(#dimeShine)"
      />

      {/* Currency symbol */}
      <text
        x="60"
        y="39"
        textAnchor="middle"
        fontSize="12"
        fontWeight="900"
        fill="#a16207"
        opacity="0.85"
      >
        ₹
      </text>

      {/* Eyebrows */}
      <motion.g
        animate={
          thinking
            ? { y: -3 }
            : greeting
              ? { y: [-2, 0, -2] }
              : happy
                ? { y: -2 }
                : { y: [0, -1, 0] }
        }
        transition={{ duration: 1, repeat: thinking || happy ? Infinity : 1 }}
      >
        <path
          d={thinking
            ? "M40 44 Q46 39 51 43"
            : "M38 43 Q44 38 50 43"}
          fill="none"
          stroke="#78350f"
          strokeWidth="3"
          strokeLinecap="round"
        />

        <path
          d="M70 43 Q76 38 82 43"
          fill="none"
          stroke="#78350f"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </motion.g>

      {/* Eyes */}
      <motion.g
        animate={
          thinking
            ? { y: -3, scaleY: 0.85 }
            : happy
              ? { scaleY: 0.45 }
              : { scaleY: [1, 1, 0.1, 1, 1] }
        }
        transition={
          happy
            ? { duration: 0.3 }
            : thinking
              ? { duration: 0.5 }
              : { duration: 3.5, repeat: Infinity, times: [0, 0.45, 0.48, 0.52, 1] }
        }
        style={{ transformOrigin: '60px 54px' }}
      >
        {/* Eye whites */}
        <ellipse cx="44" cy="54" rx="7" ry="9" fill="#fff7ed" />
        <ellipse cx="76" cy="54" rx="7" ry="9" fill="#fff7ed" />

        {/* Pupils */}
        <motion.g
          animate={
            thinking
              ? { x: [0, 3, 3], y: [-2, -3, -2] }
              : greeting
                ? { x: [0, 2, 0] }
                : { x: 0, y: 0 }
          }
          transition={{ duration: 1.5, repeat: thinking ? Infinity : 0 }}
        >
          <circle cx="45" cy="55" r="4.5" fill="#451a03" />
          <circle cx="77" cy="55" r="4.5" fill="#451a03" />

          {/* Eye highlights */}
          <circle cx="46.5" cy="53" r="1.6" fill="white" />
          <circle cx="78.5" cy="53" r="1.6" fill="white" />
        </motion.g>
      </motion.g>

      {/* Cheeks */}
      <motion.g
        animate={{ opacity: happy || greeting ? 0.9 : 0.55 }}
        transition={{ duration: 0.3 }}
      >
        <ellipse cx="32" cy="67" rx="7" ry="4" fill="#fb7185" opacity="0.55" />
        <ellipse cx="88" cy="67" rx="7" ry="4" fill="#fb7185" opacity="0.55" />
      </motion.g>

      {/* Mouth */}
      <motion.path
        d={
          thinking
            ? "M55 75 Q60 71 65 75"
            : happy || greeting
              ? "M43 69 Q60 91 77 69"
              : "M47 70 Q60 81 73 70"
        }
        fill={happy || greeting ? "#78350f" : "none"}
        stroke="#78350f"
        strokeWidth="3.5"
        strokeLinecap="round"
        animate={
          happy || greeting
            ? { scaleY: [1, 1.08, 1] }
            : { scaleY: 1 }
        }
        transition={{ duration: 0.6, repeat: happy ? 2 : 0 }}
        style={{ transformOrigin: '60px 75px' }}
      />

      {/* Tongue on happy expression */}
      {(happy || greeting) && (
        <motion.path
          d="M55 81 Q60 87 65 81"
          fill="#fb7185"
          stroke="#fb7185"
          strokeWidth="2"
          animate={{ scaleY: [0.8, 1, 0.8] }}
          transition={{ duration: 0.7, repeat: 2 }}
        />
      )}

      {/* Thinking indicator */}
      {thinking && (
        <motion.g
          animate={{ opacity: [0, 1, 0], y: [3, -3, 3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <circle cx="94" cy="24" r="3" fill="#fcd34d" />
          <circle cx="103" cy="15" r="4" fill="#fcd34d" />
          <text x="103" y="17" fontSize="7" fill="#78350f" textAnchor="middle">
            ?
          </text>
        </motion.g>
      )}

      {/* Happy sparkle */}
      {happy && (
        <motion.path
          d="M94 43 L97 35 L100 43 L108 46 L100 49 L97 57 L94 49 L86 46 Z"
          fill="#fff7ae"
          animate={{ rotate: [0, 90, 180], scale: [0.7, 1.2, 0.7] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{ transformOrigin: '97px 46px' }}
        />
      )}
    </motion.svg>
  )
}