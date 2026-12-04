import {
  connectAuthEmulator,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import type { AuthService } from './authService.ts'
import { getFirebaseApp } from './firebaseApp.ts'

export function createAuthService(): AuthService {
  const auth = getAuth(getFirebaseApp())
  // Só em desenvolvimento: permite testar o login no emulador, sem contas de verdade.
  const emulator = import.meta.env.VITE_AUTH_EMULATOR
  if (import.meta.env.DEV && emulator) connectAuthEmulator(auth, emulator)

  const provider = new GoogleAuthProvider()
  // Sempre pergunta qual conta usar, o que ajuda em aparelho compartilhado.
  provider.setCustomParameters({ prompt: 'select_account' })

  return {
    subscribe(listener) {
      return onAuthStateChanged(auth, (user) => {
        if (!user) listener(null)
        else listener({ id: user.uid, name: user.displayName ?? '', email: user.email ?? '' })
      })
    },
    async signIn() {
      await signInWithPopup(auth, provider)
    },
    signOut: () => signOut(auth),
    async confirmIdentity() {
      await reauthenticateWithPopup(auth.currentUser!, provider)
    },
    deleteUser: () => deleteUser(auth.currentUser!),
  }
}
