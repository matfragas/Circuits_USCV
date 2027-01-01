import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { lireGpx } from './gpx'
const couleurs = ['#dc2626', '#1d4ed8', '#15803d']
type Data = { date: string; heure: string; titre: string; circuits: { rang: number; km: number; denivele: number; url: string; gpx: string | null }[] }

export default function Detail({ id }: { id: string }) {
  const [d, setD] = useState<Data>(); const [err, setErr] = useState(false)
  const div = useRef<HTMLDivElement>(null)
  useEffect(() => {
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agenda?detail=${encodeURIComponent(id)}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() }).then(setD).catch(() => setErr(true))
  }, [id])
  useEffect(() => {
    if (!d || !div.current) return
    const carte = L.map(div.current)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(carte)
    const limites = L.latLngBounds([])
    for (const c of d.circuits) {
      const trace = c.gpx ? lireGpx(c.gpx).trace : []
      if (trace.length) limites.extend(L.polyline(trace, { color: couleurs[c.rang - 1] }).bindTooltip(`${c.km} km`).addTo(carte).getBounds())
    }
    if (limites.isValid()) carte.fitBounds(limites); else carte.setView([48.1, -0.8], 11)
    return () => { carte.remove() }
  }, [d])
  if (err) return <p role="alert" className="p-6">Sortie introuvable ou non publiée.</p>
  if (!d) return <div aria-label="Chargement" className="m-4 h-64 animate-pulse rounded-lg bg-slate-200" />
  return <main className="grid gap-4 py-4">
    <header className="grid gap-2 px-4">
      <h1 className="text-xl font-semibold text-blue-700">{d.titre}</h1>
      <p>{new Date(d.date + 'T12:00').toLocaleDateString('fr-FR', { dateStyle: 'full' })}, départ {d.heure.slice(0, 5)}</p>
      <ul>{d.circuits.map(c => <li key={c.rang} className="py-1">
        <b style={{ color: couleurs[c.rang - 1] }}>{c.km} km</b> · {c.denivele} m D+ · <a className="underline" href={c.url} target="_blank" rel="noreferrer">OpenRunner</a>
        {!c.gpx && ' (trace non disponible)'}</li>)}</ul>
    </header>
    <div ref={div} aria-label="Carte des circuits" className="isolate h-[70vh] w-full" />
  </main>
}
