export interface Position {
  coin: string
  side: 'long' | 'short'
  size: number
  entry_px: number
  unrealized_pnl: number
  leverage: number
  liquidation_px: number | null
  position_value: number
}

export interface Fill {
  time: number
  coin: string
  side: string
  size: number
  price: number
  notional: number
  pnl: number
  fee: number
}

export interface FillsPagination {
  data: Fill[]
  total: number
  per_page: number
  current_page: number
  last_page: number
}

export interface TraderData {
  address: string
  portfolio: {
    account_value: number
    total_ntl_pos: number
    total_margin_used: number
    available_margin: number
    withdrawable: number
  }
  positions: Position[]
  fills: FillsPagination
}

type ErrorType = 'validation' | 'api' | 'network'

export function useTraderData() {
  const config = useRuntimeConfig()

  const data = ref<TraderData | null>(null)
  const loading = ref(false)
  const fillsLoading = ref(false)
  const error = ref<{ message: string; type: ErrorType } | null>(null)
  const currentPage = ref(1)

  async function load(url: string) {
    try {
      data.value = await $fetch<TraderData>(url)
    } catch (e: any) {
      const status = e?.response?.status
      const msg = e?.data?.error
      if (status === 422) {
        error.value = { message: msg ?? 'Adresse invalide', type: 'validation' }
      } else if (status === 503) {
        error.value = { message: msg ?? 'API Hyperliquid indisponible, réessaie dans quelques secondes', type: 'api' }
      } else {
        error.value = { message: 'Impossible de joindre le serveur — vérifie que l\'API Laravel tourne', type: 'network' }
      }
      data.value = null
    }
  }

  async function fetchByAddress(address: string, page = 1) {
    const url = `${config.public.apiBase}/trader/${address}?page=${page}&per_page=20`
    await load(url)
  }

  async function fetchWallet(page = 1) {
    const url = `${config.public.apiBase}/bot/wallet?page=${page}&per_page=20`
    await load(url)
  }

  async function goToPage(page: number, fetcher: (p: number) => Promise<void>) {
    fillsLoading.value = true
    currentPage.value = page
    await fetcher(page)
    fillsLoading.value = false
  }

  return { data, loading, fillsLoading, error, currentPage, fetchByAddress, fetchWallet, goToPage }
}
