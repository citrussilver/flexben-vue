<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
import Tabs from '@/flowbite/Tabs.vue'
import 'flowbite'
import { getSysModulesAPI } from '@/https/sys-api.js'
import ReportsTable from '@/components/Tables/ReportsTable.vue'

const tabItems = ref([])
const currentTabName = ref('')

import { useRoute, useRouter } from 'vue-router'
const route = useRoute()
const router = useRouter()

const loadModules = async () => {
  try {
    const response = await getSysModulesAPI()

    const modules = response.data?.data || response.data

    if (Array.isArray(modules)) {
      const category = modules.find(
        (Report) => String(Report.module_category_id) === '5'
      )

      if (category?.sub_modules?.length) {
        tabItems.value = category.sub_modules.map((sub) => ({
          id: sub.path.split('/').pop(),
          label: sub.sub_module,
        }))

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

const switchToTab = (tabId) => {
  currentTabName.value = tabId

  setTimeout(() => {
    if (route.name === 'reports' && route.query.tab) {
      router.replace({
        name: 'reports',
        query: {},
      })
    }
  }, 500)
}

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
  if (route.name === 'reports' && route.query.tab) {
    window.history.replaceState({}, '', window.location.pathname)
  }
})
</script>

<template>
  <ComponentsLayout>
    <Tabs :tabItems="tabItems" v-model="currentTabName">
      <template #generate-reports>
        <ReportsTable />
      </template>
    </Tabs>
  </ComponentsLayout>
</template>
