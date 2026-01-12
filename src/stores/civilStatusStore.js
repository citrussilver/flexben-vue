// src/stores/civilStatusStore.js

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  getCivilStatusAPI,
  getCivilStatusByIdAPI,
  createCivilStatusAPI,
  updateCivilStatusAPI,
  deleteCivilStatusAPI,
} from '@/https/civil-status-api.js'

export const civilStatusStore = defineStore('civilStatusStore', () => {
  const civilStatus = ref([])

  const {
    fetchAll: fetchCivilStatusAction,
    fetchOne: fetchCivilStatusByIdAction,
    create: createCivilStatusAction,
    update: updateCivilStatusAction,
    remove: deleteCivilStatusAction,
    isLoading: isCivilStatusLoading,
  } = useCrudWrapper({
    fetchAll: getCivilStatusAPI,
    fetchOne: getCivilStatusByIdAPI,
    create: createCivilStatusAPI,
    update: updateCivilStatusAPI,
    delete: deleteCivilStatusAPI,
  })

  const fetchCivilStatus = async () => {
    const res = await fetchCivilStatusAction()

    if (res.success) {
      civilStatus.value = res.data.map((item) => ({
        id: item.id,
        civil_status: item.civil_status,
        is_active: item.is_active,
      }))
    } else {
      civilStatus.value = []
    }
  }

  return {
    civilStatus,
    isCivilStatusLoading,
    fetchCivilStatus,
    fetchCivilStatusByIdAction,
    createCivilStatusAction,
    updateCivilStatusAction,
    deleteCivilStatusAction,
  }
})
