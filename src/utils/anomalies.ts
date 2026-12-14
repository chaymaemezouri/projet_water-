import type { Anomaly, DemoDatabase, Measurement } from '../types/domain.ts'

function byTime(a: Measurement, b: Measurement): number {
  return a.timestamp.localeCompare(b.timestamp)
}

export function detectAnomalies(db: DemoDatabase): Anomaly[] {
  const found: Anomaly[] = []
  const grouped = new Map<string, Measurement[]>()
  for (const measurement of db.measurements) {
    const key = `${measurement.stationId}|${measurement.parameterId}`
    const list = grouped.get(key)
    if (list) list.push(measurement)
    else grouped.set(key, [measurement])
  }

  for (const [key, series] of grouped) {
    series.sort(byTime)
    const [stationId, parameterId] = key.split('|')
    if (!stationId || !parameterId) continue
    const parameter = db.parameters.find((item) => item.id === parameterId)
    const station = db.stations.find((item) => item.id === stationId)
    if (!parameter || !station) continue
    const threshold = db.thresholds.find(
      (item) => item.parameterId === parameterId && item.standardId === 'std-aep',
    )

    const latest = [...series].reverse().find((item) => item.validationStatus === 'validated')
    if (latest && threshold) {
      const overMax = threshold.max != null && latest.value > threshold.max
      const underMin = threshold.min != null && latest.value < threshold.min
      if (overMax || underMin) {
        found.push(
          makeAnomaly({
            rule: 'threshold',
            parameterId,
            stationId,
            resourceId: station.resourceId,
            infrastructureId: station.infrastructureId,
            measurementId: latest.id,
            detectedAt: latest.timestamp,
            severity: overMax && threshold.max != null && latest.value > threshold.max * 2 ? 'warning' : 'watch',
            summary: `${parameter.name} à ${latest.value} ${parameter.unit} hors du seuil fictif WATER-DEMO-AEP au point ${station.name}.`,
          }),
        )
      }
    }

    for (const measurement of series) {
      if (measurement.value < parameter.plausibleMin || measurement.value > parameter.plausibleMax) {
        found.push(
          makeAnomaly({
            rule: 'plausible',
            parameterId,
            stationId,
            resourceId: station.resourceId,
            infrastructureId: station.infrastructureId,
            measurementId: measurement.id,
            detectedAt: measurement.timestamp,
            severity: 'warning',
            summary: `${parameter.name} = ${measurement.value} ${parameter.unit} hors de la plage vraisemblable ${parameter.plausibleMin}–${parameter.plausibleMax}.`,
          }),
        )
      }
    }

    for (let index = 1; index < series.length; index += 1) {
      const current = series[index]
      const previous = series[index - 1]
      if (!current || !previous) continue
      if (current.timestamp.slice(0, 10) === previous.timestamp.slice(0, 10)) continue
      const absolute = Math.abs(current.value - previous.value)
      const relative = previous.value !== 0 ? absolute / Math.abs(previous.value) : 0
      const minimum = parameterId === 'par-ph' ? 1 : parameterId === 'par-temp' ? 4 : Math.max(0.2, Math.abs(previous.value) * 0.5)
      if (relative >= 0.5 && absolute >= minimum) {
        found.push(
          makeAnomaly({
            rule: 'jump',
            parameterId,
            stationId,
            resourceId: station.resourceId,
            infrastructureId: station.infrastructureId,
            measurementId: current.id,
            detectedAt: current.timestamp,
            severity: 'watch',
            summary: `${parameter.name} passe de ${previous.value} à ${current.value} ${parameter.unit} en un pas de temps.`,
          }),
        )
      }
    }

    const present = new Set(series.map((item) => item.timestamp.slice(0, 10)))
    const dates = [...present].sort()
    if (dates.length >= 2) {
      const start = new Date(`${dates[0]}T00:00:00Z`)
      const end = new Date(`${dates[dates.length - 1]}T00:00:00Z`)
      let run = 0
      let runStart = ''
      for (let time = start.getTime(); time <= end.getTime(); time += 86_400_000) {
        const day = new Date(time).toISOString().slice(0, 10)
        if (!present.has(day)) {
          if (run === 0) runStart = day
          run += 1
        } else if (run >= 4) {
          found.push(
            makeAnomaly({
              rule: 'gap',
              parameterId,
              stationId,
              resourceId: station.resourceId,
              infrastructureId: station.infrastructureId,
              measurementId: null,
              detectedAt: `${runStart}T09:00:00+01:00`,
              severity: 'info',
              summary: `${parameter.name} : ${run} jours sans mesure à partir du ${runStart} (${station.name}).`,
            }),
          )
          run = 0
        } else {
          run = 0
        }
      }
      if (run >= 4) {
        found.push(
          makeAnomaly({
            rule: 'gap',
            parameterId,
            stationId,
            resourceId: station.resourceId,
            infrastructureId: station.infrastructureId,
            measurementId: null,
            detectedAt: `${runStart}T09:00:00+01:00`,
            severity: 'info',
            summary: `${parameter.name} : ${run} jours sans mesure à partir du ${runStart} (${station.name}).`,
          }),
        )
      }
    }
  }

  const days = new Map<string, Measurement[]>()
  for (const measurement of db.measurements) {
    const key = `${measurement.stationId}|${measurement.timestamp.slice(0, 10)}`
    const list = days.get(key)
    if (list) list.push(measurement)
    else days.set(key, [measurement])
  }
  for (const [key, rows] of days) {
    const salinity = rows.find((item) => item.parameterId === 'par-sal')
    const conductivity = rows.find((item) => item.parameterId === 'par-cond')
    if (salinity && conductivity && salinity.value > 1.5 && conductivity.value < 200) {
      const station = db.stations.find((item) => item.id === salinity.stationId)
      if (!station) continue
      found.push(
        makeAnomaly({
          rule: 'inconsistency',
          parameterId: 'par-sal',
          stationId: salinity.stationId,
          resourceId: station.resourceId,
          infrastructureId: station.infrastructureId,
          measurementId: salinity.id,
          detectedAt: salinity.timestamp,
          severity: 'warning',
          summary: `Salinité ${salinity.value} g/L incompatible avec une conductivité de ${conductivity.value} µS/cm (${station.name}, ${key.split('|')[1]}).`,
        }),
      )
    }
  }

  const kept: Anomaly[] = []
  const seen = new Set<string>()
  for (const anomaly of found) {
    if (seen.has(anomaly.fingerprint)) continue
    seen.add(anomaly.fingerprint)
    const previous = db.anomalies.find((item) => item.fingerprint === anomaly.fingerprint)
    if (previous && previous.status !== 'open') {
      kept.push(previous)
    } else {
      kept.push(anomaly)
    }
  }
  return kept
}

function makeAnomaly(input: Omit<Anomaly, 'id' | 'fingerprint' | 'status' | 'simulated'>): Anomaly {
  const fingerprint = [input.rule, input.stationId ?? 'na', input.parameterId ?? 'na', input.detectedAt.slice(0, 10)].join('|')
  return {
    ...input,
    id: `ano-${fingerprint.replaceAll('|', '-')}`,
    fingerprint,
    status: 'open',
    simulated: true,
  }
}
