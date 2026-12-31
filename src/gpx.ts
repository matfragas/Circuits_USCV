export function lireGpx(xml: string) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const nom = (doc.querySelector('trk > name') ?? doc.querySelector('rte > name') ?? doc.querySelector('metadata > name'))?.textContent ?? ''
  let pts = [...doc.getElementsByTagName('trkpt')]
  if (!pts.length) pts = [...doc.getElementsByTagName('rtept')]
  const trace = pts.map(p => [Number(p.getAttribute('lat')), Number(p.getAttribute('lon'))] as [number, number])
  const r = Math.PI / 180
  let km = 0, dp = 0, ref: number | undefined
  trace.forEach(([la, lo], i) => {
    if (i) {
      const [a, b] = trace[i - 1]
      const h = Math.sin((la - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(la * r) * Math.sin((lo - b) * r / 2) ** 2
      km += 12742 * Math.asin(Math.sqrt(h))
    }
    const ele = pts[i].getElementsByTagName('ele')[0]?.textContent
    if (!ele) return
    const z = Number(ele)
    // seuil de 3 m pour ignorer le bruit d'altitude
    if (ref === undefined) ref = z
    else if (Math.abs(z - ref) >= 3) { if (z > ref) dp += z - ref; ref = z }
  })
  return { nom, trace, km: Math.round(km), dp: Math.round(dp) }
}
