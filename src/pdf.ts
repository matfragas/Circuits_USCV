import { db } from './supabase'
import { tri, type Fiche } from './commun'
const couleurs: [number, number, number][] = [[220, 38, 38], [29, 78, 216], [21, 128, 61]]
// les polices standard du PDF ne connaissent pas toutes les apostrophes
const net = (s: string) => s.replace(/[‘’]/g, "'")

export async function creerPdf(date: string, heure: string, fiche: Fiche) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const jour = new Date(date + 'T12:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
  const [h, m] = heure.split(':')
  doc.setLineWidth(0.6).rect(6, 6, 285, 16)
  doc.setFont('helvetica', 'bold').setFontSize(18)
  doc.text(`US Changé Vélo - Circuit du ${jour} (${fiche.titre})`, 148.5, 16.5, { align: 'center' })

  doc.rect(6, 26, 285, 110)
  if (fiche.capture_path) {
    const { data, error } = await db.storage.from('fichiers').download(fiche.capture_path)
    if (error) throw error
    const url = await new Promise<string>((ok, ko) => {
      const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = ko; r.readAsDataURL(data)
    })
    const p = doc.getImageProperties(url)
    const k = Math.min(281 / p.width, 106 / p.height)
    doc.addImage(url, p.fileType, 148.5 - p.width * k / 2, 81 - p.height * k / 2, p.width * k, p.height * k)
  }

  // circuits du plus long au plus court, comme sur les fiches d'origine
  const circuits = tri(fiche).reverse()
  const l = (285 - 3 * (circuits.length - 1)) / circuits.length
  circuits.forEach((c, i) => {
    const x = 6 + i * (l + 3)
    doc.setDrawColor(0).rect(x, 140, l, 64)
    doc.setTextColor(...couleurs[c.rang - 1]).setFont('helvetica', 'bold').setFontSize(11)
    doc.text(`CIRCUIT : ${c.km} km (départ ${Number(h)}H${m})`, x + 3, 146)
    doc.text(`(dénivelé ${c.denivele} m)`, x + 3, 151)
    doc.setTextColor(0, 0, 238).setFontSize(9).textWithLink(c.openrunner_url, x + 3, 156, { url: c.openrunner_url })
    doc.setTextColor(0).setFont('helvetica', 'normal')
    let taille = 10, lignes: string[]
    do { doc.setFontSize(taille); lignes = doc.splitTextToSize(net(c.roadbook), l - 6); taille -= 0.5 }
    while (lignes.length * (taille + 0.5) * 0.41 > 40 && taille > 5)
    doc.text(lignes, x + 3, 162)
  })
  doc.save(`US Changé Vélo - Circuit du ${date}.pdf`)
}
