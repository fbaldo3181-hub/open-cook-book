<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { FwbAlert, FwbFileInput, FwbSpinner } from 'flowbite-vue'
import { apiService } from '@/services/api.service'

const MAX_SIZE = 5 * 1024 * 1024
const router = useRouter()

const sending = ref(false)
const error = ref('')
const controller = new AbortController()

async function send(file: File | File[] | null) {
  let mainFile: File
  if (!file || sending.value) return
  if (Array.isArray(file) && file.length > 0) mainFile = file[0]!
  else mainFile = file as File
  if (!mainFile.type.startsWith('image/') || mainFile.size > MAX_SIZE) {
    error.value = 'Choisissez une image de 5 Mo maximum.'
    return
  }
  sending.value = true
  error.value = ''
  try {
    const { id } = await apiService.importFromImage(mainFile, controller.signal)
    await router.replace({ name: 'recipe', params: { id } })
  } catch {
    if (!controller.signal.aborted) error.value = 'La création a échoué. Réessayez.'
  } finally {
    sending.value = false
  }
}

// Permet de coller une capture avec Ctrl+V / Cmd+V
function onPaste(event: ClipboardEvent) {
  const image = [...(event.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
  if (image) send(image)
}

onMounted(() => window.addEventListener('paste', onPaste))
onUnmounted(() => {
  window.removeEventListener('paste', onPaste)
  controller.abort()
})
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-4 px-4 py-8">
    <h1 class="text-3xl font-bold">Nouvelle recette</h1>

    <FwbAlert v-if="error" type="danger">{{ error }}</FwbAlert>

    <div v-if="sending" class="flex flex-col items-center gap-3 py-16" role="status">
      <FwbSpinner size="10" color="green" />
      <p>Lecture de la capture et création de la recette…</p>
    </div>

    <template v-else>
      <FwbFileInput dropzone accept="image/*" @update:model-value="send" />
      <p class="text-sm text-gray-500">
        Déposez, choisissez ou collez (Ctrl+V) une capture d’écran. 5 Mo maximum.
      </p>
      <RouterLink :to="{ name: 'recipe-new-manual' }" class="text-green-600 underline">
        Saisir la recette à la main
      </RouterLink>
    </template>
  </main>
</template>