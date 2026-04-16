export interface BotConfig {
  id: number
  name: string
  description: string | null
  master_wallet: string
  vault_address: string
  network: 'testnet' | 'mainnet'
  allowed_coins: string[]
  not_allowed_coins: string[]
  user_ratio_multiplier: number
  leverage_multiplier: number
  enable_reconciler_downsize: boolean
  enable_reconciler_upsize: boolean
  dry_run: boolean
  is_active: boolean
  pid: number | null
  created_at: string
  updated_at: string
}

export interface BotConfigPayload {
  name: string
  description?: string
  master_wallet: string
  private_key?: string
  vault_address: string
  network: 'testnet' | 'mainnet'
  allowed_coins: string[]
  not_allowed_coins: string[]
  user_ratio_multiplier: number
  leverage_multiplier: number
  enable_reconciler_downsize: boolean
  enable_reconciler_upsize: boolean
  dry_run: boolean
}

export function useBotConfigs() {
  const config = useRuntimeConfig()
  const base = config.public.apiBase

  const configs = ref<BotConfig[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchAll() {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<{ data: BotConfig[] }>(`${base}/bot-configs`)
      configs.value = res.data
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
    } finally {
      loading.value = false
    }
  }

  async function create(payload: BotConfigPayload): Promise<BotConfig | null> {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<{ data: BotConfig }>(`${base}/bot-configs`, {
        method: 'POST',
        body: payload,
      })
      configs.value.push(res.data)
      return res.data
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
      return null
    } finally {
      loading.value = false
    }
  }

  async function update(id: number, payload: Partial<BotConfigPayload>): Promise<BotConfig | null> {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<{ data: BotConfig }>(`${base}/bot-configs/${id}`, {
        method: 'PATCH',
        body: payload,
      })
      const idx = configs.value.findIndex(c => c.id === id)
      if (idx !== -1) configs.value[idx] = res.data
      return res.data
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
      return null
    } finally {
      loading.value = false
    }
  }

  async function start(id: number): Promise<BotConfig | null> {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<{ data: BotConfig }>(`${base}/bot-configs/${id}/start`, { method: 'POST' })
      const idx = configs.value.findIndex(c => c.id === id)
      if (idx !== -1) configs.value[idx] = res.data
      return res.data
    } catch (e: unknown) {
      error.value = (e as { data?: { message?: string } })?.data?.message ?? 'Erreur inconnue'
      return null
    } finally {
      loading.value = false
    }
  }

  async function stop(id: number): Promise<BotConfig | null> {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<{ data: BotConfig }>(`${base}/bot-configs/${id}/stop`, { method: 'POST' })
      const idx = configs.value.findIndex(c => c.id === id)
      if (idx !== -1) configs.value[idx] = res.data
      return res.data
    } catch (e: unknown) {
      error.value = (e as { data?: { message?: string } })?.data?.message ?? 'Erreur inconnue'
      return null
    } finally {
      loading.value = false
    }
  }

  async function emergencyStop(id: number): Promise<BotConfig | null> {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<{ data: BotConfig }>(`${base}/bot-configs/${id}/emergency-stop`, { method: 'POST' })
      const idx = configs.value.findIndex(c => c.id === id)
      if (idx !== -1) configs.value[idx] = res.data
      return res.data
    } catch (e: unknown) {
      error.value = (e as { data?: { message?: string } })?.data?.message ?? 'Erreur inconnue'
      return null
    } finally {
      loading.value = false
    }
  }

  async function remove(id: number): Promise<boolean> {
    loading.value = true
    error.value = null
    try {
      await $fetch(`${base}/bot-configs/${id}`, { method: 'DELETE' })
      configs.value = configs.value.filter(c => c.id !== id)
      return true
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
      return false
    } finally {
      loading.value = false
    }
  }

  return { configs, loading, error, fetchAll, create, update, start, stop, emergencyStop, remove }
}
