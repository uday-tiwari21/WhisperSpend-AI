// The states of the voice entry flow, taken from the product spec.
export type VoiceState =
  | 'idle'
  | 'listening'
  | 'transcribing'
  | 'understanding'
  | 'confirming'
  | 'saved'
  | 'error'

export const voiceStateLabels: Record<VoiceState, string> = {
  idle: 'Tap to speak',
  listening: 'Listening… tap to stop',
  transcribing: 'Processing speech…',
  understanding: 'Understanding transaction…',
  confirming: 'Confirmation required',
  saved: 'Saved successfully',
  error: "Couldn't understand that. Try again.",
}