<script setup lang="ts">
const config = useRuntimeConfig()
const router = useRouter()

// Search
const input = ref('')
const searchError = ref<string | null>(null)

function goToTrader() {
  const addr = input.value.trim()
  if (!addr.startsWith('0x') || addr.length !== 42) {
    searchError.value = 'Adresse invalide — format attendu : 0x suivi de 40 caractères hex'
    return
  }
  searchError.value = null
  router.push(`/trader/${addr}`)
}

// Leaderboard
interface LeaderboardRow {
  address: string
  account_value: number
  pnl: number
  roi: number
  volume: number
}

const leaderboard = ref<LeaderboardRow[]>([])
const leaderboardLoading = ref(true)
const leaderboardError = ref<string | null>(null)
const limit = ref(20)
const window = ref<'day' | 'week' | 'month' | 'allTime'>('day')

const windowLabels: Record<string, string> = {
  day:     '24h',
  week:    '7 jours',
  month:   '30 jours',
  allTime: 'Tout temps',
}

async function fetchLeaderboard() {
  leaderboardLoading.value = true
  leaderboardError.value = null
  try {
    const res = await $fetch<{ data: LeaderboardRow[] }>(
      `${config.public.apiBase}/leaderboard?limit=${limit.value}&window=${window.value}`
    )
    leaderboard.value = res.data
  } catch {
    leaderboardError.value = 'Impossible de charger le leaderboard'
  } finally {
    leaderboardLoading.value = false
  }
}

onMounted(fetchLeaderboard)
watch([limit, window], fetchLeaderboard)

function formatUsd(n: number) {
  return n.toLocaleString('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}
function formatPct(n: number) {
  return (n * 100).toFixed(2) + '%'
}
function shortAddr(addr: string) {
  return addr.slice(0, 6) + '…' + addr.slice(-4)
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-8 space-y-8">
    <h1 class="text-2xl font-bold text-white">Traders</h1>

    <!-- Search -->
    <div>
      <div class="flex gap-3">
        <input
          v-model="input"
          type="text"
          placeholder="0x... (adresse du trader)"
          class="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 font-mono text-sm"
          @keydown.enter="goToTrader"
        />
        <button
          class="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          @click="goToTrader"
        >
          Analyser
        </button>
      </div>
      <p v-if="searchError" class="mt-2 text-red-400 text-sm">{{ searchError }}</p>
    </div>

    <!-- Leaderboard -->
    <div>
      <div class="flex items-center justify-between mb-3 flex-wrap gap-3">
        <h2 class="text-lg font-semibold text-white">
          Meilleurs traders
          <span class="text-gray-500 text-sm font-normal ml-1">(PnL {{ windowLabels[window] }})</span>
        </h2>
        <div class="flex items-center gap-2">
          <select
            v-model="window"
            class="bg-gray-900 border border-gray-700 text-gray-300 text-sm rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
          >
            <option value="day">24h</option>
            <option value="week">7 jours</option>
            <option value="month">30 jours</option>
            <option value="allTime">Tout temps</option>
          </select>
          <select
            v-model="limit"
            class="bg-gray-900 border border-gray-700 text-gray-300 text-sm rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
          >
            <option :value="10">Top 10</option>
            <option :value="20">Top 20</option>
            <option :value="50">Top 50</option>
          </select>
        </div>
      </div>

      <div v-if="leaderboardLoading" class="text-gray-500 text-sm py-8 text-center">Chargement…</div>
      <div v-else-if="leaderboardError" class="text-yellow-400 text-sm">{{ leaderboardError }}</div>

      <div v-else class="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-gray-700 text-gray-400 text-xs uppercase tracking-wide">
              <th class="text-left px-4 py-3 w-8">#</th>
              <th class="text-left px-4 py-3">Adresse</th>
              <th class="text-right px-4 py-3">Valeur du compte</th>
              <th class="text-right px-4 py-3">PnL ({{ windowLabels[window] }})</th>
              <th class="text-right px-4 py-3">ROI ({{ windowLabels[window] }})</th>
              <th class="w-10"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-800">
            <tr
              v-for="(row, i) in leaderboard"
              :key="row.address"
              class="hover:bg-gray-800/50 cursor-pointer transition-colors"
              @click="router.push(`/trader/${row.address}`)"
            >
              <td class="px-4 py-3 text-gray-500">{{ i + 1 }}</td>
              <td class="px-4 py-3 font-mono text-gray-300">{{ shortAddr(row.address) }}</td>
              <td class="px-4 py-3 text-right text-gray-300">{{ formatUsd(row.account_value) }}</td>
              <td class="px-4 py-3 text-right font-medium" :class="row.pnl >= 0 ? 'text-green-400' : 'text-red-400'">
                {{ row.pnl >= 0 ? '+' : '' }}{{ formatUsd(row.pnl) }}
              </td>
              <td class="px-4 py-3 text-right" :class="row.roi >= 0 ? 'text-green-400' : 'text-red-400'">
                {{ row.roi >= 0 ? '+' : '' }}{{ formatPct(row.roi) }}
              </td>
              <td class="px-4 py-3 text-gray-500 text-xs">→</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
