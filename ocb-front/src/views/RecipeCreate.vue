<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { FwbAlert, FwbFileInput, FwbSpinner } from 'flowbite-vue'
import { apiService } from '@/services/api.service'
import { readRecipe } from '@/services/ocr.service'

import { useI18n } from 'vue-i18n'
const { locale } = useI18n()

const { t } = useI18n()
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
    error.value = 'errors.imageSize'
    return
  }
  sending.value = true
  error.value = ''
  try {
    console.log('Sending file for OCR... ', locale.value)
    const draft = await readRecipe(mainFile, locale.value)
    const { id } = await apiService.createRecipe(draft)
    await router.replace({ name: 'recipe', params: { id } })
  } catch {
    if (!controller.signal.aborted) error.value = 'errors.create'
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
    <h1 class="text-3xl font-bold">{{ t('create.title') }}</h1>

    <FwbAlert v-if="error" type="danger">{{ t(error) }}</FwbAlert>

    <div v-if="sending" class="flex flex-col items-center gap-3 py-16" role="status">
      <FwbSpinner size="10" color="green" />
      <p>{{ t('create.reading') }}</p>
    </div>

    <template v-else>
      <FwbFileInput dropzone accept="image/*" @update:model-value="send">
        <template #dropzonePlaceholder>
          <span class="font-semibold">{{ t('create.click') }}</span>
          {{ t('create.drag') }}
        </template>
      </FwbFileInput>
      <p class="text-sm text-gray-500">
        {{ t('create.instructions') }}
      </p>
      <RouterLink :to="{ name: 'recipe-new-manual' }" class="text-green-600 underline">
        {{ t('create.manual') }}
      </RouterLink>
    </template>
  </main>
</template>