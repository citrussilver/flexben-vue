// src\stores\enrolledDependentsStore.js

import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'

import {
  getEnrolledDependentsAPI,
  getEnrolledDependentsByUserAndYearAPI,
  getEnrolledDependentsHistoryAPI,
} from '@/https/enrolled-dependents-api.js'

export const useEnrolledDependentsStore = defineStore(
  'EnrolledDependentsStore',
  () => {
    const enrolledDependents = ref([])
    const enrolledDependentsMapped = ref([])
    const selectedDependentDetails = ref(null)

    const {
      fetchAll: fetchEnrolledDependents,
      isLoading: isEnrolledDependentsLoading,
    } = useCrudWrapper({
      fetchAll: getEnrolledDependentsAPI,
    })

    const { postApi: fetchEnrolledDependentsByUserAndYear } = useGenericWrapper(
      getEnrolledDependentsByUserAndYearAPI
    )

    const loadEnrolledDependents = async () => {
      const res = await fetchEnrolledDependents()

      enrolledDependents.value = res?.data || []
      return enrolledDependents.value
    }

    const loadEnrolledDependentByEmployee = async (userId, flexbenYear) => {
      try {
        const res = await fetchEnrolledDependentsByUserAndYear({
          user_id: userId,
          flexben_year: flexbenYear,
        })

        let dependentData = []

        // Handle the response structure based on the expected API format
        if (res?.success && res?.data) {
          // Check if data has the expected structure: { status: "success", message: "...", data: { "0": {...}, "1": {...} } }
          if (res.data.status === 'success' && res.data.data) {
            // Convert object with numeric keys to array
            dependentData = Object.values(res.data.data)
          } else if (Array.isArray(res.data)) {
            dependentData = res.data
          } else if (typeof res.data === 'object' && res.data !== null) {
            // Handle case where data is directly an object with numeric keys
            dependentData = Object.values(res.data)
          }
        }

        selectedDependentDetails.value = dependentData
        return selectedDependentDetails.value
      } catch (error) {
        selectedDependentDetails.value = []
        throw error
      }
    }

    const {
      postApi: fetchEnrolledDependentsHistoryAction,
      isLoading: isEnrolledDependentsHistoryLoading,
    } = useGenericWrapper(getEnrolledDependentsHistoryAPI)

    const fetchEnrolledDependentsHistory = async (payload) => {
      try {
        const res = await fetchEnrolledDependentsHistoryAction(payload)

        // Check if the API call was successful
        if (!res || !res.success) {
          console.warn('⚠️ Store: API call was not successful:', res)

          if (res?.error) {
            console.error('Error details:', {
              status: res.error.status,
              message: res.error.message,
              raw: res.error.raw,
            })
            // Log the full error response if available
            if (res.error.raw?.response) {
              console.error('Full error response:', {
                status: res.error.raw.response.status,
                statusText: res.error.raw.response.statusText,
                data: res.error.raw.response.data,
                headers: res.error.raw.response.headers,
              })
            }
          }
          enrolledDependents.value = []
          enrolledDependentsMapped.value = []
          return { data: [], total: 0, currentPage: 1, totalPages: 0 }
        }

        // The wrapper returns { success: true, data: <actual API response> }
        // So res.data is the actual API response from the backend
        const apiResponse = res.data

        // Check for different possible response structures
        let dataArray = null
        let totalRecords = 0
        let currentPageNum = payload?.page || 1
        let pageSizeNum = payload?.limit || 10

        // Most common structure: { data: [...], pagination: {...} }
        if (
          apiResponse &&
          apiResponse.pagination &&
          apiResponse.data &&
          Array.isArray(apiResponse.data)
        ) {
          dataArray = apiResponse.data
          totalRecords = apiResponse.pagination.total_records || 0
          currentPageNum =
            apiResponse.pagination.current_page || payload?.page || 1
          pageSizeNum = apiResponse.pagination.per_page || payload?.limit || 10
        }
        // Alternative: { data: [...], total: X, currentPage: Y, pageSize: Z }
        else if (
          apiResponse &&
          apiResponse.data &&
          Array.isArray(apiResponse.data)
        ) {
          dataArray = apiResponse.data
          totalRecords = apiResponse.total || apiResponse.data.length
          currentPageNum = apiResponse.currentPage || payload?.page || 1
          pageSizeNum = apiResponse.pageSize || payload?.limit || 10
        }
        // Direct array response: [...]
        else if (apiResponse && Array.isArray(apiResponse)) {
          dataArray = apiResponse
          totalRecords = apiResponse.length
          currentPageNum = payload?.page || 1
          pageSizeNum = payload?.limit || 10
        } else {
          // If no matching structure found, return empty
          enrolledDependents.value = []
          enrolledDependentsMapped.value = []
          return { data: [], total: 0, currentPage: 1, totalPages: 0 }
        }

        // Handle empty array case (e.g., when search returns no results)
        // This is valid - it means the search found no matches
        if (!dataArray || !Array.isArray(dataArray)) {
          enrolledDependents.value = []
          enrolledDependentsMapped.value = []
          return { data: [], total: 0, currentPage: 1, totalPages: 0 }
        }

        enrolledDependents.value = dataArray

        const mappedData = dataArray.map((item) => ({
          employee_name: item.employee_name,
          employee_number: item.employee_number,
          gender: item.gender,
          flexben_year: item.flexben_year,
          date_enrolled: item.dt_enrolled,
          occupation: item.occupation,
          civil_status: item.civil_status,
          coverage_type: item.coverage_type,
          no_of_dependent: item.no_of_dependent,
          user_id: item.user_id,
        }))

        enrolledDependentsMapped.value = mappedData

        // Return pagination metadata if available
        const result = {
          data: enrolledDependentsMapped.value,
          total: totalRecords,
          currentPage: currentPageNum,
          totalPages: Math.ceil(totalRecords / pageSizeNum),
          pageSize: pageSizeNum,
        }
        return result
      } catch (error) {
        enrolledDependents.value = []
        enrolledDependentsMapped.value = []
        return { data: [], total: 0, currentPage: 1, totalPages: 0 }
      }
    }

    return {
      enrolledDependents,
      enrolledDependentsMapped,
      isEnrolledDependentsLoading,
      isEnrolledDependentsHistoryLoading,
      selectedDependentDetails,
      loadEnrolledDependentByEmployee,
      fetchEnrolledDependentsHistory,
    }
  }
)
