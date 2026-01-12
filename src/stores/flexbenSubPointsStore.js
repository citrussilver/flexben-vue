import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  readFlexbenSubPointsByFlexbenPointsIdAPI,
  readFlexbenSubPointsByIdAPI,
  createFlexbenSubPointsAPI,
  updateFlexbenSubPointsAPI,
  deleteFlexbenSubPointsAPI,
} from '@/https/flexben-sub-points-api.js'

export const useFlexbenSubPointsStore = defineStore(
  'flexbenSubPointsStore',
  () => {
    const flexbenSubPoints = ref([])

    const {
      fetchOne: fetchFlexbenSubPointsByFlexbenPointsIdAction,
      create,
      update,
      remove,
      isLoading: isfetchFlexbenSubPointsByIdLoading,
    } = useCrudWrapper({
      fetchOne: readFlexbenSubPointsByFlexbenPointsIdAPI,
      create: createFlexbenSubPointsAPI,
      update: updateFlexbenSubPointsAPI,
      delete: deleteFlexbenSubPointsAPI,
    })

    const fetchFlexbenSubPointsByFlexbenPointsId = async (id) => {
      const res = await fetchFlexbenSubPointsByFlexbenPointsIdAction(id)

      flexbenSubPoints.value = res.data ?? []

      return res
    }

    const createFlexbenSubPoints = async (payload) => {
      const res = await create(payload)

      return res
    }

    const updateFlexbenSubPoints = async (id, payload) => {
      const res = await update(id, payload)

      return res
    }

    const removeFlexbenSubPoints = async (id, payload) => {
      const res = await remove(id, payload)

      return res
    }

    return {
      flexbenSubPoints,
      isfetchFlexbenSubPointsByIdLoading,
      fetchFlexbenSubPointsByFlexbenPointsId,
      // fetchFlexbenSubPointsById,
      createFlexbenSubPoints,
      updateFlexbenSubPoints,
      removeFlexbenSubPoints,
    }
  }
)
