// * useModules.js (composable) - Reusable composable for loading and managing system modules
// * Made stoic by Lan Nachor 😹
// * Oct. 20, 2025
// Usage example:
// const { modules, isLoading, error, loadModules, getModules, getModuleByPath, hasModules } = useModules()
//
// await loadModules() // Load modules from API
// const allModules = getModules() // Get all loaded modules
// const specificModule = getModuleByPath('dashboard') // Get module by path
// const hasAnyModules = hasModules() // Check if any modules are loaded

import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useSysStore } from '@/stores/systemStore'
// const { userPermittedMenus } = storeToRefs(sysStore)

export const useModules = () => {
  const sysStore = useSysStore()
  const modules = ref([])
  const isLoading = ref(false)
  const error = ref(null)
  const router = useRouter()

  const loadModules = async () => {
    try {
      isLoading.value = true
      error.value = null

      const response = await sysStore.fetchSysModules()

      let modulesData = response.data?.data || response.data || []

      // The API returns an object for employees and an array for admins.
      // We need to ensure we're always working with an array.
      if (typeof modulesData === 'object' && !Array.isArray(modulesData)) {
        modulesData = Object.values(modulesData)
      }

      const cleanModules = modulesData.filter(Boolean)

      const existingRouteNames = new Set(
        router.getRoutes().map((route) => route.name)
      )

      modules.value = cleanModules.filter((module) =>
        existingRouteNames.has(module.path)
      )
    } catch (err) {
      error.value = err
      modules.value = []
    } finally {
      isLoading.value = false
    }
  }

  const getModules = () => {
    return modules.value
  }

  const getModuleByPath = (path) => {
    return modules.value.find((module) => module.path === path)
  }

  const hasModules = () => {
    return modules.value.length > 0
  }

  return {
    modules,
    isLoading,
    error,
    loadModules,
    getModules,
    getModuleByPath,
    hasModules,
  }
}
