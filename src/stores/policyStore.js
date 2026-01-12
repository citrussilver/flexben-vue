// src/stores/policyStore.js

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  getPoliciesAPI,
  getPolicyByIdAPI,
  createPolicyAPI,
  updatePolicyAPI,
  deletePolicyAPI,
} from '@/https/policy-api.js'

export const usePolicyStore = defineStore('policyStore', () => {
  const policies = ref([])

  const {
    fetchAll: fetchAllPolicies,
    fetchOne: fetchPolicyById,
    create: createPolicy,
    update: updatePolicy,
    remove: deletePolicy,
    isLoading: isPolicyLoading,
  } = useCrudWrapper({
    fetchAll: getPoliciesAPI,
    fetchOne: getPolicyByIdAPI,
    create: createPolicyAPI,
    update: updatePolicyAPI,
    delete: deletePolicyAPI,
  })

  const fetchPolicies = async () => {
    const res = await fetchAllPolicies()

    if (res.success) {
      policies.value = res.data.map((item) => ({
        dependent_policy_id: item.dependent_policy_id,

        dependent_type_id: item.dependent_type_id,
        civil_status_id: item.civil_status,
        dependent_relationship_id: item.relationship,

        dependent_type: item.dependent_type?.dependent_type || null,
        civil_status: item.civil_status_details?.civil_status || null,
        relationship: item.relationship_details?.description || null,

        age_min: item.age_min,
        age_max: item.age_max,
        dt_created: item.dt_created,
        is_deleted: item.is_deleted,
        is_active: item.is_active,
      }))
    } else {
      policies.value = []
    }
  }

  return {
    policies,
    isPolicyLoading,
    fetchPolicies,
    fetchPolicyById,
    createPolicy,
    updatePolicy,
    deletePolicy,
  }
})
