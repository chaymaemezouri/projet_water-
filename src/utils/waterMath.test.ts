import { describe, expect, it } from 'vitest'
import {
  assessFill,
  autonomyDays,
  closeBalance,
  fillRate,
  levelAtVolume,
  makeCapacityCurve,
  overallVerdict,
  simulateStorage,
  splitExact,
  usableVolume,
  volumeAtLevel,
} from './waterMath.ts'

describe('taux de remplissage', () => {
  it('applique volume stocké / capacité × 100', () => {
    expect(fillRate(25, 100)).toBe(25)
    expect(assessFill(76, 100).valid).toBe(true)
  })

  it('refuse une capacité nulle ou un volume négatif', () => {
    expect(assessFill(10, 0).valid).toBe(false)
    expect(assessFill(-1, 100).rate).toBeNull()
    expect(assessFill(120, 100).valid).toBe(false)
  })
})

describe('bilan de stockage', () => {
  it('respecte volume final = initial + entrées − sorties − pertes', () => {
    const result = closeBalance({
      volumeInitialM3: 1000,
      totalInM3: 200,
      totalOutM3: 150,
      totalLossM3: 20,
      volumeFinalObservedM3: 1030,
    })
    expect(result.estimatedM3).toBe(1030)
    expect(result.gapM3).toBe(0)
  })

  it('isole un écart lorsque le volume observé diffère', () => {
    const result = closeBalance({
      volumeInitialM3: 1000,
      totalInM3: 100,
      totalOutM3: 50,
      totalLossM3: 10,
      volumeFinalObservedM3: 1000,
    })
    expect(result.estimatedM3).toBe(1040)
    expect(result.gapM3).toBe(-40)
  })
})

describe('volume utilisable', () => {
  it('ne soustrait pas deux fois des volumes qui se chevauchent', () => {
    const result = usableVolume({
      storedM3: 100,
      deadStorageM3: 20,
      reservedM3: 30,
      contaminatedM3: 25,
      otherUnavailableM3: 0,
    })
    expect(result.mobilizableM3).toBe(80)
    expect(result.usableM3).toBe(50)
    expect(result.usableIfDisjointM3).toBe(25)
  })

  it('utilise le maximum des deux catégories lorsqu\'elles se recouvrent', () => {
    const result = usableVolume({
      storedM3: 100,
      deadStorageM3: 20,
      reservedM3: 10,
      contaminatedM3: 40,
      otherUnavailableM3: 0,
    })
    expect(result.usableM3).toBe(40)
    expect(result.usableIfDisjointM3).toBe(30)
  })
})

describe('autonomie', () => {
  it('ne fixe pas de durée lorsque la demande est nulle et le bilan positif', () => {
    const result = autonomyDays({
      mobilizableM3: 100,
      dailyDemandM3: 0,
      dailyInflowM3: 10,
      dailyLossM3: 3,
    })
    expect(result.unbounded).toBe(true)
    expect(result.days).toBeNull()
    expect(result.increasing).toBe(true)
  })

  it('compte les pertes lorsque la demande est nulle et le bilan négatif', () => {
    const result = autonomyDays({
      mobilizableM3: 100,
      dailyDemandM3: 0,
      dailyInflowM3: 2,
      dailyLossM3: 5,
    })
    expect(result.days).toBeCloseTo(100 / 3)
    expect(result.unbounded).toBe(false)
  })

  it('signale une réserve déjà épuisée', () => {
    const result = autonomyDays({
      mobilizableM3: 0,
      dailyDemandM3: 10,
      dailyInflowM3: 0,
      dailyLossM3: 0,
    })
    expect(result.exhausted).toBe(true)
    expect(result.days).toBe(0)
  })

  it('signale un bilan positif', () => {
    const result = autonomyDays({
      mobilizableM3: 90,
      dailyDemandM3: 5,
      dailyInflowM3: 8,
      dailyLossM3: 1,
    })
    expect(result.unbounded).toBe(true)
    expect(result.netDailyM3).toBe(2)
  })

  it('estime une durée lorsque le bilan est négatif', () => {
    const result = autonomyDays({
      mobilizableM3: 90,
      dailyDemandM3: 10,
      dailyInflowM3: 4,
      dailyLossM3: 1,
    })
    expect(result.days).toBeCloseTo(90 / 7)
  })
})

describe('courbe de capacité', () => {
  it('n\'assimile pas le niveau au volume par une droite unique', () => {
    const curve = makeCapacityCurve(1_000_000, 40)
    const midLevelVolume = volumeAtLevel(curve, 20)
    const linear = 1_000_000 * 0.5
    expect(Math.abs(midLevelVolume - linear) / 1_000_000).toBeGreaterThan(0.05)
    expect(levelAtVolume(curve, curve[curve.length - 1]!.volumeM3)).toBe(40)
    expect(volumeAtLevel(curve, 0)).toBe(0)
  })
})

describe('partitions et simulation', () => {
  it('répartit un total sans reste', () => {
    expect(splitExact(100, [1, 1, 1]).reduce((sum, part) => sum + part, 0)).toBe(100)
    expect(splitExact(0, [1, 2, 3])).toEqual([0, 0, 0])
    const floats = splitExact(1_000_003, [0.46, 0.28, 0.16, 0.1])
    expect(floats.reduce((sum, part) => sum + part, 0)).toBe(1_000_003)
  })

  it('borne le volume simulé et décrit un bilan positif', () => {
    const result = simulateStorage({
      capacityM3: 1000,
      initialM3: 400,
      dailyInflowM3: 30,
      dailyOutflowM3: 10,
      dailyLossM3: 5,
      days: 10,
      shortageFillPct: 25,
      surplusFillPct: 90,
    })
    expect(result.finalVolumeM3).toBeLessThanOrEqual(1000)
    expect(result.variationM3).toBeGreaterThan(0)
    expect(result.series).toHaveLength(11)
  })
})

describe('conformité agrégée', () => {
  it('ne déclare pas un ensemble conforme si une valeur dépasse un seuil', () => {
    expect(overallVerdict(['compliant', 'non_compliant'])).toBe('non_compliant')
  })

  it('reste incomplet lorsque des paramètres applicables manquent', () => {
    expect(overallVerdict(['compliant', 'insufficient_data'])).toBe('to_verify')
    expect(overallVerdict(['not_evaluated'])).toBe('not_evaluated')
  })
})
