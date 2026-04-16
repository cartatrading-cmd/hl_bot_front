import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

export interface BotPosition {
  side: 'long' | 'short'
  size: number
  entry_px?: number
  leverage?: number
}

// ─── Per-bot state (polls /api/bot-configs/{id}/state) ───────────────────────

export interface BotStateSnapshot {
  timestamp: number | null
  master_positions: Record<string, BotPosition>
  vault_positions: Record<string, BotPosition>
  owned_coins: string[]
  updated_at: string | null
}

export function useBotStateById(botConfigId: number) {
  const config = useRuntimeConfig()

  const state = ref<BotStateSnapshot>({
    timestamp: null,
    master_positions: {},
    vault_positions: {},
    owned_coins: [],
    updated_at: null,
  })

  const loading = ref(false)
  const error = ref<string | null>(null)
  let timer: ReturnType<typeof setInterval> | null = null

  const allCoins = computed(() =>
    [...new Set([
      ...Object.keys(state.value.master_positions),
      ...Object.keys(state.value.vault_positions),
    ])].sort()
  )

  async function fetchState() {
    try {
      const data = await $fetch<BotStateSnapshot>(
        `${config.public.apiBase}/bot-configs/${botConfigId}/state`,
      )
      state.value = data
      error.value = null
    } catch {
      // silent on polling errors
    } finally {
      loading.value = false
    }
  }

  function startPolling(intervalMs = 30_000) {
    stopPolling()
    timer = setInterval(fetchState, intervalMs)
  }

  function stopPolling() {
    if (timer !== null) { clearInterval(timer); timer = null }
  }

  return { state, loading, error, allCoins, fetchState, startPolling, stopPolling }
}

export interface Equity {
  account_value: number
  available_margin: number
  total_margin_used: number
  withdrawable: number
}

export interface BotSnapshot {
  timestamp: number | null
  master_positions: Record<string, BotPosition>
  vault_positions: Record<string, BotPosition>
  equity: Equity
}

export function useBotState() {
  const config = useRuntimeConfig()

  const snapshot = ref<BotSnapshot>({
    timestamp: null,
    master_positions: {},
    vault_positions: {},
    equity: { account_value: 0, available_margin: 0, total_margin_used: 0, withdrawable: 0 },
  })

  const connected = ref(false)
  const loading = ref(true)
  const lastUpdate = ref<Date | null>(null)

  const allCoins = computed(() =>
    [...new Set([
      ...Object.keys(snapshot.value.master_positions),
      ...Object.keys(snapshot.value.vault_positions),
    ])].sort()
  )

  const driftPerCoin = computed(() => {
    const result: Record<string, number> = {}
    for (const coin of allCoins.value) {
      const master = snapshot.value.master_positions[coin]
      const vault = snapshot.value.vault_positions[coin]
      if (!master) { result[coin] = 0; continue }
      const vaultSize = vault?.size ?? 0
      result[coin] = Math.abs(master.size - vaultSize) / master.size
    }
    return result
  })

  const positionCount = computed(() => Object.keys(snapshot.value.vault_positions).length)

  async function fetchSnapshot() {
    try {
      const data = await $fetch<BotSnapshot>(`${config.public.apiBase}/bot/snapshot`)
      snapshot.value = data
      lastUpdate.value = new Date()
    } catch (e) {
      console.error('Failed to fetch snapshot', e)
    } finally {
      loading.value = false
    }
  }

  function subscribeWebSocket() {
    (window as any).Pusher = Pusher
    const echo = new Echo({
      broadcaster: 'reverb',
      key: config.public.reverbKey,
      wsHost: config.public.reverbHost,
      wsPort: parseInt(config.public.reverbPort),
      wssPort: parseInt(config.public.reverbPort),
      forceTLS: config.public.reverbScheme === 'https',
      enabledTransports: ['ws', 'wss'],
    })

    echo.channel('bot-state').listen('.state.updated', (data: BotSnapshot) => {
      snapshot.value = data
      lastUpdate.value = new Date()
      connected.value = true
    })

    echo.connector.pusher.connection.bind('connected', () => { connected.value = true })
    echo.connector.pusher.connection.bind('disconnected', () => { connected.value = false })
  }

  onMounted(async () => {
    await fetchSnapshot()
    subscribeWebSocket()
  })

  return { snapshot, connected, loading, lastUpdate, allCoins, driftPerCoin, positionCount }
}
