export type CloudStatus = 'saved' | 'saving' | 'offline' | 'error'

interface Situation {
  failed: boolean
  online: boolean
  pending: boolean
}

export function cloudStatus({ failed, online, pending }: Situation): CloudStatus {
  if (failed) return 'error'
  if (!online) return 'offline'
  if (pending) return 'saving'
  return 'saved'
}
