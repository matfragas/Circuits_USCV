import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Session } from '@supabase/supabase-js'
import { Bike, LogOut } from 'lucide-react'
import { db, choisirMdp } from './supabase'
import Auth from './Auth'
import Sorties from './Sorties'
import './index.css'
function App() {
  const [s, setS] = useState<Session | null>(); const [mdp, setMdp] = useState(choisirMdp)
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((e, session) => { setS(session); if (e === 'PASSWORD_RECOVERY') setMdp(true) })
    return () => data.subscription.unsubscribe()
  }, [])
  return <main className="mx-auto grid max-w-xl gap-6 px-4 py-8">
    <header className="flex items-center gap-2 text-blue-700"><Bike aria-hidden /><h1 className="flex-1 text-xl font-semibold">USCV Parcours</h1>
      {s && <button aria-label="Se déconnecter" className="p-3" onClick={() => db.auth.signOut()}><LogOut /></button>}</header>
    {s === undefined ? <p>Chargement…</p> : !s ? <Auth /> : mdp ? <Auth initial="nouveau" done={() => setMdp(false)} /> : <Sorties />}
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
