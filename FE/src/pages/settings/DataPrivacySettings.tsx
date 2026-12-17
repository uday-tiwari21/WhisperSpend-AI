import { useState } from 'react'
import Button from '../../components/ui/Button'
import GlassPanel from '../../components/ui/GlassPanel'
import GlassStage from '../../components/ui/GlassStage'
import Notice from '../../components/ui/Notice'
import TextField from '../../components/ui/TextField'
import { api, describeApiError } from '../../lib/api'

interface ExportData {
  accounts: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  people: { id: string; name: string }[]
  debts: { id: string; personId: string }[]
  transactions: {
    transactionDate: string
    type: string
    status: string
    categoryId: string | null
    debtRecordId: string | null
    description: string | null
    paymentMethod: string | null
    entries: { accountId: string; amount: string }[]
  }[]
}

function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: string) {
  // Stops spreadsheet apps from running text as a formula (numbers stay as they are).
  const safe = /^[=+\-@]/.test(value) && Number.isNaN(Number(value)) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

function toCsv(data: ExportData) {
  const names = new Map(
    [...data.accounts, ...data.categories, ...data.people].map((x) => [x.id, x.name]),
  )
  const debtPerson = new Map(data.debts.map((d) => [d.id, names.get(d.personId) ?? '']))

  const header = ['Date', 'Type', 'Status', 'Account', 'Amount', 'Category', 'Person', 'Payment method', 'Description']
  // One row per account movement, so a transfer appears as two rows.
  const rows = data.transactions.flatMap((t) =>
    t.entries.map((e) => [
      t.transactionDate.slice(0, 10),
      t.type,
      t.status,
      names.get(e.accountId) ?? '',
      e.amount,
      names.get(t.categoryId ?? '') ?? '',
      debtPerson.get(t.debtRecordId ?? '') ?? '',
      t.paymentMethod ?? '',
      t.description ?? '',
    ]),
  )
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
}

export default function DataPrivacySettings() {
  const [confirmText, setConfirmText] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [exportNotice, setExportNotice] = useState('')
  const [deleteNotice, setDeleteNotice] = useState('')

  async function handleExport(format: 'csv' | 'json') {
    setBusy(true)
    setExportNotice('')
    try {
      const data = await api<ExportData>('/api/data/export')
      const day = new Date().toISOString().slice(0, 10)
      if (format === 'csv') {
        // The leading \uFEFF makes Excel read ₹ and Hindi text correctly.
        downloadFile(`spendwise-transactions-${day}.csv`, '\uFEFF' + toCsv(data), 'text/csv;charset=utf-8')
      } else {
        downloadFile(`spendwise-data-${day}.json`, JSON.stringify(data, null, 2), 'application/json')
      }
    } catch (error) {
      setExportNotice(describeApiError(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    setDeleteNotice('')
    try {
      await api<void>('/api/data/account', { method: 'DELETE', body: { password } })
      window.location.replace('/') // full reload clears the signed-in state
    } catch (error) {
      setDeleteNotice(describeApiError(error))
      setBusy(false)
    }
  }

  return (
    <GlassStage>
      <div className="space-y-6 [color-scheme:dark]">
        <GlassPanel>
          <h2 className="font-medium text-white">Your data</h2>
          <p className="mt-1 text-sm text-[#9ba8ab]">You own your financial records. Export them any time.</p>

          <div className="mt-6 divide-y divide-[#ccd0cf]/10">
            <div className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="text-sm font-medium text-white">Export transactions</p>
                <p className="mt-0.5 text-xs text-[#9ba8ab]">Download all transactions as a CSV file.</p>
              </div>
              <Button variant="secondary" disabled={busy} onClick={() => handleExport('csv')}>
                Export CSV
              </Button>
            </div>
            <div className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="text-sm font-medium text-white">Download all my data</p>
                <p className="mt-0.5 text-xs text-[#9ba8ab]">Your records and settings, in one JSON file.</p>
              </div>
              <Button variant="secondary" disabled={busy} onClick={() => handleExport('json')}>
                Download
              </Button>
            </div>
          </div>
          {exportNotice && <Notice>{exportNotice}</Notice>}
        </GlassPanel>

        {/* Danger zone keeps the app's original red (expense color) */}
        <GlassPanel className="border-expense/30!">
          <h2 className="font-medium text-expense">Delete account</h2>
          <p className="mt-1 text-sm text-[#9ba8ab]">
            Permanently removes your account and all your financial records. This cannot be undone.
          </p>

          <div className="mt-4 space-y-4">
            <TextField
              id="delete-password"
              label="Your password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <TextField
              id="confirm-delete"
              label="Type DELETE to confirm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              autoComplete="off"
            />
            <Button
              variant="danger"
              disabled={busy || !password || confirmText !== 'DELETE'}
              onClick={handleDelete}
            >
              Delete my account
            </Button>
            {deleteNotice && <Notice>{deleteNotice}</Notice>}
          </div>
        </GlassPanel>
      </div>
    </GlassStage>
  )
}