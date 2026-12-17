import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Button from '../../components/ui/Button'
import GlassPanel from '../../components/ui/GlassPanel'
import GlassStage from '../../components/ui/GlassStage'
import Notice from '../../components/ui/Notice'
import TextField from '../../components/ui/TextField'
import { useAuth } from '../../features/auth/useAuth'
import { profileSchema, type ProfileValues } from '../../lib/settings'
import { describeApiError } from '../../lib/api'
import { updateProfile } from '../../lib/endpoints'

export default function ProfileSettings() {
  const { user, logout, logoutEverywhere } = useAuth()
  const [notice, setNotice] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user?.fullName ?? '', email: user?.email ?? '' },
  })

   const onSubmit = async (values: ProfileValues) => {
    try {
      await updateProfile(values.fullName)
      setNotice('Profile updated.')
    } catch (err) {
      setNotice(describeApiError(err))
    }
  }

  return (
    <GlassStage>
      <div className="space-y-6 [color-scheme:dark]">
        <GlassPanel>
          <h2 className="font-medium text-white">Profile</h2>
          <p className="mt-1 text-sm text-[#9ba8ab]">Your name and sign-in email.</p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            <TextField
              label="Full name"
              autoComplete="name"
              error={errors.fullName?.message}
              {...register('fullName')}
            />
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <p className="text-xs text-[#9ba8ab]">
              Changing your email will require verifying the new address.
            </p>
            <Button type="submit">Save profile</Button>
            {notice && <Notice>{notice}</Notice>}
          </form>
        </GlassPanel>

        <GlassPanel>
          <h2 className="font-medium text-white">Sessions</h2>
          <p className="mt-1 text-sm text-[#9ba8ab]">
            Sign out of this device, or end every session on every device.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => void logout()}>
              Sign out
            </Button>
            <Button variant="secondary" onClick={() => void logoutEverywhere()}>
              Sign out of all devices
            </Button>
          </div>
        </GlassPanel>
      </div>
    </GlassStage>
  )
}
