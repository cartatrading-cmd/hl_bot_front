<script setup lang="ts">
import type { BotStateSnapshot, BotPosition } from '~/composables/useBotState'

const props = defineProps<{
  botConfigId: number
  isActive: boolean
}>()

const { state, loading, fetchState, startPolling, stopPolling } = useBotStateById(props.botConfigId)

// ── Helpers ────────────────────────────────────────────────────────────────

function formatSize(pos: BotPosition | undefined): string {
  if (!pos) return '—'
  return pos.size.toLocaleString('fr-FR', { maximumFractionDigits: 6 })
}

function formatPrice(pos: BotPosition | undefined): string {
  if (!pos?.entry_px) return '—'
  return pos.entry_px.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
}

function formatTs(ts: number | null): string {
  if (!ts) return '—'
  return new Date(ts).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

const allCoins = computed(() =>
  [...new Set([
    ...Object.keys(state.value.master_positions),
    ...Object.keys(state.value.vault_positions),
  ])].sort()
)

function sideClass(pos: BotPosition | undefined): string {
  if (!pos) return 'text-gray-600'
  return pos.side === 'long' ? 'text-green-400' : 'text-red-400'
}

function isOwned(coin: string): boolean {
  return state.value.owned_coins.includes(coin)
}

/** Rough sync status for a coin */
function syncStatus(coin: string): 'ok' | 'missing' | 'extra' | 'mismatch' {
  const m = state.value.master_positions[coin]
  const v = state.value.vault_positions[coin]
  if (m && !v) return 'missing'
  if (!m && v) return 'extra'
  if (m && v && m.side !== v.side) return 'mismatch'
  return 'ok'
}

function syncBadge(coin: string): { label: string; cls: string } {
  switch (syncStatus(coin)) {
    case 'missing':  return { label: 'manquant', cls: 'bg-yellow-900/60 text-yellow-300' }
    case 'extra':    return { label: 'extra', cls: 'bg-orange-900/60 text-orange-300' }
    case 'mismatch': return { label: 'désync', cls: 'bg-red-900/60 text-red-300' }
    default:         return { label: 'sync', cls: 'bg-green-900/40 text-green-400' }
  }
}

const isEmpty = computed(() => allCoins.value.length === 0)

// ── Lifecycle ──────────────────────────────────────────────────────────────

onMounted(async () => {
  loading.value = true
  await fetchState()
  if (props.isActive) startPolling(30_000)
})

onUnmounted(() => stopPolling())

watch(() => props.isActive, (active) => {
  if (active) startPolling(30_000)
  else stopPolling()
})
</script>

<template>
  <div class="space-y-3">
    <!-- Header bar -->
    <div class="flex items-center gap-3 text-xs text-gray-500">
      <span>Snapshot : {{ formatTs(state.timestamp) }}</span>
      <span v-if="isActive" class="text-green-500 flex items-center gap-1">
        <span class="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block"></span>
        live · refresh 30s
      </span>
      <button
        class="ml-auto text-gray-500 hover:text-white border border-gray-700 hover:border-gray-500 px-2 py-0.5 rounded"
        :disabled="loading"
        @click="fetchState"
      >
        {{ loading ? '…' : '↻ Rafraîchir' }}
      </button>
    </div>

    <!-- Owned coins badges -->
    <div v-if="state.owned_coins.length" class="flex flex-wrap gap-2 items-center">
      <span class="text-xs text-gray-500">Coins gérés :</span>
      <span
        v-for="coin in state.owned_coins"
        :key="coin"
        class="text-[11px] px-2 py-0.5 rounded-full bg-blue-900/50 text-blue-300 font-mono"
      >{{ coin }}</span>
    </div>

    <!-- Skeleton -->
    <div v-if="loading && isEmpty" class="space-y-2">
      <div v-for="n in 2" :key="n" class="h-8 rounded bg-gray-800 animate-pulse" />
    </div>

    <!-- Empty -->
    <div v-else-if="isEmpty" class="text-gray-600 text-xs py-6 text-center">
      Aucune position active.
    </div>

    <!-- BotPosition table -->
    <div v-else class="bg-gray-950 rounded border border-gray-700 overflow-hidden">
      <table class="w-full text-xs">
        <thead>
          <tr class="border-b border-gray-800 text-gray-500 text-left">
            <th class="px-3 py-2 font-normal">Coin</th>
            <th class="px-3 py-2 font-normal text-center">Statut</th>
            <th class="px-3 py-2 font-normal text-right">Maître côté</th>
            <th class="px-3 py-2 font-normal text-right">Maître taille</th>
            <th class="px-3 py-2 font-normal text-right">Vault côté</th>
            <th class="px-3 py-2 font-normal text-right">Vault taille</th>
            <th class="px-3 py-2 font-normal text-right">Prix entrée vault</th>
            <th class="px-3 py-2 font-normal text-right">Levier vault</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-800/50">
          <tr
            v-for="coin in allCoins"
            :key="coin"
            class="hover:bg-gray-900/40 transition-colors"
          >
            <td class="px-3 py-2 font-mono text-white font-medium">
              {{ coin }}
              <span
                v-if="isOwned(coin)"
                class="ml-1 text-[9px] px-1 py-0.5 rounded bg-blue-900/50 text-blue-400"
                title="Ce bot gère ce coin"
              >owned</span>
            </td>
            <td class="px-3 py-2 text-center">
              <span
                class="text-[10px] px-1.5 py-0.5 rounded"
                :class="syncBadge(coin).cls"
              >{{ syncBadge(coin).label }}</span>
            </td>
            <!-- Master -->
            <td class="px-3 py-2 text-right" :class="sideClass(state.master_positions[coin])">
              {{ state.master_positions[coin]?.side ?? '—' }}
            </td>
            <td class="px-3 py-2 text-right text-gray-300 font-mono">
              {{ formatSize(state.master_positions[coin]) }}
            </td>
            <!-- Vault -->
            <td class="px-3 py-2 text-right" :class="sideClass(state.vault_positions[coin])">
              {{ state.vault_positions[coin]?.side ?? '—' }}
            </td>
            <td class="px-3 py-2 text-right text-gray-300 font-mono">
              {{ formatSize(state.vault_positions[coin]) }}
            </td>
            <td class="px-3 py-2 text-right text-gray-400 font-mono">
              {{ formatPrice(state.vault_positions[coin]) }}
            </td>
            <td class="px-3 py-2 text-right text-gray-400">
              {{ state.vault_positions[coin]?.leverage ? `×${state.vault_positions[coin]!.leverage}` : '—' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
