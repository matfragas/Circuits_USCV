import { useEffect, useState, type FormEvent } from 'react'
import { db } from './supabase'
import { Button } from './ui'
import { lireGpx } from './gpx'
import { carte, champ, max, simple, tri, type Fiche } from './commun'

export default function Fiches() {
  const [fiches, setFiches] = useState<Fiche[]>(); const [msg, setMsg] = useState('')
  const [q, setQ] = useState({ titre: '', km: '', dp: '', texte: '', ordre: 'titre' })
  const [edit, setEdit] = useState<Fiche | 'nouvelle'>(); const [prog, setProg] = useState<Fiche>()
  async function charger() {
    const { data, error } = await db.from('fiches').select('*,circuits(*)')
    if (error) setMsg(error.message); else setFiches(data as Fiche[])
  }
  useEffect(() => { charger() }, [])
  async function importerCartes(input: HTMLInputElement) {
    const images = [...(input.files ?? [])]; if (!images.length) return
    setMsg('Import en cours…')
    const { data: evs, error } = await db.from('evenements').select('date,fiche_id')
    if (error) { setMsg(error.message); return }
    const echecs: string[] = []
    for (const f of images) {
      // la date du nom de fichier d'abord, le numéro de fiche ensuite
      const date = f.name.match(/\d{4}-\d{2}-\d{2}/)?.[0]
      const num = f.name.match(/USCV-\d+/i)?.[0].toUpperCase()
      const id = evs.find(e => e.date === date)?.fiche_id ?? fiches?.find(x => x.titre === num)?.id
      if (!id) { echecs.push(f.name); continue }
      const envoi = await db.storage.from('fichiers').upload(`${id}/capture`, f, { upsert: true })
      const maj = envoi.error ?? (await db.from('fiches').update({ capture_path: `${id}/capture` }).eq('id', id)).error
      if (maj) echecs.push(f.name)
    }
    setMsg(`${images.length - echecs.length} carte(s) importée(s).` + (echecs.length ? ' Non rattachées : ' + echecs.join(', ') : ''))
    input.value = ''; charger()
  }
  async function programmer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const d = new FormData(e.currentTarget)
    const { error } = await db.from('evenements').insert({ fiche_id: prog!.id, date: d.get('date'), heure_depart: d.get('heure') })
    setMsg(error ? (error.code === '23505' ? 'Cette date a déjà une sortie.' : error.message) : 'Sortie ajoutée à l’agenda (non publiée).')
    setProg(undefined)
  }
  if (edit) return <Edition fiche={edit === 'nouvelle' ? undefined : edit} fin={() => { setEdit(undefined); charger() }} />
  const vues = fiches?.filter(f => simple(f.titre).includes(simple(q.titre))
      && max(f, 'km') >= Number(q.km) && max(f, 'denivele') >= Number(q.dp)
      && (q.texte.length < 3 || f.circuits.some(c => simple(c.roadbook).includes(simple(q.texte)))))
    .sort((a, b) => q.ordre === 'titre' ? a.titre.localeCompare(b.titre, 'fr', { numeric: true }) : max(a, q.ordre as 'km') - max(b, q.ordre as 'km'))
  const filtre = (k: keyof typeof q, label: string, type = 'text') =>
    <input aria-label={label} placeholder={label} type={type} className={champ} value={q[k]} onChange={e => setQ({ ...q, [k]: e.target.value })} />
  return <>
    <Button onClick={() => setEdit('nouvelle')}>Nouvelle fiche</Button>
    <label className={carte}>Importer des cartes<input type="file" accept="image/*" multiple onChange={e => importerCartes(e.target)} /></label>
    <div className="grid grid-cols-2 gap-2">{filtre('titre', 'Fiche (USCV-…)')}{filtre('texte', 'Roadbook (3 lettres)')}{filtre('km', 'Km minimum', 'number')}{filtre('dp', 'D+ minimum', 'number')}
      <select aria-label="Trier par" className={champ} value={q.ordre} onChange={e => setQ({ ...q, ordre: e.target.value })}>
        <option value="titre">Tri : titre</option><option value="km">Tri : km</option><option value="denivele">Tri : D+</option></select></div>
    <p role="status">{msg}</p>
    {!vues ? <div className="h-24 animate-pulse rounded-lg bg-slate-200" /> : !vues.length ? <p>Aucune fiche.</p> : vues.map(f =>
      <article key={f.id} className={carte}><h2 className="font-semibold">{f.titre}</h2>
        <p className="text-sm">{tri(f).map(c => `${c.km} km / ${c.denivele} m`).join(' · ')}</p>
        <div className="flex gap-2"><Button onClick={() => setProg(f)}>Programmer</Button><Button onClick={() => setEdit(f)}>Modifier</Button></div></article>)}
    {prog && <dialog ref={d => { if (d && !d.open) d.showModal() }} onClose={() => setProg(undefined)} className="m-auto rounded-lg p-6">
      <form onSubmit={programmer} className="grid gap-3"><h2 className="font-semibold">{prog.titre}</h2>
        <label>Date<input name="date" type="date" required className={champ} /></label>
        <label>Départ<input name="heure" type="time" required defaultValue="08:00" max="11:59" list="heures" className={champ} /></label>
        <datalist id="heures"><option value="08:00" /><option value="08:30" /><option value="09:00" /></datalist>
        <Button>Ajouter</Button><button type="button" onClick={() => setProg(undefined)}>Annuler</button></form></dialog>}
  </>
}

