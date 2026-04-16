<script setup lang="ts">
import type { BotConfig, BotConfigPayload } from '~/composables/useBotConfigs'

const { configs, loading, error, fetchAll, create, update, start, stop, emergencyStop, remove } = useBotConfigs()

const showForm = ref(false)
const editTarget = ref<BotConfig | null>(null)
const confirmDeleteId = ref<number | null>(null)
const confirmStopId = ref<number | null>(null)
const stoppingId = ref<number | null>(null)
const confirmEmergencyId = ref<number | null>(null)
const emergencyStoppingId = ref<number | null>(null)

// Panel state (logs or state, one open at a time per bot)
type PanelType = 'logs' | 'state'
const openPanel = ref<{ id: number; type: PanelType } | null>(null)

const openLogPanelId = computed(() =>
  openPanel.value?.type === 'logs' ? openPanel.value.id : null,
)

function toggleLogPanel(cfg: BotConfig) {
  openPanel.value = openPanel.value?.id === cfg.id && openPanel.value.type === 'logs'
    ? null
    : { id: cfg.id, type: 'logs' }
}

function toggleStatePanel(cfg: BotConfig) {
  openPanel.value = openPanel.value?.id === cfg.id && openPanel.value.type === 'state'
    ? null
    : { id: cfg.id, type: 'state' }
}

const emptyForm = (): BotConfigPayload => ({
  name: '',
  description: '',
  master_wallet: '',
  private_key: '',
  vault_address: '',
  network: 'mainnet',
  allowed_coins: [],
  not_allowed_coins: [],
  user_ratio_multiplier: 1.0,
  leverage_multiplier: 1.0,
  enable_reconciler_downsize: true,
  enable_reconciler_upsize: false,
  dry_run: false,
})

const form = ref<BotConfigPayload>(emptyForm())
const formError = ref<string | null>(null)

function openCreate() {
  editTarget.value = null
  form.value = emptyForm()
  formError.value = null
  showForm.value = true
}

function openEdit(config: BotConfig) {
  editTarget.value = config
  form.value = {
    name: config.name,
    description: config.description ?? '',
    master_wallet: config.master_wallet,
    private_key: '',
    vault_address: config.vault_address,
    network: config.network,
    allowed_coins: [...config.allowed_coins],
    not_allowed_coins: [...config.not_allowed_coins],
    user_ratio_multiplier: config.user_ratio_multiplier,
    leverage_multiplier: config.leverage_multiplier,
    enable_reconciler_downsize: config.enable_reconciler_downsize,
    enable_reconciler_upsize: config.enable_reconciler_upsize,
    dry_run: config.dry_run,
  }
  formError.value = null
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editTarget.value = null
}

async function submitForm() {
  formError.value = null
  const payload = { ...form.value }

  if (editTarget.value) {
    if (!payload.private_key) delete payload.private_key
    const result = await update(editTarget.value.id, payload)
    if (result) closeForm()
    else formError.value = error.value
  } else {
    const result = await create(payload)
    if (result) closeForm()
    else formError.value = error.value
  }
}

async function confirmDelete() {
  if (confirmDeleteId.value === null) return
  await remove(confirmDeleteId.value)
  confirmDeleteId.value = null
}

async function confirmStop() {
  if (confirmStopId.value === null) return
  stoppingId.value = confirmStopId.value
  confirmStopId.value = null
  await stop(stoppingId.value)
  stoppingId.value = null
}

async function confirmEmergencyStop() {
  if (confirmEmergencyId.value === null) return
  emergencyStoppingId.value = confirmEmergencyId.value
  confirmEmergencyId.value = null
  await emergencyStop(emergencyStoppingId.value)
  emergencyStoppingId.value = null
}

// Coin list helpers
function coinsToString(coins: string[]): string {
  return coins.join(', ')
}
function stringToCoins(value: string): string[] {
  return value.split(',').map(c => c.trim()).filter(Boolean)
}

