<script setup lang="ts">
import type { TraderData } from '~/composables/useTraderData'

const props = defineProps<{
  data: TraderData
  fillsLoading?: boolean
}>()

const emit = defineEmits<{ goToPage: [page: number] }>()

const fmt = (n: number, d = 2) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })
const fmtUsd = (n: number) => (n >= 0 ? '' : '-') + Math.abs(n).toLocaleString('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const fmtPct = (n: number) => (n >= 0 ? '+' : '') + fmt(n) + ' %'
const fmtTime = (ms: number) => new Date(ms).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
const pnlClass = (n: number) => n >= 0 ? 'text-green-400' : 'text-red-400'

function sideBadge(side: string) {
  return side === 'long' || side === 'Buy'
    ? 'bg-green-500/20 text-green-400 border border-green-500/30'
    : 'bg-red-500/20 text-red-400 border border-red-500/30'
}

function posPnlPct(pos: TraderData['positions'][number]): number {
  const notional = pos.size * pos.entry_px
  if (notional === 0) return 0
  // % relative to margin used (notional / leverage) = notional % × leverage
  return (pos.unrealized_pnl / notional) * pos.leverage * 100
}

function fillPnlPct(pnl: number, notional: number): number {
  if (notional === 0) return 0
  return (pnl / notional) * 100
}
</script>

<template>
  <div class="space-y-6">

    <!-- Portfolio cards -->
    <div class="grid grid-cols-2 gap-4 sm:grid-cols-5">
      <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <p class="text-xs text-gray-500 mb-1">Valeur du compte</p>
        <p class="text-xl font-bold text-white">{{ fmtUsd(data.portfolio.account_value) }}</p>
      </div>
      <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <p class="text-xs text-gray-500 mb-1">Positions notionnelles</p>
        <p class="text-xl font-bold text-indigo-400">{{ fmtUsd(data.portfolio.total_ntl_pos) }}</p>
      </div>
      <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <p class="text-xs text-gray-500 mb-1">Marge utilisée</p>
        <p class="text-xl font-bold text-orange-400">{{ fmtUsd(data.portfolio.total_margin_used) }}</p>
      </div>
      <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <p class="text-xs text-gray-500 mb-1">Disponible</p>
        <p class="text-xl font-bold text-green-400">{{ fmtUsd(data.portfolio.available_margin) }}</p>
      </div>
      <div class="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <p class="text-xs text-gray-500 mb-1">Retirable</p>
        <p class="text-xl font-bold text-gray-300">{{ fmtUsd(data.portfolio.withdrawable) }}</p>
      </div>
    </div>

    <!-- PnL chart -->
    <PnlChart :address="data.address" />

    <!-- Positions -->
    <div class="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-800">
        <h3 class="font-semibold text-white">
          Positions ouvertes
          <span class="text-gray-500 font-normal text-sm ml-2">{{ data.positions.length }}</span>
        </h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
              <th class="text-left px-6 py-3">Coin</th>
              <th class="text-center px-4 py-3">Side</th>
              <th class="text-right px-4 py-3">Size</th>
              <th class="text-right px-4 py-3">Entry</th>
              <th class="text-right px-4 py-3">Value</th>
              <th class="text-right px-4 py-3">PnL non réalisé</th>
              <th class="text-right px-4 py-3">Liq. px</th>
              <th class="text-right px-6 py-3">Lev.</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-800">
            <tr v-for="pos in data.positions" :key="pos.coin" class="hover:bg-gray-800/40 transition-colors">
              <td class="px-6 py-4 font-semibold text-white">{{ pos.coin }}</td>
              <td class="px-4 py-4 text-center">
                <span class="inline-block px-2 py-0.5 rounded text-xs font-medium" :class="sideBadge(pos.side)">
                  {{ pos.side.toUpperCase() }}
                </span>
              </td>
              <td class="px-4 py-4 text-right text-gray-300 font-mono">{{ fmt(pos.size, 4) }}</td>
              <td class="px-4 py-4 text-right text-gray-300 font-mono">{{ fmtUsd(pos.entry_px) }}</td>
              <td class="px-4 py-4 text-right text-gray-300 font-mono">{{ fmtUsd(pos.position_value) }}</td>
              <td class="px-4 py-4 text-right font-mono font-medium" :class="pnlClass(pos.unrealized_pnl)">
                <span>{{ pos.unrealized_pnl >= 0 ? '+' : '' }}{{ fmtUsd(pos.unrealized_pnl) }}</span>
                <span class="block text-xs opacity-70">{{ fmtPct(posPnlPct(pos)) }}</span>
              </td>
              <td class="px-4 py-4 text-right text-gray-500 font-mono text-xs">
                {{ pos.liquidation_px ? fmtUsd(pos.liquidation_px) : '—' }}
              </td>
              <td class="px-6 py-4 text-right text-gray-400">{{ pos.leverage }}x</td>
            </tr>
            <tr v-if="data.positions.length === 0">
              <td colspan="8" class="px-6 py-8 text-center text-gray-600">Aucune position ouverte</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Fills -->
    <div class="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
        <h3 class="font-semibold text-white">
          Activité
          <span class="text-gray-500 font-normal text-sm ml-2">{{ data.fills.total }} trades</span>
        </h3>
        <span v-if="fillsLoading" class="text-xs text-gray-500">Chargement…</span>
      </div>

      <div class="overflow-x-auto" :class="{ 'opacity-50': fillsLoading }">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
              <th class="text-left px-6 py-3">Date</th>
              <th class="text-left px-4 py-3">Coin</th>
              <th class="text-center px-4 py-3">Side</th>
              <th class="text-right px-4 py-3">Size</th>
              <th class="text-right px-4 py-3">Price</th>
              <th class="text-right px-4 py-3">Notional</th>
              <th class="text-right px-4 py-3">PnL réalisé</th>
              <th class="text-right px-6 py-3">Fee</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-800">
            <tr v-for="(fill, i) in data.fills.data" :key="i" class="hover:bg-gray-800/40 transition-colors">
              <td class="px-6 py-3 text-gray-500 text-xs whitespace-nowrap">{{ fmtTime(fill.time) }}</td>
              <td class="px-4 py-3 font-medium text-white">{{ fill.coin }}</td>
              <td class="px-4 py-3 text-center">
                <span class="inline-block px-2 py-0.5 rounded text-xs font-medium" :class="sideBadge(fill.side)">
                  {{ fill.side }}
                </span>
              </td>
              <td class="px-4 py-3 text-right text-gray-300 font-mono">{{ fmt(fill.size, 4) }}</td>
              <td class="px-4 py-3 text-right text-gray-300 font-mono">{{ fmtUsd(fill.price) }}</td>
              <td class="px-4 py-3 text-right text-gray-400 font-mono">{{ fmtUsd(fill.notional) }}</td>
              <td class="px-4 py-3 text-right font-mono font-medium" :class="pnlClass(fill.pnl)">
                <template v-if="fill.pnl !== 0">
                  <span>{{ fill.pnl > 0 ? '+' : '' }}{{ fmtUsd(fill.pnl) }}</span>
                  <span class="block text-xs opacity-70">{{ fmtPct(fillPnlPct(fill.pnl, fill.notional)) }}</span>
                </template>
                <template v-else>—</template>
              </td>
              <td class="px-6 py-3 text-right text-gray-600 font-mono text-xs">{{ fmtUsd(fill.fee) }}</td>
            </tr>
            <tr v-if="data.fills.data.length === 0">
              <td colspan="8" class="px-6 py-8 text-center text-gray-600">Aucun trade</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="data.fills.last_page > 1" class="px-6 py-4 border-t border-gray-800 flex items-center justify-between text-sm">
        <span class="text-gray-500">
          Page {{ data.fills.current_page }} / {{ data.fills.last_page }}
          <span class="ml-2 text-gray-600">({{ data.fills.total }} trades)</span>
        </span>
        <div class="flex items-center gap-1">
          <button class="px-3 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            :disabled="data.fills.current_page === 1 || fillsLoading" @click="emit('goToPage', 1)">«</button>
          <button class="px-3 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            :disabled="data.fills.current_page === 1 || fillsLoading" @click="emit('goToPage', data.fills.current_page - 1)">‹ Préc.</button>
          <template v-for="p in data.fills.last_page" :key="p">
            <button
              v-if="Math.abs(p - data.fills.current_page) <= 2 || p === 1 || p === data.fills.last_page"
              class="px-3 py-1.5 rounded-lg transition-colors"
              :class="p === data.fills.current_page ? 'bg-indigo-600 text-white font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'"
              @click="emit('goToPage', p)">{{ p }}</button>
            <span v-else-if="Math.abs(p - data.fills.current_page) === 3" class="px-1 text-gray-600">…</span>
          </template>
          <button class="px-3 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            :disabled="data.fills.current_page === data.fills.last_page || fillsLoading" @click="emit('goToPage', data.fills.current_page + 1)">Suiv. ›</button>
          <button class="px-3 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            :disabled="data.fills.current_page === data.fills.last_page || fillsLoading" @click="emit('goToPage', data.fills.last_page)">»</button>
        </div>
      </div>
    </div>

    <p class="text-xs text-gray-700 text-right font-mono">{{ data.address }}</p>
  </div>
</template>
