import { describe, expect, it } from 'vitest'
import { generateDemoData } from './generate.ts'
import { assessFill } from '../utils/waterMath.ts'
import { evaluatePoint } from '../utils/compliance.ts'
import { periodStart } from '../utils/dates.ts'

describe('jeu de démonstration', () => {
  const db = generateDemoData()

  it('respecte les effectifs et les liens partagés', () => {
    expect(db.regions).toHaveLength(5)
    expect(db.infrastructures.filter((item) => item.kind === 'dam')).toHaveLength(8)
    expect(db.infrastructures.filter((item) => item.kind !== 'dam')).toHaveLength(12)
    expect(db.resources).toHaveLength(20)
    expect(db.stations).toHaveLength(30)
    expect(db.sensors).toHaveLength(60)
    expect(db.measurements.length).toBeGreaterThan(1000)
    expect(db.standards.every((standard) => standard.fictitious)).toBe(true)
    for (const infra of db.infrastructures) {
      expect(db.resources.some((resource) => resource.id === infra.resourceId)).toBe(true)
      expect(db.resources.find((resource) => resource.id === infra.resourceId)?.infrastructureIds).toContain(infra.id)
    }
    for (const measurement of db.measurements) {
      expect(db.parameters.some((parameter) => parameter.id === measurement.parameterId)).toBe(true)
      expect(db.stations.some((station) => station.id === measurement.stationId)).toBe(true)
      expect(db.resources.some((resource) => resource.id === measurement.resourceId)).toBe(true)
    }
  })

  it('est reproductible', () => {
    const other = generateDemoData()
    expect(other.infrastructures.map((item) => item.volumeStoredM3)).toEqual(db.infrastructures.map((item) => item.volumeStoredM3))
    expect(other.measurements).toHaveLength(db.measurements.length)
    expect(other.measurements[0]).toEqual(db.measurements[0])
    expect(other.anomalies.map((item) => item.id).sort()).toEqual(db.anomalies.map((item) => item.id).sort())
  })

  it('ferme les bilans et sépare les parts de débit', () => {
    const gaps = db.storageDays.filter((day) => day.balance.gapM3 !== 0)
    expect(gaps.length).toBeGreaterThan(0)
    expect(gaps.every((day) => day.infrastructureId === 'dam-tamesna')).toBe(true)
    for (const day of db.storageDays) {
      const inflows = day.inflows.natural + day.inflows.precipitation + day.inflows.transferIn + day.inflows.other
      const outflows = day.outflows.withdrawal + day.outflows.release + day.outflows.transferOut + day.outflows.technical
      const losses = day.losses.evaporation + day.losses.infiltration + day.losses.leak + day.losses.unexplained
      const usage = day.usageOfWithdrawal.aep + day.usageOfWithdrawal.irrigation + day.usageOfWithdrawal.industry + day.usageOfWithdrawal.ecological + day.usageOfWithdrawal.reuse
      expect(inflows).toBe(day.balance.totalIn)
      expect(outflows).toBe(day.balance.totalOut)
      expect(losses).toBe(day.balance.totalLoss)
      expect(usage).toBe(day.outflows.withdrawal)
      const estimated = day.balance.volumeInitialM3 + day.balance.totalIn - day.balance.totalOut - day.balance.totalLoss
      expect(day.balance.volumeFinalEstimatedM3).toBe(estimated)
      expect(day.balance.gapM3).toBe(day.balance.volumeFinalObservedM3 - estimated)
      const infra = db.infrastructures.find((item) => item.id === day.infrastructureId)
      expect(day.volumeM3).toBeGreaterThanOrEqual(0)
      expect(day.volumeM3).toBeLessThanOrEqual(infra?.capacityMaxM3 ?? 0)
    }
  })

  it('aligne le volume courant sur le dernier jour et calcule le taux de remplissage', () => {
    for (const infra of db.infrastructures) {
      const last = db.storageDays.filter((day) => day.infrastructureId === infra.id).at(-1)
      expect(infra.volumeStoredM3).toBe(last?.volumeM3)
      const fill = assessFill(infra.volumeStoredM3, infra.capacityMaxM3)
      expect(fill.valid).toBe(true)
      const mid = infra.curve[3]
      expect(mid).toBeTruthy()
      if (mid && infra.curve[6]) {
        const linear = infra.capacityMaxM3 * (mid.levelM / infra.curve[6].levelM)
        expect(Math.abs(mid.volumeM3 - linear) / infra.capacityMaxM3).toBeGreaterThan(0.05)
      }
    }
    const rif = db.infrastructures.find((item) => item.id === 'dam-rif')
    expect((rif?.volumeStoredM3 ?? 1) / (rif?.capacityMaxM3 ?? 1)).toBeLessThan(0.3)
    const sidi = db.infrastructures.find((item) => item.id === 'res-sidi')
    const contamination = db.contaminations.find((item) => item.id === 'cont-sidi')
    expect(contamination?.affectedVolumeM3).toBeLessThanOrEqual(sidi?.volumeStoredM3 ?? 0)
    expect(contamination?.affectedVolumeM3).toBeGreaterThan(0)
  })

  it('évalue la conformité sans conclure à la potabilité', () => {
    const start = periodStart(db.asOf, 30)
    const check = (resourceId: string, pointId: string, standardId: string) => {
      const resource = db.resources.find((item) => item.id === resourceId)
      const standard = db.standards.find((item) => item.id === standardId)
      return evaluatePoint({
        standard,
        thresholds: db.thresholds,
        parameters: db.parameters,
        measurements: db.measurements,
        resourceType: resource?.type ?? 'reservoir',
        pointId,
        periodStart: start,
        periodEnd: db.asOf,
      })
    }
    expect(check('wr-meknes', 'sp-st-wr-meknes', 'std-aep').verdict).toBe('compliant')
    expect(check('wr-safwa', 'sp-st-wr-safwa', 'std-aep').verdict).toBe('non_compliant')
    expect(check('wr-sidi', 'sp-st-wr-sidi', 'std-aep').verdict).toBe('non_compliant')
    expect(check('wr-reuse', 'sp-st-wr-reuse', 'std-aep').blockedReason).toBeTruthy()
    expect(check('wr-tensift', 'sp-st-wr-tensift', 'std-aep').verdict).toBe('non_compliant')
    expect(check('wr-tensift', 'sp-st-wr-tensift', 'std-irr').verdict).not.toBe('non_compliant')
    expect(check('wr-khenifra', 'sp-st-wr-khenifra', 'std-aep').verdict).toBe('compliant')
  })

  it('retrouve une infrastructure de stockage dans les mesures de qualité', () => {
    const dam = db.infrastructures.find((item) => item.id === 'dam-khenifra')
    const measures = db.measurements.filter((item) => item.resourceId === dam?.resourceId)
    expect(measures.length).toBeGreaterThan(50)
  })
})
