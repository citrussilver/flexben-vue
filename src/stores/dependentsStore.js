// src\stores\enrolledDependentsStore.js

import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import { getEnrolledDependentsAPI } from '@/https/enrolled-dependents-api.js'

export const useEnrolledDependentsStore = defineStore(
  'EnrolledDependentsStore',
  () => {
    const enrolledDependents = ref([])

    const {
      fetchAll: fetchEnrolledDependents,
      isLoading: isEnrolledDependentsLoading,
    } = useCrudWrapper({
      fetchAll: getEnrolledDependentsAPI,
    })

    const loadEnrolledDependents = async () => {
      const res = await fetchEnrolledDependents()

      enrolledDependents.value = res?.data || []
      return enrolledDependents.value
    }

    return {
      enrolledDependents,
      isEnrolledDependentsLoading,
      loadEnrolledDependents,
      fetchEnrolledDependents,
    }
  }
)
