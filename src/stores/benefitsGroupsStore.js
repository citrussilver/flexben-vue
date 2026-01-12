import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'

import {
  readAllBenefitsGroupsAPI,
  readBenefitGroupByIdAPI,
  createBenefitGroupAPI,
  updateBenefitGroupAPI,
  deleteBenefitGroupAPI,
  calculateBenefitGroupPointsAPI,
  readAllowedRelationshipsByIdAPI,
  getLastFormPlacementAPI,
} from '@/https/benefits-groups-api.js'

export const useBenefitsGroupsStore = defineStore('benefitsGroupsStore', () => {
  const benefitGroups = ref([])
  const benefitGroupsMappedFields = ref([])
  const allowedRelationshipsChoices = ref([])
  const dependentTypesArray = ref([1, 2]) // primary and secondary dependent
  const isPopulatingRelationshipsLoading = ref(false)

  const {
    fetchAll: readAllBenefitsGroupsAction,
    fetchOne: readBenefitGroupByIdAction,
    isLoading: isReadAllBenefitsGroupsLoading,
    isLoading: isReadBenefitGroupByIdLoading,
  } = useCrudWrapper({
    fetchAll: readAllBenefitsGroupsAPI,
    fetchOne: readBenefitGroupByIdAPI,
  })

  const {
    create: createBenefitGroupAction,
    update: updateBenefitGroupAction,
    remove: deleteBenefitGroupAction,
    isLoading: isCreateBenefitGroupLoading,
  } = useCrudWrapper({
    create: createBenefitGroupAPI,
    update: updateBenefitGroupAPI,
    delete: deleteBenefitGroupAPI,
  })

  const {
    postApi: calculateBenefitGroupPointsAction,
    isLoading: isCalculateBenefitGroupPointsLoading,
  } = useGenericWrapper(calculateBenefitGroupPointsAPI)

  const {
    fetchOne: readAllowedRelationshipsByIdAction,
    isLoading: isReadAllowedRelationshipsByIdLoading,
  } = useCrudWrapper({ fetchOne: readAllowedRelationshipsByIdAPI })

  const {
    fetchOne: getLastFormPlacementAction,
    isLoading: isGetLastFormPlacementLoading,
  } = useCrudWrapper({ fetchOne: getLastFormPlacementAPI })

  const fetchAllBenefitsGroups = async () => {
    const res = await readAllBenefitsGroupsAction()

    benefitGroupsMappedFields.value = res.data.map((item) => ({
      id: item.benefits_group_id,
      benefits_code: item.benefits_code,
      benefits_group: item.benefits_group,
      is_active: item.is_active,
      is_hmo_employee: item.is_hmo_employee,
    }))

    benefitGroups.value = res.data

    return res
  }

  const fetchBenefitGroupById = async (id) => {
    const res = await readBenefitGroupByIdAction(id)

    // check if this needs a new store variable

    return res
  }

  const createBenefitGroup = async (payload) => {
    const res = await createBenefitGroupAction(payload)
    return res
  }

  const updateBenefitGroup = async (id, row) => {
    const res = await updateBenefitGroupAction(id, row)
    return res
  }

  const removeBenefitGroup = async (id) => {
    const res = await deleteBenefitGroupAction(id)

    return res
  }

  const calculateBenefitGroupPoints = async (payload) => {
    const res = await calculateBenefitGroupPointsAction(payload)

    return res
  }

  const fetchAllowedRelationshipsById = async (id) => {
    const res = await readAllowedRelationshipsByIdAction(id)

    return res
  }

  // ✨ POPULATE THE LIST
  const populateAllowedRelationships = async () => {
    isPopulatingRelationshipsLoading.value = true
    try {
      // 1. Create an array of promises by calling the API for each ID
      const promises = dependentTypesArray.value.map((id) =>
        readAllowedRelationshipsByIdAction(id)
      )

      // 2. Wait for all API calls to complete
      const responses = await Promise.all(promises)

      // 3. Extract the 'data' from each response and flatten into one array
      // The useCrudWrapper returns { success: true, data: actualData }
      // So we need to check for success and extract the data properly
      allowedRelationshipsChoices.value = responses
        .filter((response) => response.success) // Only process successful responses
        .flatMap((response) => {
          // The data might be nested, so we need to handle different response structures
          if (Array.isArray(response.data)) {
            return response.data
          } else if (response.data && Array.isArray(response.data.data)) {
            return response.data.data
          } else {
            return []
          }
        })
    } catch (error) {
      console.error('Failed to populate allowed relationships:', error)
      // Optionally reset the array on error
      allowedRelationshipsChoices.value = []
    } finally {
      isPopulatingRelationshipsLoading.value = false
    }
  }

  const getLastFormPlacement = async (id) => {
    const res = await getLastFormPlacementAction(id)

    return res
  }

  return {
    benefitGroups,
    benefitGroupsMappedFields,
    isReadAllBenefitsGroupsLoading,
    fetchAllBenefitsGroups,
    isReadBenefitGroupByIdLoading,
    fetchBenefitGroupById,
    isCreateBenefitGroupLoading,
    createBenefitGroup,
    updateBenefitGroup,
    removeBenefitGroup,
    isCalculateBenefitGroupPointsLoading,
    calculateBenefitGroupPoints,
    allowedRelationshipsChoices,
    isPopulatingRelationshipsLoading,
    isReadAllowedRelationshipsByIdLoading,
    fetchAllowedRelationshipsById,
    populateAllowedRelationships,
    getLastFormPlacement,
    isGetLastFormPlacementLoading,
  }
})
