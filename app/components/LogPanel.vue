<script setup lang="ts">
import type { BotLog } from '~/composables/useBotLogs'

const props = defineProps<{
  botConfigId: number
  isActive: boolean
}>()

const { logs, pagination, loading, error, levelFilter, searchFilter, fetchLogs, clearLogs, startPolling, stopPolling } =
  useBotLogs(props.botConfigId)

const confirmClear = ref(false)
const currentPage = ref(1)
const pollingPaused = ref(false)

function togglePolling() {
  if (pollingPaused.value) {
    pollingPaused.value = false
    startPolling(5000)
  } else {
    pollingPaused.value = true
    stopPolling()
  }
}

async function applyFilter() {
  currentPage.value = 1
  await fetchLogs(1)
}

async function goToPage(page: number) {
  currentPage.value = page
  await fetchLogs(page)
}

async function handleClear() {
  if (await clearLogs()) confirmClear.value = false
}

function levelClass(level: string): string {
  switch (level) {
    case 'critical': return 'text-red-400 font-bold'
    case 'error':    return 'text-red-400'
    case 'warning':  return 'text-yellow-300'
    case 'debug':    return 'text-gray-500'
    default:         return 'text-gray-300'
  }
}

function levelBadgeClass(level: string): string {
  switch (level) {
    case 'critical': return 'bg-red-900 text-red-300'
    case 'error':    return 'bg-red-950 text-red-400'
    case 'warning':  return 'bg-yellow-900 text-yellow-300'
    case 'debug':    return 'bg-gray-800 text-gray-500'
    default:         return 'bg-gray-800 text-gray-400'
  }
}

function formatTime(ts: string): string {
  return new Date(ts).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function contextEntries(log: BotLog): [string, string][] {
  if (!log.context) return []
  return Object.entries(log.context).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)])
}

onMounted(async () => {
  await fetchLogs(1)
  if (props.isActive) startPolling(5000)
})

onUnmounted(() => stopPolling())

watch(() => props.isActive, (active) => {
  if (active && !pollingPaused.value) startPolling(5000)
  else stopPolling()
})
</script>

<template>
  <div class="space-y-3">
    <!-- Toolbar -->
    <div class="flex items-center gap-3 flex-wrap">
      <select
        v-model="levelFilter"
        class="bg-gray-900 border border-gray-600 text-gray-300 text-xs rounded px-2 py-1 focus:outline-none focus:border-blue-500"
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
        placeholder="Rechercher un événement…"
        class="bg-gray-900 border border-gray-600 text-gray-300 text-xs rounded px-2 py-1 focus:outline-none focus:border-blue-500 w-52"
        @keyup.enter="applyFilter"
      />

      <button
        class="text-xs px-2 py-1 rounded border border-gray-600 text-gray-400 hover:text-white"
        :disabled="loading"
        @click="applyFilter"
      >
        {{ loading ? '…' : 'Filtrer' }}
      </button>

      <span class="ml-auto text-xs text-gray-500 flex items-center gap-2">
        {{ pagination ? `${pagination.total} entrées` : '' }}
        <template v-if="isActive">
          <span v-if="!pollingPaused" class="text-green-500">● live</span>
          <span v-else class="text-yellow-500">⏸ pausé</span>
          <button
            class="px-2 py-1 rounded border text-[10px] transition-colors"
            :class="pollingPaused
              ? 'border-green-700 text-green-400 hover:bg-green-900/30'
              : 'border-yellow-700 text-yellow-400 hover:bg-yellow-900/30'"
            @click="togglePolling"
          >
            {{ pollingPaused ? '▶ Reprendre' : '⏸ Pause' }}
          </button>
        </template>
      </span>

      <button
        class="text-xs px-2 py-1 rounded border border-red-900 text-red-400 hover:border-red-700 hover:text-red-300"
        @click="confirmClear = true"
      >
        Vider
      </button>
    </div>

    <!-- Error -->
    <div v-if="error" class="text-red-400 text-xs">{{ error }}</div>

    <!-- Log table -->
    <div class="bg-gray-950 rounded border border-gray-700 overflow-hidden">
      <div v-if="loading && !logs.length" class="text-gray-500 text-xs px-4 py-6 text-center">Chargement…</div>
      <div v-else-if="!logs.length" class="text-gray-600 text-xs px-4 py-6 text-center">Aucun log enregistré.</div>
      <div v-else class="divide-y divide-gray-800/50 max-h-96 overflow-y-auto">
        <div
          v-for="log in logs"
          :key="log.id"
          class="px-3 py-2 text-xs group"
        >
          <div class="flex items-start gap-3">
            <span class="text-gray-600 shrink-0 w-36">{{ formatTime(log.logged_at) }}</span>
            <span
              class="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase shrink-0 w-16 text-center"
              :class="levelBadgeClass(log.level)"
            >{{ log.level }}</span>
            <span :class="levelClass(log.level)" class="flex-1 font-mono break-all">{{ log.event }}</span>
          </div>
          <!-- Context (collapsed by default) -->
          <details v-if="contextEntries(log).length" class="ml-39 mt-1">
            <summary class="text-gray-600 cursor-pointer hover:text-gray-400 select-none text-[10px] ml-[9.5rem]">
              contexte ({{ contextEntries(log).length }})
            </summary>
            <div class="ml-[9.5rem] mt-1 space-y-0.5">
              <div v-for="[k, v] in contextEntries(log)" :key="k" class="flex gap-2">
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

  <!-- Confirm clear modal -->
  <div v-if="confirmClear" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
    <div class="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-sm w-full mx-4">
      <p class="text-white mb-2">Vider les logs de ce bot ?</p>
      <p class="text-gray-400 text-sm mb-6">Tous les logs enregistrés seront supprimés définitivement.</p>
      <div class="flex justify-end gap-3">
        <button class="px-4 py-2 text-sm text-gray-400 hover:text-white" @click="confirmClear = false">Annuler</button>
        <button class="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded" @click="handleClear">Vider</button>
      </div>
    </div>
  </div>
</template>
