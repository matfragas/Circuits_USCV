import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { db } from './supabase'
import { lireGpx } from './gpx'
import type { Fiche } from './commun'
const couleurs = ['#dc2626', '#1d4ed8', '#15803d']

export default function Medias({ fiche }: { fiche: Fiche }) {
  const div = useRef<HTMLDivElement>(null)
  const [image, setImage] = useState(''); const [msg, setMsg] = useState('')
  const traces = fiche.circuits.filter(c => c.gpx_path)
  useEffect(() => {
    if (fiche.capture_path) db.storage.from('fichiers').createSignedUrl(fiche.capture_path, 3600)
      .then(({ data }) => setImage(data?.signedUrl ?? ''))
    if (!div.current || !traces.length) return
    let fini = false
    const carte = L.map(div.current)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(carte)
    const limites = L.latLngBounds([])
    Promise.all(traces.map(async c => {
      const { data } = await db.storage.from('fichiers').download(c.gpx_path!)
      if (!data) throw new Error()
      const { trace } = lireGpx(await data.text())
      if (fini || !trace.length) return
      const ligne = L.polyline(trace, { color: couleurs[c.rang - 1] }).bindTooltip(`${c.km} km`).addTo(carte)
      limites.extend(ligne.getBounds()); carte.fitBounds(limites)
    })).catch(() => setMsg('Une trace n’a pas pu être chargée.'))
    return () => { fini = true; carte.remove() }
  }, [fiche])
  return <div className="grid gap-3">
    {traces.length > 0 && <div ref={div} aria-label="Carte des circuits" className="isolate h-72 rounded-md border border-slate-200" />}
    {image && <img src={image} alt={`Capture OpenRunner ${fiche.titre}`} className="w-full rounded-md" />}
    {!traces.length && !image && <p className="text-sm">Ni carte ni capture pour cette fiche.</p>}
    <p role="status" className="text-sm">{msg}</p>
  </div>
}
