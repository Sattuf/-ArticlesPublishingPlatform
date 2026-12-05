// Google girişi yalnızca gerçek bir OAuth istemci kimliğiyle çalışır; .env.example'daki örnek değer sayılmaz.
export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
export const isGoogleConfigured =
  googleClientId.endsWith('.apps.googleusercontent.com') && !googleClientId.startsWith('your-')
