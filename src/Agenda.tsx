import { useEffect, useState } from 'react'
import { db } from './supabase'
import { Button } from './ui'
import { creerPdf } from './pdf'
import { carte, champ, max, simple, tri, type Fiche } from './commun'
type Ev = { id: string; date: string; heure_depart: string; publie: boolean; fiche: Fiche }
const titre = (e: Ev) => {
  const c = tri(e.fiche); const [h, m] = e.heure_depart.split(':')
  return `USCV - ${c.map(x => x.km).join('/')} Km - ${c.map(x => x.denivele).join('/')} D+ [${e.date.slice(8)}/${e.date.slice(5, 7)}-${Number(h)}h${m}]`
}
export default function Agenda() {
  const [evs, setEvs] = useState<Ev[]>(); const [sel, setSel] = useState<string[]>([])
  const [mois, setMois] = useState(''); const [q, setQ] = useState(''); const [ordre, setOrdre] = useState('date'); const [msg, setMsg] = useState('')
  async function charger() {
    const { data, error } = await db.from('evenements').select('*,fiche:fiches(*,circuits(*))')
    if (error) setMsg(error.message); else setEvs(data as unknown as Ev[])
  }
  useEffect(() => { charger() }, [])
  const vues = (evs ?? []).filter(e => e.date.startsWith(mois) && simple(e.fiche.titre).includes(simple(q))).sort((a, b) =>
    ordre === 'km' || ordre === 'denivele' ? max(a.fiche, ordre) - max(b.fiche, ordre)
    : ordre === 'heure' ? a.heure_depart.localeCompare(b.heure_depart)
    : ordre === 'titre' ? a.fiche.titre.localeCompare(b.fiche.titre) : a.date.localeCompare(b.date))
  const choisis = vues.filter(e => sel.includes(e.id)).map(e => e.id)
  async function publier(publie: boolean) {
    const { error } = await db.from('evenements').update({ publie }).in('id', choisis)
    setMsg(error?.message ?? ''); setSel([]); charger()
  }
  async function retirer(e: Ev) {
    if (!confirm('Retirer la sortie du ' + e.date + ' ?')) return
    const { error } = await db.from('evenements').delete().eq('id', e.id)
    setMsg(error?.message ?? ''); charger()
  }
  return <>
    <div className="grid grid-cols-2 gap-2">
      <input aria-label="Mois" type="month" className={champ} value={mois} onChange={e => setMois(e.target.value)} />
      <input aria-label="Titre" placeholder="Titre" className={champ} value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Trier par" className={champ} value={ordre} onChange={e => setOrdre(e.target.value)}>
        {['date', 'heure', 'titre', 'km', 'denivele'].map(o => <option key={o} value={o}>Tri : {o === 'denivele' ? 'D+' : o}</option>)}</select>
      <Button onClick={() => setSel(vues.map(e => e.id))}>Tout cocher</Button>
      <Button disabled={!choisis.length} onClick={() => publier(true)}>Publier ({choisis.length})</Button>
      <Button disabled={!choisis.length} onClick={() => publier(false)}>Dépublier</Button></div>
    <p role="status">{msg}</p>
    {!evs ? <div className="h-24 animate-pulse rounded-lg bg-slate-200" /> : !vues.length ? <p>Aucune sortie.</p> : vues.map(e =>
      <article key={e.id} className={carte}>
        <label className="flex gap-3"><input type="checkbox" checked={sel.includes(e.id)} onChange={() => setSel(sel.includes(e.id) ? sel.filter(i => i !== e.id) : [...sel, e.id])} />
          <span><b>{titre(e)}</b><br />{e.fiche.titre} · {e.publie ? '✅ Publié' : 'Non publié'}</span></label>
        <div className="flex gap-2"><Button onClick={() => { setMsg('Création du PDF…'); creerPdf(e.date, e.heure_depart, e.fiche).then(() => setMsg(e.fiche.capture_path ? 'PDF créé.' : 'PDF créé sans carte : ajoutez une capture à la fiche.'), () => setMsg('Le PDF n’a pas pu être créé.')) }}>PDF</Button>
        <button className="min-h-11 px-3 text-sm underline" onClick={() => retirer(e)}>Retirer</button></div></article>)}
  </>
}
