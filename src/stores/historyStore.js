// src\stores\historyStore.js
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import { getHistoryAPI, getHistoryByIdAPI } from '@/https/history-api.js'

export const useHistoryStore = defineStore('historyStore', () => {
  const historyData = ref([])
  const historyDataMapped = ref([])

  const {
    fetchAll: fetchAllHistory,
    fetchOne: fetchHistoryByID,
    isLoading: isHistoryLoading,
  } = useCrudWrapper({
    fetchAll: getHistoryAPI,
    fetchOne: getHistoryByIdAPI,
  })

  const fetchHistory = async () => {
    const res = await fetchAllHistory()

    const data = Array.isArray(res?.data?.flexben_form_history)
      ? res.data.flexben_form_history
      : []

    historyData.value = data

    historyDataMapped.value = data.map((item) => ({
      employee_name: item.employee_name,
      ipin: item.ipin,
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
  }

  return {
    historyData,
    historyDataMapped,
    isHistoryLoading,
    fetchHistory,
    fetchHistoryByID,
  }
})
