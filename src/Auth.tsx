import { useState, type FormEvent } from 'react'
import { db } from './supabase'
import { Button, Card, Field } from './ui'
type Mode = 'login' | 'oubli' | 'demande' | 'nouveau'
const titres = { login: 'Connexion', oubli: 'Mot de passe oublié', demande: 'Demander un compte', nouveau: 'Choisir un mot de passe' }
export default function Auth({ initial = 'login', done }: { initial?: Mode; done?: () => void }) {
  const [mode, setMode] = useState<Mode>(initial)
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg('')
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const { error } =
      mode === 'login' ? await db.auth.signInWithPassword({ email: f.email, password: f.password })
      : mode === 'oubli' ? await db.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin })
      : mode === 'demande' ? await db.from('demandes').insert({ nom: f.nom, prenom: f.prenom, email: f.email })
      : await db.auth.updateUser({ password: f.password })
    setBusy(false)
    if (error) setMsg('Échec : vérifiez votre saisie puis réessayez.')
    else if (mode === 'oubli') setMsg('Si ce compte existe, un mail vient de partir.')
    else if (mode === 'demande') setMsg('Demande envoyée à l’administrateur.')
    else if (mode === 'nouveau') done?.()
  }
  return <Card>
    <h2 className="text-lg font-semibold">{titres[mode]}</h2>
    <form key={mode} onSubmit={submit} className="grid gap-4">
      {mode === 'demande' && <><Field label="Nom" name="nom" /><Field label="Prénom" name="prenom" /></>}
      {mode !== 'nouveau' && <Field label="Adresse mail" name="email" type="email" />}
      {(mode === 'login' || mode === 'nouveau') && <Field label="Mot de passe" name="password" type="password" minLength={8} />}
      <Button disabled={busy}>{busy ? 'Envoi…' : 'Valider'}</Button>
    </form>
    <p role="status" className="text-sm">{msg}</p>
    {mode !== 'nouveau' && (['login', 'oubli', 'demande'] as const).filter(m => m !== mode).map(m =>
      <button key={m} onClick={() => { setMode(m); setMsg('') }} className="text-sm text-blue-700 underline">{titres[m]}</button>)}
  </Card>
}
