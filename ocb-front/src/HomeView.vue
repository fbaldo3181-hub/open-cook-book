<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  FwbAlert,
  FwbCard,
  FwbInput,
  FwbSpinner,
} from 'flowbite-vue'
import { apiService, photoUrl, type Recipe } from '@/services/api.service'

const count = ref<number | null>(null)
const latest = ref<Recipe[]>([])
const results = ref<Recipe[]>([])
const query = ref('')
const loading = ref(true)
const searching = ref(false)
const error = ref('')

const isSearching = computed(() => query.value.trim().length > 0)
const recipes = computed(() => (isSearching.value ? results.value : latest.value))
const busy = computed(() => (isSearching.value ? searching.value : loading.value))

async function loadHome() {
  loading.value = true
  error.value = ''
  try {
    const { data, total } = await apiService.getRecipes()
    count.value = total
    // Si l'API pagine, demandez-lui plutôt un tri par date côté serveur
    latest.value = [...data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3)
  } catch {
    error.value = 'Impossible de charger les recettes. Vérifiez que l’API est démarrée.'
  } finally {
    loading.value = false
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
let controller: AbortController | undefined

function cancelSearch() {
  clearTimeout(timer)
  controller?.abort()
}

watch(query, (value) => {
  cancelSearch()
  error.value = ''
  results.value = []
  const term = value.trim()
  searching.value = term.length > 0
  if (!term) return

  timer = setTimeout(async () => {
    const current = new AbortController()
    controller = current
    try {
      const found = await apiService.searchRecipes(term, current.signal)
      if (!current.signal.aborted) results.value = found
    } catch {
      if (!current.signal.aborted) error.value = 'La recherche a échoué. Réessayez.'
    } finally {
      if (!current.signal.aborted) searching.value = false
    }
  }, 300)
})

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

onMounted(loadHome)
onUnmounted(cancelSearch)
</script>

<template>
  <div>
    <header class="bg-green-50 px-4 py-12 dark:bg-green-950">
      <div class="mx-auto max-w-3xl">
        <h1 class="text-3xl font-bold sm:text-4xl">Qu’est-ce qu’on cuisine ?</h1>
        <p class="mb-6 mt-2 text-lg text-gray-600 dark:text-gray-300" aria-live="polite">
          <template v-if="count !== null">
            <strong class="text-green-700 dark:text-green-400">{{ count }}</strong>
            {{ count > 1 ? 'recettes enregistrées' : 'recette enregistrée' }}
          </template>
          <template v-else>Votre carnet de recettes</template>
        </p>
        <FwbInput
          v-model="query"
          type="search"
          size="lg"
          aria-label="Rechercher une recette"
          placeholder="Rechercher une recette"
        />
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-4 py-10">
      <h2 class="mb-6 text-xl font-semibold">
        {{ isSearching ? 'Résultats de la recherche' : 'Dernières recettes ajoutées' }}
      </h2>

      <FwbAlert v-if="error" type="danger" class="mb-6">
        {{ error }}
        <button v-if="!isSearching" class="ml-2 font-semibold underline" @click="loadHome">
          Réessayer
        </button>
      </FwbAlert>

      <div v-if="busy" class="flex justify-center py-8">
        <FwbSpinner size="10" color="green" />
      </div>

      <ul v-else-if="recipes.length" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="recipe in recipes" :key="recipe.id">
          <FwbCard class="h-full overflow-hidden">
            <img
              v-if="recipe.photos?.[0]"
              :src="photoUrl(recipe.photos[0])"
              :alt="recipe.title"
              class="h-44 w-full object-cover"
              loading="lazy"
            />
            <div class="p-5">
              <h3 class="text-lg font-semibold">
                <RouterLink :to="`/recipes/${recipe.id}`" class="hover:underline">
                  {{ recipe.title }}
                </RouterLink>
              </h3>
              <p class="mt-3 text-sm text-gray-500 dark:text-gray-400">
                Ajoutée le {{ formatDate(recipe.createdAt) }}
              </p>
            </div>
          </FwbCard>
        </li>
      </ul>

      <p v-else-if="!error" class="text-gray-600 dark:text-gray-300">
        {{
          isSearching
            ? 'Aucune recette ne correspond. Essayez un autre mot.'
            : 'Aucune recette pour l’instant. Créez la première avec le bouton en haut.'
        }}
      </p>
    </main>
  </div>
</template>