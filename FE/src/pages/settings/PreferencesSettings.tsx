import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Button from '../../components/ui/Button'
import GlassPanel from '../../components/ui/GlassPanel'
import GlassStage from '../../components/ui/GlassStage'
import Notice from '../../components/ui/Notice'
import SelectField from '../../components/ui/SelectField'
import TextField from '../../components/ui/TextField'
import {
  currencyOptions,
  dateFormatOptions,
  languageOptions,
  preferencesSchema,
  timezoneOptions,
  type PreferencesValues,
} from '../../lib/settings'
import { describeApiError } from '../../lib/api'
import { updateSettings } from '../../lib/endpoints'

export default function PreferencesSettings() {
  const [notice, setNotice] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PreferencesValues>({
    resolver: zodResolver(preferencesSchema),
    // The app's defaults from the product spec.
    defaultValues: {
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD-MM-YYYY',
      language: 'en',
      monthlyBudget: '',
    },
  })

    const onSubmit = async (values: PreferencesValues) => {
    try {
      await updateSettings(values)
      setNotice('Preferences updated.')
    } catch (err) {
      setNotice(describeApiError(err))
    }
  }

  return (
    <GlassStage>
      {/* [color-scheme:dark] keeps native dropdowns readable on the dark glass */}
      <GlassPanel className="[color-scheme:dark]">
        <h2 className="font-medium text-white">Preferences</h2>
        <p className="mt-1 text-sm text-[#9ba8ab]">
          These control how amounts, dates and reports are shown to you.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <SelectField
            label="Currency"
            options={currencyOptions}
            error={errors.currency?.message}
            {...register('currency')}
          />
          <SelectField
            label="Timezone"
            options={timezoneOptions}
            error={errors.timezone?.message}
            {...register('timezone')}
          />
          <SelectField
            label="Date format"
            options={dateFormatOptions}
            error={errors.dateFormat?.message}
            {...register('dateFormat')}
          />
          <SelectField
            label="Language"
            options={languageOptions}
            error={errors.language?.message}
            {...register('language')}
          />
          <TextField
            label="Overall monthly budget (optional)"
            inputMode="decimal"
            placeholder="e.g. 25000"
            error={errors.monthlyBudget?.message}
            {...register('monthlyBudget')}
          />
          <Button type="submit">Save preferences</Button>
          {notice && <Notice>{notice}</Notice>}
        </form>
      </GlassPanel>
    </GlassStage>
  )
}
