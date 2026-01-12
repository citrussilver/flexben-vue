import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  readFlexbenPointsByIdAPI,
  createFlexbenPointsAPI,
  updateFlexbenPointsAPI,
  deleteFlexbenPointsAPI,
} from '@/https/flexben-points-api.js'

export const useFlexbenPointsStore = defineStore('flexbenPointsStore', () => {
  const flexbenPoints = ref([])

  const {
    fetchOne: fetchFlexbenPointsByIdAction,
    create,
    update,
    remove: deleteFlexbenPointsAction,
    isLoading: isfetchFlexbenPointsByIdLoading,
  } = useCrudWrapper({
    fetchOne: readFlexbenPointsByIdAPI,
    create: createFlexbenPointsAPI,
    update: updateFlexbenPointsAPI,
    delete: deleteFlexbenPointsAPI,
  })

  const fetchFlexbenPointsById = async (id) => {
    const res = await fetchFlexbenPointsByIdAction(id)

    return res
  }

  const createFlexbenPoints = async (payload) => {
    const res = await create(payload)

    return res
  }

  const updateFlexbenPoints = async (id, payload) => {
    const res = await update(id, payload)

    return res
  }

  const deleteFlexbenPoints = async (id, payload) => {
    const res = await deleteFlexbenPointsAction(id, payload)

    return res
  }

  return {
    flexbenPoints,
    isfetchFlexbenPointsByIdLoading,
    fetchFlexbenPointsById,
    createFlexbenPoints,
    updateFlexbenPoints,
    deleteFlexbenPoints,
  }
})
