import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Session } from '@supabase/supabase-js'
import { Bike, LogOut } from 'lucide-react'
import { db, choisirMdp } from './supabase'
import Auth from './Auth'
import Sorties from './Sorties'
import Fiches from './Fiches'
import Agenda from './Agenda'
import Detail from './Detail'
import MonAgenda from './MonAgenda'
import './index.css'
const pages = { Sorties, Fiches, Agenda }
function App() {
  const [s, setS] = useState<Session | null>(); const [mdp, setMdp] = useState(choisirMdp)
  const [admin, setAdmin] = useState(false); const [page, setPage] = useState<keyof typeof pages>('Sorties')
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((e, session) => { setS(session); if (e === 'PASSWORD_RECOVERY') setMdp(true) })
    return () => data.subscription.unsubscribe()
  }, [])
  const uid = s?.user.id
  useEffect(() => {
    setAdmin(false); setPage('Sorties')
    if (uid) db.from('profils').select('role,statut').eq('id', uid).single()
      .then(({ data }) => setAdmin(data?.role === 'admin' && data.statut === 'actif'))
  }, [uid])
  const Page = pages[page]
  return <main className="mx-auto grid max-w-xl gap-6 px-4 py-8">
    <header className="flex items-center gap-2 text-blue-700"><Bike aria-hidden /><h1 className="flex-1 text-xl font-semibold">USCV Parcours</h1>
      {s && <button aria-label="Se déconnecter" className="p-3" onClick={() => db.auth.signOut()}><LogOut /></button>}</header>
    {s && admin && !mdp && <nav className="flex gap-2">{(Object.keys(pages) as (keyof typeof pages)[]).map(p =>
      <button key={p} aria-current={p === page} onClick={() => setPage(p)} className="min-h-11 flex-1 rounded-md border border-slate-200 aria-[current=true]:bg-blue-100">{p}</button>)}</nav>}
    {s === undefined ? <p>Chargement…</p> : !s ? <Auth /> : mdp ? <Auth initial="nouveau" done={() => setMdp(false)} /> : <><Page />{page === 'Sorties' && <MonAgenda id={s.user.id} />}</>}
  </main>
}
const detail = new URLSearchParams(location.search).get('detail')
createRoot(document.getElementById('root')!).render(detail ? <Detail id={detail} /> : <App />)
