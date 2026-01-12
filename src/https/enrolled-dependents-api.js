// src/https/enrolled-dependents-api.js
import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/employee-flexben-forms'

export const getEnrolledDependentsAPI = () => {
  return api.get(`${resource}/dependents-list`)
}

export const getEnrolledDependentsByUserAndYearAPI = (payload) => {
  return api.post(`${resource}/dependents-list-by-employee`, payload)
}

export const getEnrolledDependentsHistoryAPI = (payload) => {
  return api.post(`${resource}/dependents-list`, payload)
}
