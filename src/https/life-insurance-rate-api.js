// src\https\life-insurance-rate-api.js

import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/life-insurance-rates'

export const getLifeInsuranceRatesAPI = () => {
  return api.get(`${resource}`)
}

export const getLifeInsuranceRatesByIdAPI = (id) => {
  return api.get(`${resource}/${id}`)
}

export const updateLifeInsuranceRatesAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}

export const updatePremiumRatesAPI = (id, payload) => {
  return api.put(`${apiPath}/benefit-types/update/${id}`, payload)
}
