import { useState } from 'react'
import Button from '../../components/ui/Button'
import GlassPanel from '../../components/ui/GlassPanel'
import Notice from '../../components/ui/Notice'
import ToggleSwitch from '../../components/ui/ToggleSwitch'

const events = [
  {
    key: 'budget',
    title: 'Budget alerts',
    text: 'When spending is close to, or over, a budget.',
  },
  {
    key: 'bills',
    title: 'Bills and recurring payments',
    text: 'Upcoming bills, subscriptions and salary.',
  },
  {
    key: 'debts',
    title: 'Debt repayments',
    text: 'Repayments you owe or are expecting.',
  },
  {
    key: 'unusual',
    title: 'Unusual spending',
    text: 'Spending that stands out from your usual pattern.',
  },
  {
    key: 'receipts',
    title: 'Failed receipt processing',
    text: 'When a receipt could not be read.',
  },
] as const

type EventKey = (typeof events)[number]['key']
type Channel = 'inApp' | 'email'
type Prefs = Record<EventKey, Record<Channel, boolean>>

const initialPrefs = Object.fromEntries(
  events.map((e) => [e.key, { inApp: true, email: false }]),
) as Prefs

export default function NotificationSettings() {
  const [prefs, setPrefs] = useState<Prefs>(initialPrefs)
  const [notice, setNotice] = useState('')

  const setChannel = (
    key: EventKey,
    channel: Channel,
    value: boolean,
  ) =>
    setPrefs((current) => ({
      ...current,
      [key]: {
        ...current[key],
        [channel]: value,
      },
    }))

  return (
    <GlassPanel>
      <h2 className="font-medium text-[#e4e7e5]">Notifications</h2>

      <p className="mt-1 text-sm text-[#929fa1]">
        Choose what to be told about, and where.
      </p>

      <div className="mt-6">
        <div className="flex items-center gap-6 pb-2 text-xs font-medium text-[#929fa1]">
          <span className="flex-1">Event</span>
          <span className="w-11 text-center">In-app</span>
          <span className="w-11 text-center">Email</span>
        </div>

        <ul className="divide-y divide-white/10">
          {events.map((event) => (
            <li
              key={event.key}
              className="flex items-center gap-6 py-4"
            >
              <div className="flex-1">
                <p className="text-sm font-medium text-[#e4e7e5]">
                  {event.title}
                </p>

                <p className="mt-0.5 text-xs text-[#929fa1]">
                  {event.text}
                </p>
              </div>

              <ToggleSwitch
                label={`${event.title}: in-app`}
                checked={prefs[event.key].inApp}
                onChange={(e) =>
                  setChannel(event.key, 'inApp', e.target.checked)
                }
              />

              <ToggleSwitch
                label={`${event.title}: email`}
                checked={prefs[event.key].email}
                onChange={(e) =>
                  setChannel(event.key, 'email', e.target.checked)
                }
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 space-y-4">
        <Button
          onClick={() =>
            setNotice(
              'Notification settings will be saved once the backend is built (Phase 2). Nothing was stored.',
            )
          }
        >
          Save notifications
        </Button>

        {notice && <Notice>{notice}</Notice>}
      </div>
    </GlassPanel>
  )
}