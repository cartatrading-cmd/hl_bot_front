<script setup lang="ts">
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  TimeScale,
  Tooltip,
  Filler,
} from 'chart.js'
import 'chartjs-adapter-date-fns'

Chart.register(LineController, LineElement, PointElement, LinearScale, TimeScale, Tooltip, Filler)

const props = defineProps<{ address: string }>()

type Period = 'day' | 'week' | 'month' | 'allTime'

interface HistoryPoint { t: number; v: number }
interface PeriodData {
  account_value: HistoryPoint[]
  pnl: HistoryPoint[]
}

const PERIODS: { key: Period; label: string }[] = [
  { key: 'day',     label: '1J'   },
  { key: 'week',    label: '7J'   },
  { key: 'month',   label: '30J'  },
  { key: 'allTime', label: 'Tout' },
]

const config   = useRuntimeConfig()
const period   = ref<Period>('week')
const allData  = ref<Record<string, PeriodData>>({})
const loading  = ref(true)
const error    = ref(false)

const canvasRef = ref<HTMLCanvasElement | null>(null)
let chart: Chart | null = null

// Fetch once, switch periods client-side
async function fetchHistory() {
  loading.value = true
  error.value   = false
  try {
    const res = await $fetch<{ data: Record<string, PeriodData> }>(
      `${config.public.apiBase}/trader/${props.address}/portfolio`
    )
    allData.value = res.data ?? {}
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

function currentPoints(): HistoryPoint[] {
  return allData.value[period.value]?.pnl ?? []
}

function buildChart() {
  if (!canvasRef.value) return
  const points = currentPoints()
  if (!points.length) return

  const positive = points[points.length - 1].v >= points[0].v

  const labels = points.map(p => new Date(p.t))
  const values = points.map(p => p.v)

  const color = positive ? 'rgb(74,222,128)' : 'rgb(248,113,113)'
  const fill  = positive ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)'

  if (chart) {
    chart.data.labels = labels
    chart.data.datasets[0].data  = values
    chart.data.datasets[0].borderColor = color
    ;(chart.data.datasets[0] as any).backgroundColor = fill
    chart.update('none')
    return
  }

  chart = new Chart(canvasRef.value, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data:            values,
        borderColor:     color,
        backgroundColor: fill,
        borderWidth:     1.5,
        pointRadius:     0,
        fill:            true,
        tension:         0.3,
      }],
    },
    options: {
      responsive:          true,
      maintainAspectRatio: false,
      animation:           false,
      plugins: {
        legend: { display: false },
        tooltip: {
          mode:      'index',
          intersect: false,
          callbacks: {
            label: (ctx) => {
              const v = ctx.parsed.y
              return (v >= 0 ? '+' : '') + v.toLocaleString('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
            },
          },
        },
      },
      scales: {
        x: {
          type: 'time',
          time: { tooltipFormat: 'dd/MM HH:mm' },
          grid:  { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#6b7280', maxTicksLimit: 6, font: { size: 10 } },
        },
        y: {
          grid:  { color: 'rgba(255,255,255,0.04)' },
          ticks: {
            color: '#6b7280',
            font: { size: 10 },
            callback: (v) => (Number(v) >= 0 ? '+' : '') + Number(v).toLocaleString('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }) + ' $',
          },
        },
      },
    },
  })
}

watch(period, () => {
  if (chart) {
    const points = currentPoints()
    const positive = points.length && points[points.length - 1].v >= points[0].v
    const color = positive ? 'rgb(74,222,128)' : 'rgb(248,113,113)'
    const fill  = positive ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)'
    chart.data.labels = points.map(p => new Date(p.t))
    chart.data.datasets[0].data  = points.map(p => p.v)
    chart.data.datasets[0].borderColor = color
    ;(chart.data.datasets[0] as any).backgroundColor = fill
    chart.update('none')
  }
})

watch(loading, (v) => {
  if (!v) nextTick(buildChart)
})

onMounted(fetchHistory)
onUnmounted(() => { chart?.destroy(); chart = null })
</script>

<template>
  <div class="bg-gray-900 rounded-xl border border-gray-800 p-5">
    <div class="flex items-center justify-between mb-4">
      <h3 class="font-semibold text-white text-sm">Évolution du PnL</h3>
      <div class="flex gap-1">
        <button
          v-for="p in PERIODS"
          :key="p.key"
          class="px-2.5 py-1 text-xs rounded transition-colors"
          :class="period === p.key
            ? 'bg-indigo-600 text-white font-medium'
            : 'text-gray-400 hover:text-white hover:bg-gray-800'"
          @click="period = p.key"
        >{{ p.label }}</button>
      </div>
    </div>

    <div class="h-48 relative">
      <div v-if="loading" class="absolute inset-0 flex items-center justify-center text-gray-500 text-sm">
        Chargement…
      </div>
      <div v-else-if="error" class="absolute inset-0 flex items-center justify-center text-gray-600 text-sm">
        Données indisponibles
      </div>
      <div v-else-if="!currentPoints().length" class="absolute inset-0 flex items-center justify-center text-gray-600 text-sm">
        Aucune donnée pour cette période
      </div>
      <canvas v-else ref="canvasRef" />
    </div>
  </div>
</template>
