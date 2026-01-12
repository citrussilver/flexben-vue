import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'

import {
  readAllFlexbenYearsAPI,
  readFlexbenYearByIdAPI,
  getActiveFlexBenYearAPI,
  createFlexbenYearAPI,
  updateFlexbenYearAPI,
  deleteFlexbenYearAPI,
} from '@/https/flexben-years-api.js'

export const useFlexbenYearsStore = defineStore('flexbenYearsStore', () => {
  const flexbenYears = ref([])
  const flexbenYearsMapped = ref([])

  const activeFlexBenYear = ref(null)

  const {
    fetchAll: readAllFlexbenYearsAction,
    fetchOne: readFlexbenYearByIdAction,
    isLoading: isReadAllFlexbenYearsLoading,
    isLoading: isReadFlexbenYearByIdLoading,
  } = useCrudWrapper({
    fetchAll: readAllFlexbenYearsAPI,
    fetchOne: readFlexbenYearByIdAPI,
  })

  const fetchAllFlexbenYears = async () => {
    const res = await readAllFlexbenYearsAction()

    flexbenYears.value = res.data

    flexbenYearsMapped.value = res.data.map((item) => ({
      flexben_year_id: item.flexben_year_id,
      year: item.year,
      filing_start_date: item.filing_start_date,
      filing_end_date: item.filing_end_date ?? 'N/A',
      reminder: item.reminder,
      is_active: item.is_active,
    }))

    return res
  }

  const fetchFlexbenYearById = async (id) => {
    const res = await readBenefitGroupByIdAction(id)

    // check if this needs a new store variable

    return res
  }

  const {
    fetchAll: readActiveFlexBenYearAction,
    isLoading: isReadActiveFlexBenYearLoading,
  } = useCrudWrapper({
    fetchAll: getActiveFlexBenYearAPI,
  })

  const fetchActiveFlexBenYear = async () => {
    const res = await readActiveFlexBenYearAction()

    activeFlexBenYear.value = res?.data?.data ?? null

    return res
  }

  const {
    fetchAll: readAllFlexbenYearsMappedAction,
    isLoading: isReadAllFlexbenYearsMappedLoading,
  } = useCrudWrapper({
    fetchAll: readAllFlexbenYearsAPI,
  })

  const fetchAllFlexbenYearsMappedFields = async () => {
    const res = await readAllFlexbenYearsMappedAction()

    flexbenYearsMapped.value = res.data.map((item) => ({
      flexben_year_id: item.flexben_year_id,
      year: item.year,
      filing_start_date: item.filing_start_date,
      filing_end_date: item.filing_end_date ?? 'N/A',
      reminder: item.reminder,
      is_active: item.is_active,
    }))
  }

  const {
    create,
    update,
    remove,
    isLoading: isCreateFlexbenYearLoading,
  } = useCrudWrapper({
    create: createFlexbenYearAPI,
    update: updateFlexbenYearAPI,
    delete: deleteFlexbenYearAPI,
  })

  const createFlexbenYear = async (payload) => {
    const res = await create(payload)
    return res
  }

  const updateFlexbenYear = async (id, row) => {
    const res = await update(id, row)
    return res
  }

  const deleteFlexbenYear = async (id) => {
    const res = await remove(id)

    return res
  }

  return {
    flexbenYears,
    flexbenYearsMapped,
    activeFlexBenYear,
    isReadAllFlexbenYearsLoading,
    fetchAllFlexbenYears,
    isReadAllFlexbenYearsMappedLoading,
    fetchAllFlexbenYearsMappedFields,
    isReadFlexbenYearByIdLoading,
    fetchFlexbenYearById,
    isCreateFlexbenYearLoading,
    isReadActiveFlexBenYearLoading,
    fetchActiveFlexBenYear,
    createFlexbenYear,
    updateFlexbenYear,
    deleteFlexbenYear,
  }
})
