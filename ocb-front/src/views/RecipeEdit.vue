<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { FwbAlert, FwbButton, FwbInput, FwbSpinner, FwbTextarea } from 'flowbite-vue'
import { apiService, type Recipe, type RecipeDraft } from '@/services/api.service'

import { useI18n } from 'vue-i18n'

const { t } = useI18n()

// Sans id : saisie d'une nouvelle recette
const props = defineProps<{ id?: string }>()
const router = useRouter()

const loading = ref(Boolean(props.id))
const loadFailed = ref(false)
const saving = ref(false)
const error = ref('')

const emptyIngredient = () => ({ quantity: '', unit: '', name: '' })
const form = reactive({
  title: '',
  preparationTime: '',
  cookingTime: '',
  ingredients: [emptyIngredient()],
  steps: '', // une étape par ligne
})

function fill(recipe: Recipe) {
  form.title = recipe.title
  form.preparationTime = String(recipe.preparationTime ?? '')
  form.cookingTime = String(recipe.cookingTime ?? '')
  form.ingredients = recipe.ingredients.map((i) => ({
    quantity: String(i.quantity ?? ''),
    unit: i.unit?.label ?? '',
    name: i.ingredient.name,
  }))
  form.steps = [...recipe.steps]
    .sort((a, b) => a.position - b.position || a.id - b.id)
    .map((s) => s.text)
    .join('\n')
}

const controller = new AbortController()

onMounted(async () => {
  if (!props.id) return
  try {
    fill(await apiService.getRecipe(props.id, controller.signal))
  } catch {
    // On masque le formulaire : l'enregistrer vide écraserait la recette
    loadFailed.value = true
    error.value = 'errors.loadRecipe'
  } finally {
    loading.value = false
  }
})
onUnmounted(() => controller.abort())

function cancel() {
  router.push(props.id ? { name: 'recipe', params: { id: props.id } } : { name: 'home' })
}

const toNumber = (value: string | number) => {
  const text = String(value).trim().replace(',', '.')
  return text && Number.isFinite(Number(text)) ? Number(text) : null
}

async function save() {
  if (!form.title.trim()) {
    error.value = 'errors.missingTitle'
    return
  }
  const draft: RecipeDraft = {
    title: form.title.trim(),
    preparationTime: toNumber(form.preparationTime),
    cookingTime: toNumber(form.cookingTime),
    ingredients: form.ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({ name: i.name.trim(), unit: i.unit.trim(), quantity: toNumber(i.quantity) })),
    steps: form.steps
      .split('\n')
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text, position) => ({ position, text })),
  }
  saving.value = true
  error.value = ''
  try {
    const { id } = props.id
      ? await apiService.updateRecipe(props.id, draft)
      : await apiService.createRecipe(draft)
    await router.replace({ name: 'recipe', params: { id } })
  } catch {
    error.value = 'errors.save'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 py-8">
    <h1 class="mb-6 text-3xl font-bold">{{ t(id ? 'edit.title' : 'create.title') }}</h1>

    <FwbAlert v-if="error" type="danger" class="mb-6">{{ t(error) }}</FwbAlert>

    <div v-if="loading" class="flex justify-center py-16">
      <FwbSpinner size="10" color="green" />
    </div>

    <form v-else-if="!loadFailed" class="space-y-5" @submit.prevent="save">
      <fieldset class="space-y-5" :disabled="saving">
        <FwbInput v-model="form.title" :label="t('edit.name')" required />
        <div class="grid gap-4 sm:grid-cols-2">
          <FwbInput v-model="form.preparationTime" type="number" :label="t('edit.preparationTime')" />
          <FwbInput v-model="form.cookingTime" type="number" :label="t('edit.cookingTime')" />
        </div>

        <div class="space-y-2">
          <h2 class="text-xl font-semibold">{{ t('edit.ingredients') }}</h2>
          <div
            v-for="(item, index) in form.ingredients"
            :key="index"
            class="grid grid-cols-[5rem_7rem_1fr_auto] items-center gap-2"
          >
            <FwbInput v-model="item.quantity" :aria-label="t('edit.quantity')" :placeholder="t('edit.qty')" />
            <FwbInput v-model="item.unit" :aria-label="t('edit.unit')" :placeholder="t('edit.unit')" />
            <FwbInput v-model="item.name" :aria-label="t('edit.ingredient')" :placeholder="t('edit.ingredient')" />
            <button
              type="button"
              class="px-2 text-red-600"
              :aria-label="t('edit.removeIngredient')"
              @click="form.ingredients.splice(index, 1)"
            >
              ✕
            </button>
          </div>
          <FwbButton type="button" color="alternative" @click="form.ingredients.push(emptyIngredient())">
            {{ t('edit.addIngredient') }}
          </FwbButton>
        </div>

        <FwbTextarea v-model="form.steps" :rows="8" :label="t('edit.steps')" />
        <FwbButton type="submit" color="green">{{ t('edit.save') }}</FwbButton>
        <FwbButton type="button" color="alternative" class="ml-3" @click="cancel">{{ t('edit.cancel') }}</FwbButton>
      </fieldset>
    </form>
  </main>
</template>
