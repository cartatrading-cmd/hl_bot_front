<script setup lang="ts">
import type { BotConfig } from '~/composables/useBotConfigs'

const { configs, fetchAll } = useBotConfigs()

const selectedId = ref<number | null>(null)
const autoRefresh = ref(true)

// Lazy-instantiate one log instance per bot to preserve state when switching
const logInstances = new Map<number, ReturnType<typeof useBotLogs>>()
function getInstance(id: number) {
  if (!logInstances.has(id)) logInstances.set(id, useBotLogs(id))
  return logInstances.get(id)!
}

const current = computed(() => selectedId.value !== null ? getInstance(selectedId.value) : null)

const logs       = computed(() => current.value?.logs.value ?? [])
const pagination = computed(() => current.value?.pagination.value ?? null)
const loading    = computed(() => current.value?.loading.value ?? false)
const error      = computed(() => current.value?.error.value ?? null)
const levelFilter = computed({
  get: () => current.value?.levelFilter.value ?? '',
  set: (v) => { if (current.value) current.value.levelFilter.value = v },
})
const searchFilter = computed({
  get: () => current.value?.searchFilter.value ?? '',
  set: (v) => { if (current.value) current.value.searchFilter.value = v },
})

const currentPage = ref(1)

async function selectBot(id: number) {
  // Stop polling on previous bot
  if (selectedId.value !== null && selectedId.value !== id) {
    logInstances.get(selectedId.value)?.stopPolling()
  }
  selectedId.value = id
  currentPage.value = 1
  await getInstance(id).fetchLogs(1)
  if (autoRefresh.value) {
    const cfg = configs.value.find(c => c.id === id)
    if (cfg?.is_active) getInstance(id).startPolling(5000)
  }
}

async function applyFilter() {
  currentPage.value = 1
  await current.value?.fetchLogs(1)
}

async function goToPage(page: number) {
  currentPage.value = page
  await current.value?.fetchLogs(page)
}

watch(autoRefresh, (val) => {
  if (!selectedId.value) return
  const inst = getInstance(selectedId.value)
  if (val) {
    const cfg = configs.value.find(c => c.id === selectedId.value)
    if (cfg?.is_active) inst.startPolling(5000)
  } else {
    inst.stopPolling()
  }
})

onMounted(async () => {
  await fetchAll()
  // Auto-select first active bot, or first bot
  const active = configs.value.find(c => c.is_active) ?? configs.value[0]
  if (active) await selectBot(active.id)
})

onUnmounted(() => {
  for (const inst of logInstances.values()) inst.stopPolling()
})

const LEVEL_CLASSES: Record<string, string> = {
  debug:    'text-gray-500',
  info:     'text-gray-300',
  warning:  'text-yellow-300',
  error:    'text-red-400',
  critical: 'text-red-400 font-bold',
}
function levelClass(lvl: string) { return LEVEL_CLASSES[lvl] ?? 'text-gray-300' }
function levelBadgeClass(lvl: string): string {
  switch (lvl) {
    case 'critical': return 'bg-red-900 text-red-300'
    case 'error':    return 'bg-red-950 text-red-400'
    case 'warning':  return 'bg-yellow-900 text-yellow-300'
    case 'debug':    return 'bg-gray-800 text-gray-500'
    default:         return 'bg-gray-800 text-gray-400'
  }
}
function formatTs(ts: string) {
  return new Date(ts).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}
function contextEntries(ctx: Record<string, unknown> | null): [string, string][] {
  if (!ctx) return []
  return Object.entries(ctx).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)])
}
</script>

