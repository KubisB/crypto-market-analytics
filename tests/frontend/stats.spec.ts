import { describe, it, expect } from 'vitest'
import { computeReturns, countGaps } from '@/stats/returns'
import { computeRollingVolatility } from '@/stats/volatility'
import { computeDescriptiveStats, stdDev } from '@/stats/descriptive'
import type { DailyCandle } from '@/api/candles'

function makeCandle(date: string, close: number): DailyCandle {
  return {
    date,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1000,
    quoteVolume: close * 1000,
    flaggedForReview: false,
  }
}

describe('returns calculations', () => {
  it('computes simple and log returns for consecutive days', () => {
    const candles = [
      makeCandle('2026-10-01', 100),
      makeCandle('2026-10-02', 110),
      makeCandle('2026-10-03', 99),
    ]

    const returns = computeReturns(candles)

    expect(returns).toHaveLength(2)
    expect(returns[0].date).toBe('2026-10-02')
    expect(returns[0].simple).toBeCloseTo(0.1, 6)
    expect(returns[0].log).toBeCloseTo(Math.log(1.1), 6)

    expect(returns[1].date).toBe('2026-10-03')
    expect(returns[1].simple).toBeCloseTo(-0.1, 6)
    expect(returns[1].log).toBeCloseTo(Math.log(0.9), 6)
  })

  it('skips non-consecutive days and counts gaps accurately', () => {
    const candles = [
      makeCandle('2026-10-01', 100),
      makeCandle('2026-10-02', 105),
      makeCandle('2026-10-05', 120), // 2-day gap
    ]

    expect(countGaps(candles)).toBe(1)

    const returns = computeReturns(candles)
    expect(returns).toHaveLength(1)
    expect(returns[0].date).toBe('2026-10-02')
  })

  it('ignores non-positive prices', () => {
    const candles = [makeCandle('2026-10-01', 0), makeCandle('2026-10-02', 100)]
    expect(computeReturns(candles)).toEqual([])
  })
})

describe('volatility and descriptive statistics', () => {
  it('calculates sample standard deviation correctly', () => {
    expect(stdDev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.1380899, 5)
    expect(stdDev([5])).toBe(0)
  })

  it('computes annualized rolling volatility for given window', () => {
    const returns = [
      { date: '2026-10-02', simple: 0.01, log: 0.01 },
      { date: '2026-10-03', simple: -0.01, log: -0.01 },
      { date: '2026-10-04', simple: 0.02, log: 0.02 },
    ]

    const vol = computeRollingVolatility(returns, 2)

    expect(vol).toHaveLength(2)
    expect(vol[0].date).toBe('2026-10-03')
    expect(vol[0].value).toBeCloseTo(stdDev([0.01, -0.01]) * Math.sqrt(365), 6)
    expect(vol[1].date).toBe('2026-10-04')
    expect(vol[1].value).toBeCloseTo(stdDev([-0.01, 0.02]) * Math.sqrt(365), 6)
  })

  it('returns empty placeholders when there are fewer than 2 returns', () => {
    const stats = computeDescriptiveStats([], 1, 1, 100, 100)

    expect(stats.meanReturn.value).toBeNull()
    expect(stats.meanReturn.empty).toBeDefined()
    expect(stats.cagr.value).toBeNull()
  })

  it('computes descriptive stats with warning when sample has fewer than 30 returns', () => {
    const returns = [
      { date: '2026-10-02', simple: 0.1, log: Math.log(1.1) },
      { date: '2026-10-03', simple: -0.05, log: Math.log(0.95) },
      { date: '2026-10-04', simple: 0.02, log: Math.log(1.02) },
    ]

    const stats = computeDescriptiveStats(returns, 4, 3, 100, 106.59)

    expect(stats.meanReturn.value).toBeCloseTo((0.1 - 0.05 + 0.02) / 3, 6)
    expect(stats.medianReturn.value).toBeCloseTo(0.02, 6)
    expect(stats.bestDay.value).toBeCloseTo(0.1, 6)
    expect(stats.bestDay.date).toBe('2026-10-02')
    expect(stats.worstDay.value).toBeCloseTo(-0.05, 6)
    expect(stats.worstDay.date).toBe('2026-10-03')
    expect(stats.percentUpDays.value).toBeCloseTo(2 / 3, 6)
    expect(stats.dailyStdDev.warning).toContain('co najmniej 30 zwrotów')
    expect(stats.totalReturn.value).toBeCloseTo(0.0659, 4)
  })
})
