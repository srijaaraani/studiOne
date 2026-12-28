// Dates for Laps, kept as plain "2027-01-04" text in your own time zone,
// so a day is always the day on your phone's calendar.

// If a lap has no end date, it runs until the end of the plan year.
export const YEAR_END = '2027-12-30'

const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => ymd(new Date())
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d) }
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000)

// "Jan 4", or "Jan 4, 2028" when it isn't this year
export function short(s: string) {
  const d = parse(s)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' })
}
export const long = (s: string) => parse(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
