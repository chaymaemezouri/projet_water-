/** Date d'arrêt du jeu de démonstration. Les séries sont reproductibles autour de cette date. */
export const DEMO_AS_OF = '2026-12-13'
export const HISTORY_DAYS = 60
export const DATA_REVISION = '2026-12-13-1'

export function historyDates(asOf = DEMO_AS_OF, days = HISTORY_DAYS): string[] {
  const end = new Date(`${asOf}T00:00:00Z`)
  const dates: string[] = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(end)
    d.setUTCDate(end.getUTCDate() - i)
    dates.push(d.toISOString().slice(0, 10))
  }
  return dates
}

export function periodStart(asOf: string, days: number): string {
  const end = new Date(`${asOf}T00:00:00Z`)
  end.setUTCDate(end.getUTCDate() - (days - 1))
  return end.toISOString().slice(0, 10)
}

export function datePart(iso: string): string {
  return iso.slice(0, 10)
}

export function inPeriod(iso: string, asOf: string, days: number): boolean {
  const day = datePart(iso)
  return day >= periodStart(asOf, days) && day <= asOf
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
