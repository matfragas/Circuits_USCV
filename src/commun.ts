export type Circuit = { rang: number; km: number; denivele: number; roadbook: string; openrunner_url: string; gpx_path: string | null }
export type Fiche = { id: string; titre: string; capture_path: string | null; circuits: Circuit[] }
export const tri = (f: Fiche) => [...f.circuits].sort((a, b) => a.km - b.km)
export const max = (f: Fiche, k: 'km' | 'denivele') => Math.max(0, ...f.circuits.map(c => Number(c[k])))
export const simple = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const champ = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 focus-visible:ring-2 focus-visible:ring-blue-600'
export const carte = 'grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm'
