<script setup lang="ts">
const route = useRoute()
const address = route.params.address as string

const { data, loading, fillsLoading, error, fetchByAddress, goToPage } = useTraderData()

onMounted(async () => {
  loading.value = true
  await fetchByAddress(address, 1)
  loading.value = false
})

async function changePage(page: number) {
  await goToPage(page, (p) => fetchByAddress(address, p))
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-8 space-y-6">
    <!-- Breadcrumb -->
    <div class="flex items-center gap-2 text-sm text-gray-500">
      <NuxtLink to="/trader" class="hover:text-white transition-colors">Traders</NuxtLink>
      <span>/</span>
      <span class="font-mono text-gray-300 text-xs">{{ address }}</span>
    </div>

    <div v-if="loading" class="flex items-center justify-center py-24 text-gray-500">
      Chargement…
    </div>

    <div v-else-if="error" class="flex items-start gap-3 rounded-lg px-4 py-3 text-sm"
      :class="{
        'bg-red-500/10 border border-red-500/20 text-red-400': error.type === 'validation',
        'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400': error.type === 'api',
        'bg-gray-800 border border-gray-700 text-gray-400': error.type === 'network',
      }">
      <span>{{ error.message }}</span>
    </div>

    <TraderView
      v-else-if="data"
      :data="data"
      :fills-loading="fillsLoading"
      @go-to-page="changePage"
    />
  </div>
</template>
