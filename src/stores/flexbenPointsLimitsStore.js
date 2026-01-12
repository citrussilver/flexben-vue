import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'

import {
  readAllFlexbenPointsLimitsAPI,
  readFlexbenPointsLimitsLookupAPI,
  createFlexbenPointsLimitAPI,
  updateFlexbenPointsLimitAPI,
  deleteFlexbenPointsLimitAPI,
} from '@/https/flexben-points-limits-api.js'

export const useFlexbenPointsLimitsStore = defineStore(
  'flexbenPointsLimitsStore',
  () => {
    const flexbenPointsLimits = ref([])
    const flexbenPointsLimitsLookup = ref([])
    const flexbenPointsLimitsLookupMapped = ref([])

    const {
      fetchAll: readAllFlexbenPointsLimitsAction,
      isLoading: isReadAllFlexbenPointsLimitsLoading,
    } = useCrudWrapper({
      fetchAll: readAllFlexbenPointsLimitsAPI,
    })

    const fetchAllFlexbenPointsLimits = async () => {
      const res = await readAllFlexbenPointsLimitsAction()
      flexbenPointsLimits.value = res.data
      return res
    }

    const {
      postApi: readFlexbenPointsLimitsLookupAction,
      isLoading: isReadFlexbenPointsLimitsLookupLoading,
    } = useGenericWrapper(readFlexbenPointsLimitsLookupAPI)

    const fetchFlexbenPointsLimitsLookup = async (payload) => {
      const res = await readFlexbenPointsLimitsLookupAction(payload)

      flexbenPointsLimitsLookup.value = res?.data?.data

      flexbenPointsLimitsLookupMapped.value = res?.data?.data
        // TODO include filter here
        .map((item) => ({
          flexben_points_limitation_id: item.flexben_points_limitation_id,
          benefits_group_id: item.benefits_group_id,
          benefits_group: item.benefits_group,
          flexben_points_id: item.flexben_points_id,
          flexben_points_description: item.flexben_points_description,
          points: item.points,
        }))

      return res
    }

    const {
      create: createFlexbenPointsLimitsAction,
      update: updateFlexbenPointsLimitsAction,
      remove: removeFlexbenPointsLimitsAction,
    } = useCrudWrapper({
      create: createFlexbenPointsLimitAPI,
      update: updateFlexbenPointsLimitAPI,
      delete: deleteFlexbenPointsLimitAPI,
    })

    const createFlexbenPointsLimits = async (payload) => {
      const res = await createFlexbenPointsLimitsAction(payload)
      return res
    }

    const updateFlexbenPointsLimits = async (id, payload) => {
      const res = await updateFlexbenPointsLimitsAction(id, payload)

      return res
    }

    const removeFlexbenPointsLimits = async (id) => {
      const res = await removeFlexbenPointsLimitsAction(id)

      return res
    }

    return {
      flexbenPointsLimits,
      flexbenPointsLimitsLookup,
      flexbenPointsLimitsLookupMapped,
      isReadAllFlexbenPointsLimitsLoading,
      fetchAllFlexbenPointsLimits,
      isReadFlexbenPointsLimitsLookupLoading,
      fetchFlexbenPointsLimitsLookup,
      createFlexbenPointsLimits,
      updateFlexbenPointsLimits,
      removeFlexbenPointsLimits,
    }
  }
)
