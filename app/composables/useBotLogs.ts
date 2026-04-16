export interface BotLog {
  id: number
  bot_config_id: number
  level: string
  event: string
  context: Record<string, unknown> | null
  logged_at: string
}

// Laravel's default paginate() response shape (flat, not nested under meta)
export interface BotLogsPagination {
  current_page: number
  last_page: number
  per_page: number
  total: number
  data: BotLog[]
}

export function useBotLogs(botConfigId: number) {
  const config = useRuntimeConfig()
  const base = config.public.apiBase

  const logs = ref<BotLog[]>([])
  const pagination = ref<Omit<BotLogsPagination, 'data'> | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const levelFilter = ref('')
  const searchFilter = ref('')

  let pollingTimer: ReturnType<typeof setInterval> | null = null

  async function fetchLogs(page = 1) {
    loading.value = true
    error.value = null
    try {
      const params: Record<string, string> = { page: String(page), per_page: '50' }
      if (levelFilter.value) params.level = levelFilter.value
      if (searchFilter.value) params.search = searchFilter.value

      const query = new URLSearchParams(params).toString()
      const res = await $fetch<BotLogsPagination>(
        `${base}/bot-configs/${botConfigId}/logs?${query}`
      )
      logs.value = res.data
      pagination.value = { current_page: res.current_page, last_page: res.last_page, per_page: res.per_page, total: res.total }
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Erreur inconnue'
    } finally {
      loading.value = false
    }
  }

  async function clearLogs(): Promise<boolean> {
    try {
      await $fetch(`${base}/bot-configs/${botConfigId}/logs`, { method: 'DELETE' })
      logs.value = []
      pagination.value = null
      return true
    } catch {
      return false
    }
  }

  function startPolling(intervalMs = 5000) {
    stopPolling()
    pollingTimer = setInterval(() => {
      fetchLogs(1).catch(() => {})
    }, intervalMs)
  }

  function stopPolling() {
    if (pollingTimer !== null) {
      clearInterval(pollingTimer)
      pollingTimer = null
    }
  }

  return { logs, pagination, loading, error, levelFilter, searchFilter, fetchLogs, clearLogs, startPolling, stopPolling }
}
