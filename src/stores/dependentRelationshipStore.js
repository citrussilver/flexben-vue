// src/stores/dependentRelationshipStore.js

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  getDependentRelationshipAPI,
  getDependentRelationshipActiveAPI,
  getDependentRelationshipByIdAPI,
  createDependentRelationshipAPI,
  updateDependentRelationshipAPI,
  deleteDependentRelationshipAPI,
} from '@/https/dependent-relationship-api.js'

export const useDependentRelationshipStore = defineStore(
  'dependentRelationshipStore',
  () => {
    const dependentRelationships = ref([])
    const activeDependentRelationships = ref([])

    const {
      fetchAll: readActiveDependentRelationship,
      fetchOne: fetchDependentRelationshipById,
      create: createDependentRelationship,
      update: updateDependentRelationship,
      remove: deleteDependentRelationship,
      isLoading: isReadActiveDependentRelationshipLoading,
    } = useCrudWrapper({
      fetchAll: getDependentRelationshipActiveAPI,
      fetchOne: getDependentRelationshipByIdAPI,
      create: createDependentRelationshipAPI,
      update: updateDependentRelationshipAPI,
      delete: deleteDependentRelationshipAPI,
    })

    const {
      fetchAll: fetchAllDependentRelationships,
      isLoading: isDependentRelationshipLoading,
    } = useCrudWrapper({
      fetchAll: getDependentRelationshipAPI,
    })

    const fetchActiveDependentRelationship = async () => {
      const res = await readActiveDependentRelationship()
      activeDependentRelationships.value = res.data
      return res
    }

    const fetchDependentRelationship = async () => {
      const res = await fetchAllDependentRelationships()

      if (res.success) {
        dependentRelationships.value = res.data.map((item) => ({
          dependent_relationship_id: item.dependent_relationship_id,
          description: item.description,
          is_active: item.is_active,
        }))
      } else {
        dependentRelationships.value = []
      }
    }

    return {
      dependentRelationships,
      activeDependentRelationships,

      isDependentRelationshipLoading,
      isReadActiveDependentRelationshipLoading,

      fetchDependentRelationship,
      fetchActiveDependentRelationship,
      fetchDependentRelationshipById,
      createDependentRelationship,
      updateDependentRelationship,
      deleteDependentRelationship,
    }
  }
)
