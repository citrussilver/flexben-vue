// src\stores\uploadingOfPointsStore.js

import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  getEmployeeFlexbenPointsByYearAPI,
  getEmployeeFlexbenPointsByIdAPI,
  updateEmployeeFlexbenPointsAPI,
  downloadEmployeeFlexbenPointsAPI,
  uploadEmployeeFlexbenPointsAPI,
} from '@/https/uploading-of-points-api.js'

export const useUploadingOfPointsStore = defineStore(
  'UploadingOfPointsStore',
  () => {
    const employeeFlexbenPoints = ref([])

    const {
      fetchOne: fetchEmployeeFlexbenPointsByYearAction,
      update: updateEmployeeFlexbenPointsAction,
      isLoading: isEmployeeFlexbenPointsByYearLoading,
    } = useCrudWrapper({
      fetchOne: getEmployeeFlexbenPointsByYearAPI,
      update: updateEmployeeFlexbenPointsAPI,
    })

    const { fetchOne: fetchEmployeeFlexbenPointsByIdAction } = useCrudWrapper({
      fetchOne: getEmployeeFlexbenPointsByIdAPI,
    })

    const loadPointsByYear = async (year) => {
      const res = await fetchEmployeeFlexbenPointsByYearAction(year)

      employeeFlexbenPoints.value = res?.data || []
      return employeeFlexbenPoints.value
    }

    const downloadPointsTemplate = (payload) => {
      return downloadEmployeeFlexbenPointsAPI(payload)
    }

    const uploadPoint = (formData) => {
      return uploadEmployeeFlexbenPointsAPI(formData)
    }

    return {
      employeeFlexbenPoints,
      isEmployeeFlexbenPointsByYearLoading,

      loadPointsByYear,
      fetchEmployeeFlexbenPointsByYearAction,
      fetchEmployeeFlexbenPointsById: fetchEmployeeFlexbenPointsByIdAction,
      updateEmployeeFlexbenPointsAction,
      downloadPointsTemplate,
      uploadPoint,
    }
  }
)