const allowedCoinsInput = computed({
  get: () => coinsToString(form.value.allowed_coins),
  set: (v: string) => { form.value.allowed_coins = stringToCoins(v) },
})
const notAllowedCoinsInput = computed({
  get: () => coinsToString(form.value.not_allowed_coins),
  set: (v: string) => { form.value.not_allowed_coins = stringToCoins(v) },
})

onMounted(fetchAll)
</script>

<template>
  <div class="p-6 max-w-7xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold text-white">Configurations de bots</h1>
      <button
        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium"
        @click="openCreate"
      >
        + Nouveau bot
      </button>
    </div>

    <!-- Error -->
    <div v-if="error" class="bg-red-900/50 text-red-300 rounded p-3 mb-4 text-sm">{{ error }}</div>

    <!-- Loading -->
    <div v-if="loading && !configs.length" class="text-gray-400 text-sm">Chargement...</div>

    <!-- Empty -->
    <div v-else-if="!configs.length" class="text-gray-500 text-sm text-center py-12">
      Aucune configuration. Créez votre premier bot.
    </div>

    <!-- Config cards -->
    <div class="grid gap-4">
      <div
        v-for="cfg in configs"
        :key="cfg.id"
        class="bg-gray-800 border border-gray-700 rounded-lg p-4"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-3 mb-1">
              <!-- Running indicator -->
              <span v-if="cfg.is_active" class="flex items-center gap-1">
                <span class="w-2 h-2 rounded-full bg-green-400 animate-pulse inline-block"></span>
              </span>
              <span v-else class="w-2 h-2 rounded-full bg-gray-600 inline-block"></span>

              <span class="text-white font-semibold">{{ cfg.name }}</span>
              <span
                class="text-xs px-2 py-0.5 rounded-full"
                :class="cfg.network === 'mainnet' ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'"
              >{{ cfg.network }}</span>
              <span v-if="cfg.dry_run" class="text-xs px-2 py-0.5 rounded-full bg-orange-900 text-orange-300">dry-run</span>
              <span v-if="cfg.is_active && cfg.pid" class="text-xs text-gray-500">PID {{ cfg.pid }}</span>
            </div>
            <p v-if="cfg.description" class="text-gray-400 text-sm mb-2">{{ cfg.description }}</p>

            <div class="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mt-2 items-start">
              <!-- Adresse trader — label + lien empilés -->
              <div class="flex flex-col gap-0.5 min-w-0">
                <span class="text-gray-500 text-xs">Trader suivi</span>
                <NuxtLink
                  :to="`/trader/${cfg.master_wallet}`"
                  class="font-mono text-xs text-blue-400 hover:text-blue-300 hover:underline truncate"
                  :title="cfg.master_wallet"
                  @click.stop
                >{{ cfg.master_wallet }}</NuxtLink>
              </div>
              <!-- Adresse vault — label + lien empilés -->
              <div class="flex flex-col gap-0.5 min-w-0">
                <span class="text-gray-500 text-xs">Vault</span>
                <NuxtLink
                  :to="`/trader/${cfg.vault_address}`"
                  class="font-mono text-xs text-blue-400 hover:text-blue-300 hover:underline truncate"
                  :title="cfg.vault_address"
                  @click.stop
                >{{ cfg.vault_address }}</NuxtLink>
              </div>
              <div>
                <span class="text-gray-500">Ratio</span>
                <span class="text-gray-300 ml-2">×{{ cfg.user_ratio_multiplier }}</span>
              </div>
              <div>
                <span class="text-gray-500">Levier</span>
                <span class="text-gray-300 ml-2">×{{ cfg.leverage_multiplier }}</span>
              </div>
              <div v-if="cfg.allowed_coins.length">
                <span class="text-gray-500">Coins autorisés</span>
                <span class="text-green-400 ml-2 text-xs">{{ cfg.allowed_coins.join(', ') }}</span>
              </div>
              <div v-if="cfg.not_allowed_coins.length">
                <span class="text-gray-500">Coins exclus</span>
                <span class="text-red-400 ml-2 text-xs">{{ cfg.not_allowed_coins.join(', ') }}</span>
              </div>
              <div>
                <span class="text-gray-500">Downsize auto</span>
                <span class="ml-2" :class="cfg.enable_reconciler_downsize ? 'text-green-400' : 'text-red-400'">
                  {{ cfg.enable_reconciler_downsize ? 'activé' : 'désactivé' }}
                </span>
              </div>
              <div>
                <span class="text-gray-500">Upsize auto</span>
                <span class="ml-2" :class="cfg.enable_reconciler_upsize ? 'text-green-400' : 'text-gray-500'">
                  {{ cfg.enable_reconciler_upsize ? 'activé' : 'désactivé' }}
                </span>
              </div>
            </div>
          </div>

          <div class="flex gap-2 ml-4 shrink-0 items-start">
            <!-- Start / Stop — même largeur fixe pour les deux états -->
            <button
              v-if="!cfg.is_active"
              class="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border border-green-700 text-green-400 hover:bg-green-900/30 font-medium transition-colors w-24 justify-center"
              :disabled="loading"
              title="Démarrer le bot"
              @click="start(cfg.id)"
            >
              <span>▶</span> Démarrer
            </button>
            <button
              v-else
              class="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border border-red-700 text-red-400 hover:bg-red-900/30 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-24 justify-center"
              :disabled="stoppingId === cfg.id"
              title="Arrêter le bot"
              @click="confirmStopId = cfg.id"
            >
              <svg v-if="stoppingId === cfg.id" class="w-3 h-3 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <span v-else>■</span>
              {{ stoppingId === cfg.id ? 'Arrêt…' : 'Arrêter' }}
            </button>

            <!-- Emergency stop — invisible quand bot inactif pour garder l'alignement -->
            <button
              class="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border border-red-500 bg-red-950/40 text-red-400 hover:bg-red-900/60 hover:text-red-300 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-24 justify-center"
              :class="{ invisible: !cfg.is_active }"
              :disabled="!cfg.is_active || emergencyStoppingId === cfg.id"
              title="Fermer toutes les positions et arrêter le bot"
              @click="cfg.is_active && (confirmEmergencyId = cfg.id)"
            >
              <svg v-if="emergencyStoppingId === cfg.id" class="w-3 h-3 animate-spin shrink-0" viewBox="0 0 24 24" fill="none">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <span v-else>⚠</span>
              {{ emergencyStoppingId === cfg.id ? 'Fermeture…' : 'Urgence' }}
            </button>

            <button
              class="text-xs text-gray-400 hover:text-white border border-gray-600 hover:border-gray-400 px-3 py-1.5 rounded"
              :disabled="cfg.is_active"
              :title="cfg.is_active ? 'Arrêtez le bot avant de modifier' : ''"
              :class="cfg.is_active ? 'opacity-30 cursor-not-allowed' : ''"
              @click="!cfg.is_active && openEdit(cfg)"
            >Modifier</button>
            <button
              class="text-xs text-red-400 hover:text-red-300 border border-red-900 hover:border-red-700 px-3 py-1.5 rounded"
              :disabled="cfg.is_active"
              :class="cfg.is_active ? 'opacity-30 cursor-not-allowed' : ''"
              :title="cfg.is_active ? 'Arrêtez le bot avant de supprimer' : ''"
              @click="!cfg.is_active && (confirmDeleteId = cfg.id)"
            >Supprimer</button>
            <button
              class="text-xs px-3 py-1.5 rounded border transition-colors"
              :class="openPanel?.id === cfg.id && openPanel.type === 'state'
                ? 'border-indigo-600 text-indigo-400 bg-indigo-950/40'
                : 'border-gray-600 text-gray-400 hover:border-gray-400 hover:text-white'"
              @click="toggleStatePanel(cfg)"
            >Positions</button>
            <button
              class="text-xs px-3 py-1.5 rounded border transition-colors"
              :class="openPanel?.id === cfg.id && openPanel.type === 'logs'
                ? 'border-blue-600 text-blue-400 bg-blue-950/40'
                : 'border-gray-600 text-gray-400 hover:border-gray-400 hover:text-white'"
              @click="toggleLogPanel(cfg)"
            >Logs</button>
          </div>
        </div>

        <!-- State panel -->
        <div v-if="openPanel?.id === cfg.id && openPanel.type === 'state'" class="mt-4 border-t border-gray-700 pt-4">
          <StatePanel :bot-config-id="cfg.id" :is-active="cfg.is_active" />
        </div>

        <!-- Log panel -->
        <div v-if="openPanel?.id === cfg.id && openPanel.type === 'logs'" class="mt-4 border-t border-gray-700 pt-4">
          <LogPanel :bot-config-id="cfg.id" :is-active="cfg.is_active" />
        </div>
      </div>
    </div>

    <!-- Form modal -->
    <div v-if="showForm" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div class="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between p-5 border-b border-gray-700">
          <h2 class="text-white font-semibold text-lg">
            {{ editTarget ? 'Modifier le bot' : 'Nouveau bot' }}
          </h2>
          <button class="text-gray-400 hover:text-white text-xl leading-none" @click="closeForm">×</button>
        </div>

        <form class="p-5 space-y-4" @submit.prevent="submitForm">
          <div v-if="formError" class="bg-red-900/50 text-red-300 rounded p-3 text-sm">{{ formError }}</div>

          <!-- Name + Description -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm text-gray-400 mb-1">Nom *</label>
              <input v-model="form.name" required class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500" placeholder="trader_main" />
            </div>
            <div>
              <label class="block text-sm text-gray-400 mb-1">Description</label>
              <input v-model="form.description" class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500" placeholder="Optionnel" />
            </div>
          </div>

          <!-- Wallets -->
          <div>
            <label class="block text-sm text-gray-400 mb-1">Adresse du trader suivi *</label>
            <input v-model="form.master_wallet" required class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-500" placeholder="0x..." />
          </div>
          <div>
            <label class="block text-sm text-gray-400 mb-1">
              Clé privée {{ editTarget ? '(laisser vide pour ne pas modifier)' : '*' }}
            </label>
            <input v-model="form.private_key" :required="!editTarget" type="password" class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-500" placeholder="0x..." />
          </div>
          <div>
            <label class="block text-sm text-gray-400 mb-1">Adresse vault *</label>
            <input v-model="form.vault_address" required class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-500" placeholder="0x..." />
          </div>

          <!-- Network -->
          <div>
            <label class="block text-sm text-gray-400 mb-1">Réseau *</label>
            <select v-model="form.network" class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
              <option value="mainnet">mainnet</option>
              <option value="testnet">testnet</option>
            </select>
          </div>

          <!-- Coin filters -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm text-gray-400 mb-1">Coins autorisés (whitelist)</label>
              <input v-model="allowedCoinsInput" class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500" placeholder="BTC,ETH,SOL" />
              <p class="text-xs text-gray-500 mt-1">Vide = tous les coins</p>
            </div>
            <div>
              <label class="block text-sm text-gray-400 mb-1">Coins exclus (blacklist)</label>
              <input v-model="notAllowedCoinsInput" class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500" placeholder="FARTCOIN,TAO" />
              <p class="text-xs text-gray-500 mt-1">Prioritaire sur la whitelist</p>
            </div>
          </div>

          <!-- Sizing -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm text-gray-400 mb-1">Multiplicateur de ratio</label>
              <input v-model.number="form.user_ratio_multiplier" type="number" step="0.01" min="0.01" max="100" class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
              <p class="text-xs text-gray-500 mt-1">1.0 = même ratio, 0.5 = demi-taille</p>
            </div>
            <div>
              <label class="block text-sm text-gray-400 mb-1">Multiplicateur de levier</label>
              <input v-model.number="form.leverage_multiplier" type="number" step="0.1" min="0.1" max="10" class="w-full bg-gray-800 text-white border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
              <p class="text-xs text-gray-500 mt-1">1.0 = même levier, arrondi à l'entier</p>
            </div>
          </div>

          <!-- Toggles -->
          <div class="space-y-2">
            <p class="text-xs text-gray-500 uppercase tracking-wide">Comportement du reconciler</p>
            <div class="flex flex-wrap gap-6">
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="form.enable_reconciler_downsize" type="checkbox" class="w-4 h-4 accent-blue-600" />
                <span class="text-sm text-gray-300">
                  Réduire les positions si TVL baisse
                  <span class="text-xs text-gray-500 ml-1">(recommandé — évite le sur-levier)</span>
                </span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="form.enable_reconciler_upsize" type="checkbox" class="w-4 h-4 accent-blue-600" />
                <span class="text-sm text-gray-300">
                  Augmenter les positions si TVL monte
                  <span class="text-xs text-gray-500 ml-1">(modifie le prix moyen)</span>
                </span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="form.dry_run" type="checkbox" class="w-4 h-4 accent-orange-500" />
                <span class="text-sm text-gray-300">Mode dry-run</span>
              </label>
            </div>
          </div>

          <div class="flex justify-end gap-3 pt-2">
            <button type="button" class="px-4 py-2 text-sm text-gray-400 hover:text-white" @click="closeForm">Annuler</button>
            <button type="submit" :disabled="loading" class="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded disabled:opacity-50">
              {{ editTarget ? 'Enregistrer' : 'Créer' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Confirm emergency stop modal -->
    <div v-if="confirmEmergencyId !== null" class="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div class="bg-gray-900 border border-red-700 rounded-xl p-6 max-w-sm w-full mx-4">
        <div class="flex items-center gap-2 mb-3">
          <span class="text-red-400 text-xl">⚠</span>
          <p class="text-white font-semibold">Arrêt d'urgence</p>
        </div>
        <p class="text-gray-300 text-sm mb-2">Toutes les positions ouvertes du vault seront <strong class="text-red-400">fermées immédiatement</strong> au prix du marché.</p>
        <p class="text-gray-500 text-xs mb-6">Cette action est irréversible. Les ordres en cours seront annulés avant la fermeture.</p>
        <div class="flex justify-end gap-3">
          <button class="px-4 py-2 text-sm text-gray-400 hover:text-white" @click="confirmEmergencyId = null">Annuler</button>
          <button class="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded font-semibold" @click="confirmEmergencyStop">Fermer les positions</button>
        </div>
      </div>
    </div>

    <!-- Confirm stop modal -->
    <div v-if="confirmStopId !== null" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div class="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-sm w-full mx-4">
        <p class="text-white mb-2">Arrêter ce bot ?</p>
        <p class="text-gray-400 text-sm mb-6">Le process sera arrêté proprement. Les positions ouvertes restent en place.</p>
        <div class="flex justify-end gap-3">
          <button class="px-4 py-2 text-sm text-gray-400 hover:text-white" @click="confirmStopId = null">Annuler</button>
          <button class="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded" @click="confirmStop">Arrêter</button>
        </div>
      </div>
    </div>

    <!-- Confirm delete modal -->
    <div v-if="confirmDeleteId !== null" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div class="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-sm w-full mx-4">
        <p class="text-white mb-4">Supprimer cette configuration ?</p>
        <p class="text-gray-400 text-sm mb-6">Cette action est irréversible.</p>
        <div class="flex justify-end gap-3">
          <button class="px-4 py-2 text-sm text-gray-400 hover:text-white" @click="confirmDeleteId = null">Annuler</button>
          <button class="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded" @click="confirmDelete">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>
