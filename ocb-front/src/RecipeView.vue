<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { FwbAlert, FwbBadge, FwbButton, FwbSpinner } from 'flowbite-vue'
import { apiService, photoUrl, type Recipe, type RecipeIngredient } from '@/services/api.service'

const props = defineProps<{ id: number | string }>()

const recipe = ref<Recipe | null>(null)
const loading = ref(true)
const error = ref('')
const selected = ref(0)
const fileInput = ref<HTMLInputElement>()
const uploading = ref(false)
const uploadError = ref('')

const MAX_SIZE = 5 * 1024 * 1024

async function addPhotos(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = '' // permet de resélectionner le même fichier
  if (!files.length || !recipe.value) return
  if (files.some((f) => !f.type.startsWith('image/') || f.size > MAX_SIZE)) {
    uploadError.value = 'Choisissez des images de 5 Mo maximum.'
    return
  }

  const id = recipe.value.id
  uploading.value = true
  uploadError.value = ''
  try {
    // Une requête par photo, pour rester sous la limite de nginx
    for (const file of files) {
      const updated = await apiService.addPhoto(id, file)
      if (recipe.value?.id !== id) return // on a changé de recette
      recipe.value = updated
    }
  } catch {
    uploadError.value = 'L’ajout de la photo a échoué.'
  } finally {
    uploading.value = false
  }
}

const mainPhoto = computed(() => recipe.value?.photos?.[selected.value])
const steps = computed(() =>
  [...(recipe.value?.steps ?? [])].sort((a, b) => a.position - b.position || a.id - b.id),
)
const times = computed(() => {
  const prep = recipe.value?.preparationTime ?? 0
  const cook = recipe.value?.cookingTime ?? 0
  return [
    { label: 'Préparation', value: prep },
    { label: 'Cuisson', value: cook },
    { label: 'Total', value: prep + cook },
  ]
})

function duration(minutes: number) {
  if (minutes < 60) return `${minutes} min`
  const rest = minutes % 60
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`
}

/** « 1 pincée de sel », « 3 cuisses de poulet » */
function ingredientText({ quantity, unit, ingredient }: RecipeIngredient) {
  const amount = quantity.toLocaleString('fr-FR')
  if (!unit?.slug) return `${amount} ${ingredient.name}`
  const de = /^[aàâeéèêiîoôuûh]/i.test(ingredient.name) ? 'd’' : 'de '
  return `${amount} ${unit.slug} ${de}${ingredient.name}`
}

watch(
  () => props.id,
  async (id, _previous, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    error.value = ''
    recipe.value = null
    selected.value = 0
    try {
      recipe.value = await apiService.getRecipe(id, controller.signal)
    } catch {
      if (!controller.signal.aborted) error.value = 'Impossible de charger cette recette.'
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  },
  { immediate: true },
)
</script>

<template>
  <div>
    <main class="mx-auto max-w-5xl px-4 py-8">
      <FwbButton color="alternative" class="mb-6" @click="$router.push('/')">
        Retour à l’accueil
      </FwbButton>

      <div v-if="loading" class="flex justify-center py-16">
        <FwbSpinner size="10" color="green" />
      </div>

      <FwbAlert v-else-if="error" type="danger">{{ error }}</FwbAlert>

      <article v-else-if="recipe">
        <figure v-if="mainPhoto" class="mb-6">
          <img
            :src="photoUrl(mainPhoto)"
            :alt="recipe.title"
            style="object-fit: scale-down;"
            class="h-64 w-full rounded-xl object-cover sm:h-96"
          />
          <div v-if="recipe.photos.length > 1" class="mt-3 flex gap-3 overflow-x-auto p-1">
            <button
              v-for="(photo, index) in recipe.photos"
              :key="photo.id"
              type="button"
              class="shrink-0 overflow-hidden rounded-lg border-2"
              :class="index === selected ? 'border-green-600' : 'border-transparent'"
              :aria-label="`Afficher la photo ${index + 1}`"
              :aria-pressed="index === selected"
              @click="selected = index"
            >
              <img :src="photoUrl(photo)" alt="" class="h-20 w-28 object-cover" />
            </button>
          </div>
        </figure>

        <header class="mb-8 border-b border-gray-200 pb-6 dark:border-gray-700">
          <div class="flex flex-wrap items-center gap-3">
            <h1 class="text-3xl font-bold sm:text-4xl">{{ recipe.title }}</h1>
            <RouterLink
              :to="{ name: 'recipe-edit', params: { id: recipe.id } }"
              class="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-green-600 dark:hover:bg-gray-800"
              aria-label="Modifier la recette"
              title="Modifier la recette"
            >
              <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
              </svg>
            </RouterLink>
            <button
              type="button"
              class="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-green-600 disabled:opacity-50 dark:hover:bg-gray-800"
              aria-label="Ajouter une photo"
              title="Ajouter une photo"
              :disabled="uploading"
              @click="fileInput?.click()"
            >
              <FwbSpinner v-if="uploading" size="6" color="green" />
              <svg v-else class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
            </button>
            <input ref="fileInput" type="file" accept="image/*" multiple class="hidden" @change="addPhotos" />
            <FwbBadge v-if="recipe.difficulty !== null" type="green">
              Difficulté : {{ recipe.difficulty }}
            </FwbBadge>
          </div>
          <FwbAlert v-if="uploadError" type="danger" class="mt-4">{{ uploadError }}</FwbAlert>
          <dl class="mt-4 flex flex-wrap gap-x-10 gap-y-3">
            <div v-for="time in times" :key="time.label">
              <dt class="text-sm text-gray-500 dark:text-gray-400">{{ time.label }}</dt>
              <dd class="text-xl font-semibold">{{ duration(time.value) }}</dd>
            </div>
          </dl>
        </header>

        <div class="grid gap-10 md:grid-cols-[1fr_2fr]">
          <section>
            <h2 class="mb-4 text-xl font-semibold">Ingrédients</h2>
            <ul v-if="recipe.ingredients.length" class="divide-y divide-gray-200 dark:divide-gray-700">
              <li v-for="item in recipe.ingredients" :key="item.id" class="py-2">
                {{ ingredientText(item) }}
              </li>
            </ul>
            <p v-else class="text-gray-500">Aucun ingrédient renseigné.</p>
          </section>

          <section>
            <h2 class="mb-4 text-xl font-semibold">Préparation</h2>
            <ol v-if="steps.length" class="list-decimal space-y-4 pl-6 marker:font-bold marker:text-green-600">
              <li v-for="step in steps" :key="step.id" class="pl-2 leading-relaxed">
                {{ step.text }}
              </li>
            </ol>
            <p v-else class="text-gray-500">Aucune étape renseignée.</p>
          </section>
        </div>
      </article>
    </main>
  </div>
</template>