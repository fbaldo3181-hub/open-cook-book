<script setup lang="ts">
import { RouterView, useRoute, useRouter } from 'vue-router'
import { FwbButton, FwbNavbar, FwbNavbarCollapse, FwbNavbarLink, FwbNavbarLogo } from 'flowbite-vue'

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
            Accueil
          </FwbNavbarLink>
        </FwbNavbarCollapse>
      </template>
      <template #right-side>
        <FwbButton color="green" @click="router.push({ name: 'recipe-create' })">Créer une recette</FwbButton>
      </template>
    </FwbNavbar>

    <RouterView />
  </div>
</template>