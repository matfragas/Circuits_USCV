import { useEffect, useState } from 'react'
import { db } from './supabase'
import { Button } from './ui'
import { carte, champ } from './commun'
export default function MonAgenda({ id }: { id: string }) {
  const [lien, setLien] = useState(''); const [copie, setCopie] = useState(false)
  useEffect(() => {
    db.from('profils').select('cle_agenda').eq('id', id).single().then(({ data }) => {
      if (data) setLien(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agenda?cle=${data.cle_agenda}`)
    })
  }, [id])
  if (!lien) return null
  return <section className={carte}>
    <h2 className="font-semibold">Mon agenda</h2>
    <p className="text-sm">Lien personnel, à ne pas partager.</p>
    <input aria-label="Lien d’agenda" readOnly value={lien} className={champ} onFocus={e => e.target.select()} />
    <Button onClick={() => navigator.clipboard.writeText(lien).then(() => setCopie(true))}>{copie ? 'Copié' : 'Copier le lien'}</Button>
    <a className="text-blue-700 underline" href={lien.replace('https://', 'webcal://')}>Ajouter à Apple Calendrier</a>
    <p className="text-sm">Google (sur ordinateur) : Autres agendas, +, « À partir de l’URL ». Outlook : Ajouter un calendrier, « S’abonner à partir du web ».</p>
  </section>
}