function Edition({ fiche, fin }: { fiche?: Fiche; fin: () => void }) {
  const [id] = useState(() => fiche?.id ?? crypto.randomUUID())
  const [n, setN] = useState(fiche?.circuits.length || 1)
  const [cree, setCree] = useState(!!fiche)
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  async function envoyer(fichier: FormDataEntryValue | null, chemin: string) {
    if (!(fichier instanceof File) || !fichier.size) return null
    const { error } = await db.storage.from('fichiers').upload(chemin, fichier, { upsert: true })
    if (error) throw error
    return chemin
  }
  async function remplir(input: HTMLInputElement, rang: number) {
    const f = input.files?.[0]; if (!f || !input.form) return
    const g = lireGpx(await f.text())
    const nom = `${g.nom} ${f.name}`.match(/USCV-(\d+)(?:-(\d+))?/i)
    const c = (n: string) => input.form!.elements.namedItem(n) as HTMLInputElement
    if (g.trace.length) { c('km' + rang).value = String(g.km); if (g.dp) c('dp' + rang).value = String(g.dp) }
    if (nom) c('titre').value = 'USCV-' + nom[1]
    setMsg(!g.trace.length ? 'Ce fichier ne contient aucune trace.'
      : nom?.[2] && Number(nom[2]) !== rang ? `Attention : ce GPX est le circuit ${nom[2]}, placé dans le circuit ${rang}.`
      : 'Km et D+ préremplis depuis le GPX : vérifiez-les.')
  }
  async function sauver(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg('')
    const d = new FormData(e.currentTarget)
    try {
      const capture_path = await envoyer(d.get('capture'), `${id}/capture`) ?? fiche?.capture_path ?? null
      const ligne = { titre: d.get('titre'), capture_path }
      const r = cree ? await db.from('fiches').update(ligne).eq('id', id) : await db.from('fiches').insert({ id, ...ligne })
      if (r.error) throw r.error
      setCree(true)
      const circuits = []
      for (let rang = 1; rang <= n; rang++) circuits.push({ fiche_id: id, rang,
        km: Number(d.get('km' + rang)), denivele: Number(d.get('dp' + rang)),
        openrunner_url: d.get('url' + rang), roadbook: d.get('rb' + rang),
        gpx_path: await envoyer(d.get('gpx' + rang), `${id}/gpx-${rang}.gpx`) ?? fiche?.circuits.find(c => c.rang === rang)?.gpx_path ?? null })
      const u = await db.from('circuits').upsert(circuits, { onConflict: 'fiche_id,rang' })
      if (u.error) throw u.error
      const s = await db.from('circuits').delete().eq('fiche_id', id).gt('rang', n)
      if (s.error) throw s.error
      fin()
    } catch (err) { setMsg('Échec : ' + (err as Error).message); setBusy(false) }
  }
  return <form onSubmit={sauver} className="grid gap-4">
    <label>Numéro de fiche<input name="titre" required pattern="USCV-[0-9]+" placeholder="USCV-34" defaultValue={fiche?.titre} className={champ} /></label>
    <label>Capture OpenRunner<input name="capture" type="file" accept="image/*" className="block" /></label>
    {Array.from({ length: n }, (_, i) => { const rang = i + 1; const c = fiche?.circuits.find(x => x.rang === rang)
      return <fieldset key={rang} className={carte}><legend className="font-semibold">Circuit {rang}</legend>
        <label>Km<input name={'km' + rang} type="number" step="0.1" required defaultValue={c?.km} className={champ} /></label>
        <label>Dénivelé (m)<input name={'dp' + rang} type="number" required defaultValue={c?.denivele} className={champ} /></label>
        <label>Lien OpenRunner<input name={'url' + rang} type="url" pattern="https://.*" required defaultValue={c?.openrunner_url} className={champ} /></label>
        <label>Roadbook<textarea name={'rb' + rang} rows={4} required defaultValue={c?.roadbook} className={champ} /></label>
        <label>GPX (facultatif){c?.gpx_path && ' : déjà enregistré'}<input name={'gpx' + rang} type="file" accept=".gpx" className="block" onChange={e => remplir(e.target, rang)} /></label>
      </fieldset> })}
    <div className="flex gap-4">{n < 3 && <button type="button" onClick={() => setN(n + 1)}>+ circuit</button>}
      {n > 1 && <button type="button" onClick={() => setN(n - 1)}>Retirer le dernier</button>}</div>
    <p role="alert">{msg}</p>
    <Button disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Button><button type="button" onClick={fin}>Annuler</button>
  </form>
}
