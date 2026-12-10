import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import App from '@/App.vue'
import * as dataStatusApi from '@/api/dataStatus'

vi.mock('@/api/dataStatus', () => ({
  fetchDataStatus: vi.fn<typeof dataStatusApi.fetchDataStatus>(),
}))

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders header and loads initial data status', async () => {
    vi.mocked(dataStatusApi.fetchDataStatus).mockResolvedValue({
      lastClosedDate: '2026-11-02',
      analysisStartDate: '2023-01-01',
      earliestDate: '2022-06-15',
      symbols: [],
    })

    const wrapper = mount(App, {
      global: {
        stubs: {
          PriceChart: true,
          VolatilityChart: true,
          DrawdownChart: true,
          ReturnHistogram: true,
          RollingCorrelation: true,
        },
      },
    })

    expect(wrapper.find('h1').text()).toBe('Analiza rynku BNB/USDT')
    expect(wrapper.text()).toContain(
      'Statystyczna analiza dziennych notowań z giełdy Binance na tle bitcoina',
    )

    await flushPromises()
    expect(dataStatusApi.fetchDataStatus).toHaveBeenCalledTimes(1)
  })

  it('displays error state when fetching data status fails', async () => {
    vi.mocked(dataStatusApi.fetchDataStatus).mockRejectedValue(new Error('Network error'))

    const wrapper = mount(App)
    await flushPromises()

    expect(wrapper.text()).toContain('Network error')
  })
})
