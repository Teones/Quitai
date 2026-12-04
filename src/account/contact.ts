/** Responsável e contato mostrados na privacidade, lidos de .env.local. */
export const contact = {
  name: import.meta.env.VITE_CONTACT_NAME ?? '',
  email: import.meta.env.VITE_CONTACT_EMAIL ?? '',
}
