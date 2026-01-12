<script setup>
import {
  ref,
  watch,
  onMounted,
  onBeforeUnmount,
  defineAsyncComponent,
} from 'vue'
import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
import Tabs from '@/flowbite/Tabs.vue'
import 'flowbite'
import { getSysModulesAPI } from '@/https/sys-api.js'
import appConstants from '@/constants/index.js'
import BenefitsEnrollmentForm from '@/components/Forms/BenefitEnrollmentForms/BenefitsEnrollmentForm.vue'

// Dynamic import for code splitting
const EnrolledDependendentsTable = defineAsyncComponent(
  () => import('@/components/Tables/EnrolledDependentsTable.vue')
)

const tabItems = ref([])
const currentTabName = ref('')
const selectedRate = ref(1) // 1 = Default Points, 2 = Life Insurance

import { useRoute, useRouter } from 'vue-router'
const route = useRoute()
const router = useRouter()

// TODO: for change, removal if endpoint is already active
const isUserAdmin = ref(true)

const loadModules = async () => {
  try {
    const response = await getSysModulesAPI()

    const modules = response.data?.data || response.data

    // TEST EMPLOYEE ROUTES
    const testEmployeeModules = appConstants.TEST_EMPLOYEE_ROUTES

    if (Array.isArray(testEmployeeModules)) {
      const category = testEmployeeModules.find(
        (Maintenance) =>
          Maintenance.module_category_id ===
          String(
            appConstants.TEST_EMPLOYEE_MENU_INDEXES.benefitsEnrollmentForms.id
          )
      )

      if (category?.sub_modules?.length) {
        tabItems.value = category.sub_modules.map((sub) => ({
          id: sub.path.split('/').pop(),
          label: sub.sub_module,
        }))

        // Core logic for redirecting to a different tab from a Modal
        // Set initial tab from URL or default
        const tabFromUrl = route.query.tab
        const availableTabIds = tabItems.value.map((tab) => tab.id)

        if (tabFromUrl && availableTabIds.includes(tabFromUrl)) {
          currentTabName.value = tabFromUrl
        } else {
          currentTabName.value = tabItems.value[0].id
        }
      }
    }
  } catch (err) {
    // Failed to load sys-modules
  }
}

// Core function to switch from Modal to a different tab
const switchToTab = (tabId) => {
  currentTabName.value = tabId

  // Always clean the URL after a short delay to ensure tab switching works
  setTimeout(() => {
    if (route.name === 'flexben-benefit-forms' && route.query.tab) {
      router.replace({
        name: 'flexben-benefit-forms',
        query: {},
      })
    }
  }, 500) // Give enough time for the tab to fully switch
}

// Watch for route query changes and update the active tab
watch(
  () => route.query.tab,
  (newTab, oldTab) => {
    if (newTab) {
      switchToTab(newTab)
    }
  },
  { immediate: true }
)

onMounted(loadModules)

onBeforeUnmount(() => {
  // Only clear if we're still on the forms route and have query params
  if (route.name === 'flexben-benefit-forms' && route.query.tab) {
    // Use replaceState to clean the URL without triggering navigation
    window.history.replaceState(
      {},
      '',
      window.location.pathname // This removes query params
    )
  }
})
</script>
<template>
  <ComponentsLayout>
    <Tabs :tabItems="tabItems" v-model="currentTabName" class="!p-0">
      <!-- <BenefitsEnrollmentForm/> -->
      <template #benefits-enrollment-form>
        <BenefitsEnrollmentForm />
      </template>

      <template #enrolled-dependents>
        <EnrolledDependendentsTable />
      </template>
    </Tabs>
  </ComponentsLayout>
</template>
<style></style>
