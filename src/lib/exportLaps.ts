// Download The bigger picture as an Excel file, laid out like the app: every
// lap as a row and every day as a column headed with its date ("Jan 1"),
// from the first lap's start to the last day you entered anything, plus a
// second sheet listing the laps themselves.
//
// On a computer it downloads straight away. In the phone app it saves the
// file and opens the share menu, so you can keep it in Files or Drive or
// send it anywhere.
import { Capacitor } from '@capacitor/core'
import { isOn, isDone, lapScore, endOf, targetOn, type Lap } from './laps'
import { addDays, parse, today, short } from './days'

const ICE = '#B8D0DE', STEEL = '#DDE6ED', HEAD = '#101820'

export async function exportLaps(laps: Lap[]): Promise<'downloaded' | 'shared' | 'needs-update'> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  const day = today()
  const first = laps.reduce((m, l) => (l.start < m ? l.start : m), day)
  const entered = laps.flatMap((l) => Object.keys(l.log))
  const last = entered.length ? entered.reduce((m, d) => (d > m ? d : m)) : first

  const head = (value: string) => ({ value, fontWeight: 'bold' as const, textColor: '#FFFFFF', backgroundColor: HEAD, wrap: true, alignVertical: 'center' as const })
  const changed = (l: Lap) => !!l.targets && Object.keys(l.targets).length > 1
  const lapName = (l: Lap) => (l.kind === 'target'
    ? `${l.title} (${changed(l) ? 'now ' : ''}${targetOn(l, day).toLocaleString('en-US')}${l.unit ? ` ${l.unit}` : ''})`
    : l.title)

  // Sheet 1: laps down, days across
  const days: string[] = []
  for (let d = first; d <= last; d = addDays(d, 1)) days.push(d)
  const dateRow: unknown[] = [head('Lap'), ...days.map((d) => ({ ...head(parse(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })), align: 'center' as const }))]
  const grid: unknown[][] = [dateRow]
  for (const l of laps) {
    const row: unknown[] = [{ value: lapName(l), fontWeight: 'bold', wrap: true }]
    for (const d of days) {
      if (!isOn(l, d)) { row.push(null); continue }
      const v = l.log[d]
      const pending = v === undefined && d >= day
      if (pending) row.push(null)
      else if (v === undefined || lapScore(l, d) === 0) row.push({ value: 'Missed', textColor: '#8A6A66', align: 'center' })
      else if (l.kind === 'check') row.push({ value: 'Done', backgroundColor: ICE, align: 'center' })
      else row.push({ value: v, type: Number, backgroundColor: isDone(l, d) ? ICE : STEEL, align: 'center' })
    }
    grid.push(row)
  }

  // Sheet 2: the laps themselves
  const daysRun = (l: Lap) => {
    let run = 0, done = 0
    for (let d = l.start; d <= (last < endOf(l) ? last : endOf(l)); d = addDays(d, 1)) { run++; if (isDone(l, d)) done++ }
    return { run, done }
  }
  // "5 from Jan 1, 10 from Jan 6" when the target changed along the way
  const targetText = (l: Lap) => {
    const u = l.unit ? ` ${l.unit}` : ''
    const h = l.targets && Object.keys(l.targets).length > 1 ? Object.entries(l.targets).sort(([a], [b]) => (a < b ? -1 : 1)) : null
    if (!h) return `${targetOn(l, day).toLocaleString('en-US')}${u}`
    return h.map(([d, t]) => `${t.toLocaleString('en-US')}${u} from ${short(d)}`).join(', ')
  }
  const list = [[head('Lap'), head('Each day'), head('Target'), head('Starts'), head('Ends'), head('Days running'), head('Days done')]]
  for (const l of laps) {
    const { run, done } = daysRun(l)
    list.push([
      l.title,
      l.kind === 'target' ? 'Has a target' : 'Done or not',
      l.kind === 'target' ? targetText(l) : '',
      { value: parse(l.start), type: Date, format: 'd mmm yyyy' },
      l.end ? { value: parse(l.end), type: Date, format: 'd mmm yyyy' } : `Keeps running (to ${short(endOf(l))})`,
      { value: run, type: Number },
      { value: done, type: Number },
    ] as never)
  }

  const file = writeXlsxFile([
    { data: grid as never, sheet: 'The bigger picture', stickyRowsCount: 1, stickyColumnsCount: 1,
      columns: [{ width: Math.min(34, Math.max(16, ...laps.map((l) => Math.ceil(lapName(l).length / 2) + 4))) }, ...days.map(() => ({ width: 7 }))] },
    { data: list as never, sheet: 'Laps', stickyRowsCount: 1,
      columns: [{ width: 30 }, { width: 14 }, { width: 30 }, { width: 13 }, { width: 24 }, { width: 13 }, { width: 11 }] },
  ])
  const name = `studiOne laps ${day}.xlsx`

  if (!Capacitor.isNativePlatform()) {
    await file.toFile(name)
    return 'downloaded'
  }
  // The phone app needs the file and share helpers, which come with a new install file
  if (!Capacitor.isPluginAvailable('Filesystem') || !Capacitor.isPluginAvailable('Share')) return 'needs-update'
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const bytes = new Uint8Array(await file.toArrayBuffer())
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  const saved = await Filesystem.writeFile({ path: name, data: btoa(bin), directory: Directory.Cache })
  await Share.share({ title: name, url: saved.uri, dialogTitle: 'Save or send your laps' })
  return 'shared'
}
