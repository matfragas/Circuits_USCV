import { useEffect, useState } from 'react'
import { CalendarX, ExternalLink } from 'lucide-react'
import { db } from './supabase'
import { Card } from './ui'
import Medias from './Medias'
import type { Fiche } from './commun'
type Ev = { id: string; date: string; heure_depart: string; fiche: Fiche }
const jour = (d: Date) => d.toLocaleDateString('sv-SE')
export default function Sorties() {
  const [vue, setVue] = useState(''); const [evs, setEvs] = useState<Ev[]>(); const [err, setErr] = useState(false)
  useEffect(() => {
    const fin = new Date(); fin.setMonth(fin.getMonth() + 1)
    db.from('evenements').select('id,date,heure_depart,fiche:fiches(*,circuits(*))')
      .eq('publie', true).gte('date', jour(new Date())).lte('date', jour(fin)).order('date')
      .then(({ data, error }) => error ? setErr(true) : setEvs(data as unknown as Ev[]))
  }, [])
  if (err) return <p role="alert">Chargement impossible. Rechargez la page.</p>
  if (!evs) return <div aria-label="Chargement" className="h-32 animate-pulse rounded-lg bg-slate-200" />
  if (!evs.length) return <Card><CalendarX aria-hidden /><p>Aucune sortie publiée pour le mois à venir.</p></Card>
  return <>{evs.map(ev => {
    const c = [...ev.fiche.circuits].sort((a, b) => a.km - b.km)
    return <Card key={ev.id}>
      <h2 className="font-semibold">{new Date(ev.date + 'T12:00').toLocaleDateString('fr-FR', { dateStyle: 'full' })} · {ev.heure_depart.slice(0, 5)}</h2>
      <p>{ev.fiche.titre} : {c.map(x => x.km).join('/')} km, {c.map(x => x.denivele).join('/')} m D+</p>
      {c.map(x => <details key={x.rang}><summary className="cursor-pointer py-2">{x.km} km</summary>
        <p className="text-sm">{x.roadbook}</p>
        <a className="inline-flex items-center gap-1 py-2 text-blue-700 underline" href={x.openrunner_url} target="_blank" rel="noreferrer">OpenRunner <ExternalLink size={14} aria-hidden /></a></details>)}
      <button aria-expanded={vue === ev.id} className="min-h-11 rounded-md border border-slate-200" onClick={() => setVue(vue === ev.id ? '' : ev.id)}>{vue === ev.id ? 'Masquer la carte' : 'Voir la carte'}</button>
      {vue === ev.id && <Medias fiche={ev.fiche} />}
    </Card>
  })}</>
}
