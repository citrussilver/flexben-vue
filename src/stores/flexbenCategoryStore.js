// src\stores\flexbenCategoryStore.js

import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  getFlexbenCategoryAPI,
  readActiveFlexbenCategoryAPI,
  getFlexbenCategoryByIdAPI,
  createFlexbenCategoryAPI,
  updateFlexbenCategoryAPI,
  deleteFlexbenCategoryAPI,
} from '@/https/flexben-category-api.js'

export const useFlexbenCategoryStore = defineStore(
  'flexbenCategoryStore',
  () => {
    const activeFlexbenCategories = ref([])
    const flexbenCategory = ref([])

    const {
      fetchAll: readActiveFlexbenCategory,
      fetchOne: fetchFlexbenCategoryById,
      create: createFlexbenCategory,
      update: updateFlexbenCategory,
      remove: deleteFlexbenCategory,
      isLoading: isReadActiveFlexbenCategoryLoading,
    } = useCrudWrapper({
      fetchAll: readActiveFlexbenCategoryAPI,
      fetchOne: getFlexbenCategoryByIdAPI,
      create: createFlexbenCategoryAPI,
      update: updateFlexbenCategoryAPI,
      delete: deleteFlexbenCategoryAPI,
    })

    const {
      fetchAll: fetchFlexbenCategoryData,
      isLoading: isFlexbenCategoryLoading,
    } = useCrudWrapper({
      fetchAll: getFlexbenCategoryAPI,
    })

    const fetchActiveFlexbenCategory = async () => {
      const res = await readActiveFlexbenCategory()

      activeFlexbenCategories.value = res.data

      return res
    }

    const fetchFlexbenCategory = async () => {
      const res = await fetchFlexbenCategoryData()

      if (res.success) {
        flexbenCategory.value = res.data.map((item) => ({
          flexben_category_id: item.flexben_category_id,
          category_code: item.category_code,
          description: item.description,
          is_active: item.is_active,
        }))
      } else {
        flexbenCategory.value = []
      }
    }

    return {
      flexbenCategory,
      isFlexbenCategoryLoading,
      activeFlexbenCategories,
      fetchFlexbenCategory,
      fetchFlexbenCategoryById,
      createFlexbenCategory,
      updateFlexbenCategory,
      deleteFlexbenCategory,
      isReadActiveFlexbenCategoryLoading,
      fetchActiveFlexbenCategory,
    }
  }
)
