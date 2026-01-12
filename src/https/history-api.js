// src\https\history-api.js

import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/employee-flexben-forms'

export const getHistoryAPI = () => {
  return api.get(`${resource}/flexben-history`)
}

export const getHistoryByIdAPI = (id) => {
  return api.get(`${resource}/flexben-history/${id}`)
}

export const updateFormStatusByIdAPI = (id) => {
  return api.put(`${resource}/reset-form/${id}`)
}
