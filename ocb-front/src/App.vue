<script setup lang="ts">
import { RouterView, useRoute, useRouter } from 'vue-router'
import { FwbButton, FwbNavbar, FwbNavbarCollapse, FwbNavbarLink, FwbNavbarLogo } from 'flowbite-vue'

import { useI18n } from 'vue-i18n'
import { LOCALES, setLocale, type Locale } from '@/i18n'

const { t, locale } = useI18n()

function changeLocale(event: Event) {
  setLocale((event.target as HTMLSelectElement).value as Locale)
}

const route = useRoute()
const router = useRouter()
</script>

<template>
  <div class="min-h-screen bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">
    <FwbNavbar class="border-b border-gray-200 dark:border-gray-700">
      <template #logo>
        <FwbNavbarLogo alt="Open Cook Book logo" image-url="/logo.svg" link="#">
          Open Cook Book
        </FwbNavbarLogo>
      </template>
      <template #default="{ isShowMenu }">
        <FwbNavbarCollapse :is-show-menu="isShowMenu">
          <FwbNavbarLink
            component="router-link"
            link-attr="to"
            link="/"
            :is-active="route.name === 'home'"
          >
            {{ t('nav.home') }}
          </FwbNavbarLink>
        </FwbNavbarCollapse>
      </template>
      <template #right-side>
        <div class="flex items-center gap-3">
          <select
            :value="locale"
            :aria-label="t('nav.language')"
            class="rounded-lg border-gray-300 bg-white py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
            @change="changeLocale"
          >
            <option v-for="(name, code) in LOCALES" :key="code" :value="code">{{ name }}</option>
          </select>
          <FwbButton color="green" @click="router.push({ name: 'recipe-create' })">
            {{ t('nav.newRecipe') }}
          </FwbButton>
        </div>
      </template>
    </FwbNavbar>

    <RouterView />
  </div>
</template>