import { useState } from 'react'
import Button from '../../components/ui/Button'
import GlassPanel from '../../components/ui/GlassPanel'
import GlassStage from '../../components/ui/GlassStage'
import Notice from '../../components/ui/Notice'
import SelectField from '../../components/ui/SelectField'
import ToggleSwitch from '../../components/ui/ToggleSwitch'
import { voiceLanguageOptions } from '../../lib/settings'

export default function VoiceAiSettings() {
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [voiceLanguage, setVoiceLanguage] = useState('en-IN')
  const [insightsEnabled, setInsightsEnabled] = useState(true)
  const [notice, setNotice] = useState('')

  return (
    <GlassStage>
      <div className="space-y-6 [color-scheme:dark]">
        <GlassPanel>
          <h2 className="font-medium text-white">Voice input</h2>

          <div className="mt-4 flex items-center justify-between gap-6">
            <div>
              <p className="text-sm font-medium text-white">Enable voice entry</p>
              <p className="mt-0.5 text-xs text-[#9ba8ab]">Show the microphone for recording transactions.</p>
            </div>
            <ToggleSwitch
              label="Enable voice entry"
              checked={voiceEnabled}
              onChange={(e) => setVoiceEnabled(e.target.checked)}
            />
          </div>

          <div className="mt-4">
            <SelectField
              id="voice-language"
              label="Speaking language"
              options={voiceLanguageOptions}
              value={voiceLanguage}
              onChange={(e) => setVoiceLanguage(e.target.value)}
            />
          </div>

          <p className="mt-4 text-xs text-[#9ba8ab]">
            Every voice entry shows a confirmation card first. Nothing is saved until you approve it.
          </p>
        </GlassPanel>

        <GlassPanel>
          <h2 className="font-medium text-white">AI features</h2>
          <div className="mt-4 flex items-center justify-between gap-6">
            <div>
              <p className="text-sm font-medium text-white">Spending insights and budget coach</p>
              <p className="mt-0.5 text-xs text-[#9ba8ab]">
                Observations and suggestions based on your own records.
              </p>
            </div>
            <ToggleSwitch
              label="Spending insights and budget coach"
              checked={insightsEnabled}
              onChange={(e) => setInsightsEnabled(e.target.checked)}
            />
          </div>
        </GlassPanel>

        <GlassPanel>
          <h2 className="font-medium text-white">How voice and AI will use your data</h2>
          <p className="mt-1 text-xs text-[#9ba8ab]">
            This describes the planned design. No speech or AI provider is connected yet.
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-[#b9c3c6] marker:text-[#38bdf8]">
            <li>
              Your voice recording is sent to a speech-to-text service to become text. If your browser’s
              built-in speech recognition is used instead, your browser vendor processes the audio.
            </li>
            <li>
              The transcribed sentence is sent to an AI service to pick out the amount, category and date.
              The rest of your records are not included.
            </li>
            <li>
              When you ask the assistant a question, only the figures needed to answer it are sent.
            </li>
            <li>
              Your financial data will not be used to train external AI models without your explicit consent.
            </li>
          </ul>
        </GlassPanel>

        <div className="space-y-4">
          <Button
            onClick={() =>
              setNotice('Voice and AI settings will be saved once the backend is built (Phase 2). Nothing was stored.')
            }
          >
            Save voice and AI settings
          </Button>
          {notice && <Notice>{notice}</Notice>}
        </div>
      </div>
    </GlassStage>
  )
}
