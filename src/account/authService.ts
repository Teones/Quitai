export interface User {
  id: string
  name: string
  email: string
}

export interface AuthService {
  /** Avisa quem está logado, agora e a cada mudança. Devolve como parar de ouvir. */
  subscribe(listener: (user: User | null) => void): () => void
  signIn(): Promise<void>
  signOut(): Promise<void>
}
