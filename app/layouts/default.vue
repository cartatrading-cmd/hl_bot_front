<script setup lang="ts">
const route = useRoute()

const nav = [
  { to: '/',       label: 'Bots'    },
  { to: '/logs',   label: 'Logs'    },
  { to: '/trader', label: 'Traders' },
]
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-gray-100 flex flex-col">
    <!-- Top nav -->
    <header class="border-b border-gray-800 px-6 py-3 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-6">
        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-white font-bold text-xs">HL</div>
          <span class="text-sm font-semibold text-white">Copy Bot</span>
        </div>
        <nav class="flex items-center gap-1">
          <NuxtLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="px-3 py-1.5 rounded text-sm transition-colors"
            :class="route.path === item.to || (item.to !== '/' && route.path.startsWith(item.to))
              ? 'bg-gray-800 text-white font-medium'
              : 'text-gray-400 hover:text-white hover:bg-gray-800/50'"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>
      </div>
    </header>

    <!-- Page content -->
    <main class="flex-1">
      <slot />
    </main>
  </div>
</template>
