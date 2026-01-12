// src\stores\enrolledFlexbenStore.js
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'

import {
  getEnrolledFlexbenByIdAPI,
  getEnrolledFlexbenHistoryAPI,
} from '@/https/enrolled-flexben.js'

export const useEnrolledFlexbenStore = defineStore(
  'enrolledFlexbenStore',
  () => {
    const enrolledEmployees = ref([])
    const enrolledEmployeesMapped = ref([])
    const enrolledEmployeesCount = ref(0)

    const {
      fetchOne: fetchEnrolledFlexbenByID,
      isLoading: isEnrolledEmployeesLoading,
    } = useCrudWrapper({
      fetchOne: getEnrolledFlexbenByIdAPI,
    })

    // removed fetchAllEnrolledEmployees() due to that became a specific endpoint for employees

    const {
      postApi: fetchEnrolledFlexbenHistoryAction,
      isLoading: isEnrolledFlexbenHistoryLoading,
    } = useGenericWrapper(getEnrolledFlexbenHistoryAPI)

    const fetchEnrolledFlexbenHistory = async (payload) => {
      try {
        const res = await fetchEnrolledFlexbenHistoryAction(payload)

        // Check if the API call was successful
        if (!res || !res.success) {
          console.warn('⚠️ Store: API call was not successful:', res)
          enrolledEmployees.value = []
          enrolledEmployeesMapped.value = []
          enrolledEmployeesCount.value = 0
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
        }
        // Handle flexben_form_history structure
        else if (
          apiResponse &&
          apiResponse.flexben_form_history &&
          Array.isArray(apiResponse.flexben_form_history)
        ) {
          dataArray = apiResponse.flexben_form_history
          totalRecords =
            apiResponse.pagination?.total_records ||
            apiResponse.flexben_form_history.length
          currentPageNum =
            apiResponse.pagination?.current_page || payload?.page || 1
          pageSizeNum = apiResponse.pagination?.per_page || payload?.limit || 10
        } else {
          // If no matching structure found, return empty
          enrolledEmployees.value = []
          enrolledEmployeesMapped.value = []
          enrolledEmployeesCount.value = 0
          return { data: [], total: 0, currentPage: 1, totalPages: 0 }
        }

        // Handle empty array case (e.g., when search returns no results)
        // This is valid - it means the search found no matches
        if (!dataArray || !Array.isArray(dataArray)) {
          enrolledEmployees.value = []
          enrolledEmployeesMapped.value = []
          enrolledEmployeesCount.value = 0
          return { data: [], total: 0, currentPage: 1, totalPages: 0 }
        }

        enrolledEmployees.value = dataArray

        const mappedData = dataArray.map((item) => ({
          employee_name: item.employee_name,
          employee_flexben_form_id: item.employee_flexben_form_id,
          employee_number: item.employee_number,
          flexben_year: item.flexben_year,
          total_employee_flexben_points: item.total_employee_flexben_points,
          total_used: item.total_used,
          form_status: item.form_status,
          dt_enrolled: item.dt_enrolled ?? 'N/A',
          excess_points: item.excess_points,
          total_medical_benefits_points: item.total_medical_benefits_points,
          is_deduct_unused: item.is_deduct_unused,
        }))

        enrolledEmployeesMapped.value = mappedData

        // IMPORTANT: Only update enrolledEmployeesCount when there's NO search query
        // When searching, totalRecords represents the number of search results, not the total enrolled employees
        // The total enrolled count should come from the dashboard stats API, not from search results
        const hasSearchQuery =
          payload?.search && payload.search.trim().length > 0

        if (!hasSearchQuery) {
          // No search query - update with total records (this is the actual total enrolled count)
          enrolledEmployeesCount.value = totalRecords
        }
        // If there's a search query, keep the existing enrolledEmployeesCount value
        // (which should be set from the dashboard stats API)

        // Return pagination metadata if available
        const result = {
          data: enrolledEmployeesMapped.value,
          total: totalRecords,
          currentPage: currentPageNum,
          totalPages: Math.ceil(totalRecords / pageSizeNum),
          pageSize: pageSizeNum,
        }
        return result
      } catch (error) {
        enrolledEmployees.value = []
        enrolledEmployeesMapped.value = []
        enrolledEmployeesCount.value = 0
        return { data: [], total: 0, currentPage: 1, totalPages: 0 }
      }
    }

    return {
      enrolledEmployees,
      enrolledEmployeesMapped,
      enrolledEmployeesCount,
      isEnrolledEmployeesLoading,
      fetchEnrolledFlexbenByID,
      isEnrolledFlexbenHistoryLoading,
      fetchEnrolledFlexbenHistory,
    }
  }
)
