import { getApps, initializeApp } from 'firebase/app'
import { firebaseConfig } from './config.ts'

export function getFirebaseApp() {
  return getApps()[0] ?? initializeApp(firebaseConfig()!)
}
