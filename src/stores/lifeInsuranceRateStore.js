// src\stores\lifeInsuranceRateStore.js

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  getLifeInsuranceRatesAPI,
  getLifeInsuranceRatesByIdAPI,
  updateLifeInsuranceRatesAPI,
  updatePremiumRatesAPI,
} from '@/https/life-insurance-rate-api.js'

export const useLifeInsuranceRateStore = defineStore(
  'lifeInsuranceRateStore',
  () => {
    const lifeInsuranceRates = ref([])
    const selectedRate = ref(null)

    const {
      fetchAll: fetchLifeInsuranceRatesAction,
      fetchOne: fetchLifeInsuranceRatesByIdAction,
      update: updateLifeInsuranceRatesAction,
      isLoading: isLifeInsuranceRatesLoading,
    } = useCrudWrapper({
      fetchAll: getLifeInsuranceRatesAPI,
      fetchOne: getLifeInsuranceRatesByIdAPI,
      update: updateLifeInsuranceRatesAPI,
    })

    const { update: updatePremiumRatesAction } = useCrudWrapper({
      update: updatePremiumRatesAPI,
    })

    const fetchLifeInsuranceRates = async () => {
      const res = await fetchLifeInsuranceRatesAction()
      if (res.success) {
        lifeInsuranceRates.value = res.data.map((item) => ({
          life_insurance_rate_id: item.life_insurance_rate_id,
          flexben_category_id: item.flexben_category_id,
          flexben_category: item.flexben_category,
          no_of_months: item.no_of_months,
        }))
      } else {
        lifeInsuranceRates.value = []
      }
    }

    const fetchLifeInsuranceRatesById = async (id) => {
      const res = await fetchLifeInsuranceRatesByIdAction(id)
      if (res.success) {
        selectedRate.value = res.data
      } else {
        selectedRate.value = null
      }
    }

    const updateLifeInsuranceRates = async (id, payload) => {
      return await updateLifeInsuranceRatesAction(id, payload)
    }

    const updatePremiumRates = async (id, payload) => {
      return await updatePremiumRatesAction(id, payload)
    }

    return {
      fetchLifeInsuranceRatesAction,
      fetchLifeInsuranceRatesByIdAction,
      updateLifeInsuranceRatesAction,
      updatePremiumRatesAction,
      lifeInsuranceRates,
      selectedRate,
      isLifeInsuranceRatesLoading,
      fetchLifeInsuranceRates,
      fetchLifeInsuranceRatesById,
      updateLifeInsuranceRates,
      updatePremiumRates,
    }
  }
)
