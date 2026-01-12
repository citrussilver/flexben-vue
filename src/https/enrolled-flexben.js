// src\https\enrolled-flexben.js

import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/employee-flexben-forms'

export const getEnrolledFlexbenAPI = () => {
  return api.get(`${resource}/flexben-history`)
}

export const getEnrolledFlexbenByIdAPI = (id) => {
  return api.get(`${resource}/flexben-history/${id}`)
}

export const getEnrolledFlexbenHistoryAPI = (payload) => {
  return api.post(`${resource}/enrolled-flexben`, payload)
}
