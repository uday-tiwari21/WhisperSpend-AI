import { useState } from 'react'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Skeleton from '../components/ui/Skeleton'
import SpendingBreakdown from '../components/dashboard/SpendingBreakdown'
import VoiceButton from '../components/voice/VoiceButton'
import type { ItemStat } from '../lib/analytics'
import { voiceStateLabels, type VoiceState } from '../lib/voice'

const states = Object.keys(voiceStateLabels) as VoiceState[]

// SAMPLE FIGURES for previewing the design only. They are not real data and
// never appear on the real dashboard.
const sampleItems: ItemStat[] = [
  { name: 'Rice', totalAmount: '2000.00', purchaseCount: 4, share: 100 },
  { name: 'Vegetables', totalAmount: '1500.00', purchaseCount: 9, share: 75 },
  { name: 'Milk', totalAmount: '1200.00', purchaseCount: 12, share: 60 },
  { name: 'Cooking oil', totalAmount: '850.00', purchaseCount: 2, share: 42.5 },
  { name: 'Fruits', totalAmount: '700.00', purchaseCount: 6, share: 35 },
]

// Developer preview page. It will be removed before release.
export default function UiKitPage() {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">UI kit preview</h1>
        <p className="mt-1 text-ink-muted">Developer page for checking components.</p>
      </div>

      <Card>
        <h2 className="mb-4 text-sm font-medium text-ink-muted">Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-sm font-medium text-ink-muted">Loading skeleton</h2>
        <div className="space-y-3">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </Card>

      <div>
        <p className="mb-3 rounded-xl bg-debt/10 px-4 py-3 text-sm text-debt">
          Sample figures for previewing the design only. This is not real data.
        </p>
        <SpendingBreakdown
          periodLabel="Sample period"
          items={sampleItems}
          coverage={{ itemized: 18, total: 25 }}
        />
      </div>

      <Card>
        <h2 className="mb-4 text-sm font-medium text-ink-muted">
          Voice button (pick a state to preview it)
        </h2>
        <div className="mb-6 flex flex-wrap gap-2">
          {states.map((s) => (
            <Button
              key={s}
              variant={s === voiceState ? 'primary' : 'secondary'}
              className="px-3 py-1.5 text-xs"
              onClick={() => setVoiceState(s)}
            >
              {s}
            </Button>
          ))}
        </div>
        <VoiceButton state={voiceState} />
      </Card>
    </div>
  )
}