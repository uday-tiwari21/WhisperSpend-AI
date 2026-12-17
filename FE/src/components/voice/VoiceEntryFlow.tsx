import { useEffect, useState } from 'react'
import Button from '../ui/Button'
import TextField from '../ui/TextField'
import VoiceButton from './VoiceButton'
import ConfirmationCard from './ConfirmationCard'
import { speechRecognitionSupported, useSpeechRecognition } from '../../features/voice/useSpeechRecognition'
import {
  createDebt,
  createTransaction,
  listAccounts,
  listDebtsByPerson,
  parseVoiceText,
  repayDebt,
  type AccountSummary,
  type CreateTransactionBody,
  type DebtDto,
  type VoiceProposal,
} from '../../lib/endpoints'
import { describeApiError } from '../../lib/api'
import type { VoiceState } from '../../lib/voice'

export default function VoiceEntryFlow({ onSaved }: { onSaved?: () => void }) {
  const [state, setState] = useState<VoiceState>('idle')
  const [manualText, setManualText] = useState('')
  const [proposal, setProposal] = useState<VoiceProposal | null>(null)
  const [matchingDebts, setMatchingDebts] = useState<DebtDto[]>([])
  const [accounts, setAccounts] = useState<AccountSummary[]>([])
  const [message, setMessage] = useState('')
  const { start, stop, listening } = useSpeechRecognition()

  useEffect(() => {
    listAccounts()
      .then((data) => setAccounts(data.accounts.filter((a) => !a.archived)))
      .catch(() => setAccounts([]))
  }, [])

  async function handleText(text: string) {
    if (!text.trim()) {
      setState('idle')
      return
    }
    setState('understanding')
    setMessage('')
    try {
      const { proposal: result } = await parseVoiceText(text)
      if (result.needsClarification) {
        setMessage(result.reason ?? "Couldn't understand that.")
        setState('error')
        return
      }
      if (result.kind === 'debt' && result.type === 'REPAYMENT' && result.personName) {
        setMatchingDebts(await listDebtsByPerson(result.personName))
      } else {
        setMatchingDebts([])
      }
      setProposal(result)
      setState('confirming')
    } catch (error) {
      setMessage(describeApiError(error))
      setState('error')
    }
  }

  function handleMicTap() {
    if (!speechRecognitionSupported) return
    if (listening) {
      stop()
      return
    }
    setState('listening')
    start(
      (text) => {
        setState('transcribing')
        void handleText(text)
      },
      (reason) => {
        setState(reason ? 'error' : 'idle')
        if (reason) {
          setMessage(
            reason === 'not-allowed'
              ? 'Microphone access was blocked. Check your browser/site permissions.'
              : reason === 'network'
                ? "Couldn't reach the speech service — if you're using Brave, try lowering Shields for this site, or use Chrome/Edge."
                : `Speech recognition stopped (${reason}). Try again or type instead.`,
          )
        }
      },
    )
  }

  function reset() {
    setProposal(null)
    setMatchingDebts([])
    setState('idle')
  }

  async function handleConfirmTransaction(edited: CreateTransactionBody) {
    try {
      await createTransaction(edited, crypto.randomUUID())
      setState('saved')
      setProposal(null)
      onSaved?.()
      setTimeout(() => setState('idle'), 2000)
    } catch (error) {
      setMessage(describeApiError(error))
      setState('error')
    }
  }

  async function handleConfirmDebt(edited: {
    direction: 'I_OWE' | 'OWED_TO_ME'
    accountId: string
    personName: string
    amount: string
  }) {
    try {
      await createDebt(edited)
      setState('saved')
      setProposal(null)
      onSaved?.()
      setTimeout(() => setState('idle'), 2000)
    } catch (error) {
      setMessage(describeApiError(error))
      setState('error')
    }
  }

  async function handleConfirmRepayment(edited: { debtId: string; accountId: string; amount: string }) {
    try {
      await repayDebt(edited.debtId, { accountId: edited.accountId, amount: edited.amount })
      setState('saved')
      setProposal(null)
      onSaved?.()
      setTimeout(() => setState('idle'), 2000)
    } catch (error) {
      setMessage(describeApiError(error))
      setState('error')
    }
  }

  if (state === 'confirming' && proposal) {
    return (
      <ConfirmationCard
        proposal={proposal}
        accounts={accounts}
        matchingDebts={matchingDebts.map((d) => ({
          id: d.id,
          direction: d.direction,
          outstandingAmount: d.outstandingAmount,
        }))}
        onConfirmTransaction={handleConfirmTransaction}
        onConfirmDebt={handleConfirmDebt}
        onConfirmRepayment={handleConfirmRepayment}
        onCancel={reset}
      />
    )
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {accounts.length === 0 && (
        <p className="rounded-xl bg-debt/10 px-4 py-3 text-sm text-debt">
          Create an account first (Accounts page) before recording transactions.
        </p>
      )}

      {speechRecognitionSupported ? (
        <VoiceButton state={listening ? 'listening' : state} onClick={handleMicTap} />
      ) : (
        <p className="text-xs text-ink-muted">Voice input isn't supported in this browser. Type instead:</p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void handleText(manualText)
          setManualText('')
        }}
        className="flex w-full max-w-md gap-2"
      >
        <TextField
          id="manual-voice-text"
          label=""
          placeholder="e.g. I borrowed 500 rupees from Rahul"
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
        />
        <Button type="submit" variant="secondary">
          Parse
        </Button>
      </form>

      {message && (
        <p role="status" className="rounded-xl bg-expense/10 px-4 py-3 text-sm text-expense">
          {message}
        </p>
      )}
      {state === 'saved' && (
        <p role="status" className="rounded-xl bg-income/10 px-4 py-3 text-sm text-income">
          Saved!
        </p>
      )}
    </div>
  )
}