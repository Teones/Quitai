import { useEffect, useState } from 'react'
import { isLeaving } from '../cloud/leave.ts'
import type { AuthService, User } from './authService.ts'
import { loginMessage } from './loginMessage.ts'
import type { LoadState } from './startView.ts'

const LOCAL_ONLY = 'quitai.semConta'

/** null quando o app não tem login. */
export type LoadAuth = (() => Promise<AuthService>) | null

export function useAccount(load: LoadAuth) {
  const [service, setService] = useState<AuthService | null>(null)
  const [state, setState] = useState<LoadState>('loading')
  const [user, setUser] = useState<User | null>(null)
  const [localOnly, setLocalOnly] = useState(() => localStorage.getItem(LOCAL_ONLY) !== null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!load) return
    let active = true
    let stop: (() => void) | undefined
    let previous: string | null = null
    load().then(
      (loaded) => {
        if (!active) return
        setService(loaded)
        stop = loaded.subscribe((next) => {
          // Saiu ou trocou de conta em outra aba: recomeça, para soltar a cópia da conta.
          if (previous && next?.id !== previous && !isLeaving()) location.reload()
          previous = next?.id ?? null
          if (next) {
            // Quem entra deixa de estar no modo "sem conta".
            localStorage.removeItem(LOCAL_ONLY)
            setLocalOnly(false)
          }
          setUser(next)
          setState('ready')
        })
      },
      () => active && setState('failed'),
    )
    return () => {
      active = false
      stop?.()
    }
  }, [load])

  async function signIn() {
    if (!service) return
    setMessage('')
    setBusy(true)
    try {
      // Nada pode esperar antes daqui, senão o navegador bloqueia a janela.
      await service.signIn()
    } catch (error) {
      setMessage(loginMessage(error))
    }
    setBusy(false)
  }

  function chooseLocal() {
    localStorage.setItem(LOCAL_ONLY, 'sim')
    setLocalOnly(true)
    setMessage('')
  }

  async function signOut() {
    if (!service) return
    // Depois de sair, a tela de entrada volta.
    localStorage.removeItem(LOCAL_ONLY)
    await service.signOut()
  }

  async function confirmIdentity() {
    await service?.confirmIdentity()
  }

  async function deleteUser() {
    localStorage.removeItem(LOCAL_ONLY)
    await service?.deleteUser()
  }

  return { available: load !== null, state, user, localOnly, busy, message, signIn, signOut, chooseLocal, confirmIdentity, deleteUser }
}

export type Account = ReturnType<typeof useAccount>