<template>
  <div class="p-6 max-w-7xl mx-auto space-y-4">
    <!-- Header -->
    <div class="flex items-center justify-between flex-wrap gap-3">
      <h1 class="text-2xl font-bold text-white">Logs</h1>

      <!-- Bot selector -->
      <div class="flex items-center gap-3 flex-wrap">
        <select
          class="bg-gray-800 border border-gray-700 text-white text-sm rounded px-3 py-1.5 focus:outline-none focus:border-blue-500"
          :value="selectedId"
          @change="selectBot(Number(($event.target as HTMLSelectElement).value))"
        >
          <option v-if="!configs.length" :value="null">Aucun bot</option>
          <option v-for="cfg in configs" :key="cfg.id" :value="cfg.id">
            {{ cfg.name }}
            <template v-if="cfg.is_active"> ●</template>
          </option>
        </select>

        <select
          v-model="levelFilter"
          class="bg-gray-800 border border-gray-700 text-gray-300 text-sm rounded px-2 py-1.5 focus:outline-none focus:border-blue-500"
          @change="applyFilter"
        >
          <option value="">Tous les niveaux</option>
          <option value="debug">debug</option>
          <option value="info">info</option>
          <option value="warning">warning</option>
          <option value="error">error</option>
          <option value="critical">critical</option>
        </select>

        <input
          v-model="searchFilter"
          type="text"
          placeholder="Rechercher…"
          class="bg-gray-800 border border-gray-700 text-gray-300 text-sm rounded px-2 py-1.5 focus:outline-none focus:border-blue-500 w-44"
          @keyup.enter="applyFilter"
        />

        <label class="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
          <input v-model="autoRefresh" type="checkbox" class="accent-blue-600" />
          Live (5s)
        </label>

        <span class="text-xs text-gray-500">
          {{ pagination ? `${pagination.total} entrées` : '' }}
          <span v-if="autoRefresh && configs.find(c => c.id === selectedId)?.is_active" class="text-green-500 ml-1">● live</span>
        </span>
      </div>
    </div>

    <div v-if="error" class="text-red-400 text-xs">{{ error }}</div>

    <!-- Log table -->
    <div class="bg-gray-950 rounded border border-gray-700 overflow-hidden">
      <div v-if="!selectedId" class="text-gray-600 text-sm px-4 py-10 text-center">
        Sélectionne un bot pour voir ses logs.
      </div>
      <div v-else-if="loading && !logs.length" class="text-gray-500 text-xs px-4 py-10 text-center">Chargement…</div>
      <div v-else-if="!logs.length" class="text-gray-600 text-xs px-4 py-10 text-center">Aucun log enregistré pour ce bot.</div>
      <div v-else class="divide-y divide-gray-800/50 max-h-[70vh] overflow-y-auto">
        <div v-for="log in logs" :key="log.id" class="px-3 py-2 text-xs">
          <div class="flex items-start gap-3">
            <span class="text-gray-600 shrink-0 w-36">{{ formatTs(log.logged_at) }}</span>
            <span
              class="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase shrink-0 w-16 text-center"
              :class="levelBadgeClass(log.level)"
            >{{ log.level }}</span>
            <span :class="levelClass(log.level)" class="flex-1 font-mono break-all">{{ log.event }}</span>
          </div>
          <details v-if="contextEntries(log.context).length" class="mt-1">
            <summary class="text-gray-600 cursor-pointer hover:text-gray-400 select-none text-[10px] ml-[9.5rem]">
              contexte ({{ contextEntries(log.context).length }})
            </summary>
            <div class="ml-[9.5rem] mt-1 space-y-0.5">
              <div v-for="[k, v] in contextEntries(log.context)" :key="k" class="flex gap-2">
                <span class="text-gray-500 shrink-0">{{ k }}:</span>
                <span class="text-gray-400 break-all font-mono">{{ v }}</span>
              </div>
            </div>
          </details>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="pagination && pagination.last_page > 1" class="flex items-center gap-2 justify-end">
      <button
        class="text-xs px-2 py-1 rounded border border-gray-700 text-gray-400 hover:text-white disabled:opacity-30"
        :disabled="currentPage <= 1"
        @click="goToPage(currentPage - 1)"
      >←</button>
      <span class="text-xs text-gray-500">{{ currentPage }} / {{ pagination.last_page }}</span>
      <button
        class="text-xs px-2 py-1 rounded border border-gray-700 text-gray-400 hover:text-white disabled:opacity-30"
        :disabled="currentPage >= pagination.last_page"
        @click="goToPage(currentPage + 1)"
      >→</button>
    </div>
  </div>
</template>
