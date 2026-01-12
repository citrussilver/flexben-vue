// src/stores/dependentTypeStore.js

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import { getDependentTypeAPI } from '@/https/dependent-type-api.js'

export const dependentTypeStore = defineStore('dependentTypeStore', () => {
  const dependentType = ref([])

  const {
    fetchAll: fetchDependentTypeAction,
    isLoading: isDependentTypeLoading,
  } = useCrudWrapper({
    fetchAll: getDependentTypeAPI,
  })

  const fetchDependentType = async () => {
    const res = await fetchDependentTypeAction()

    if (res.success) {
      dependentType.value = res.data.map((item) => ({
        dependent_type_id: item.dependent_type_id,
        dependent_type: item.dependent_type,
        is_active: item.is_active,
      }))
    } else {
      dependentType.value = []
    }
  }

  return {
    dependentType,
    isDependentTypeLoading,
    fetchDependentType,
  }
})
