import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600'
export const Button = (p: ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button {...p} className={`min-h-11 rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50 ${focus}`} />
export const Field = ({ label, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string }) =>
  <label className="grid gap-1 text-sm font-medium">{label}
    <input required {...p} className={`min-h-11 rounded-md border border-slate-300 bg-white px-3 font-normal ${focus}`} /></label>
export const Card = ({ children }: { children: ReactNode }) =>
  <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">{children}</section>
