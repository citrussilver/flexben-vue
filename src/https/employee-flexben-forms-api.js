import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

const resource = apiPath + '/employee-flexben-forms'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const getEmployeeFormAPI = () => {
  return api.get(`${resource}`)
}

export const getFlexbenPointsDetailsAPI = (payload) => {
  return api.post(`${resource}/flexben-points-details`, payload)
}

export const getEmployeeCivilStatusAPI = () => {
  return api.get(`${resource}/civil-status`)
}

export const updateEmployeeCivilStatusAPI = (payload) => {
  return api.put(`${resource}/civil-status`, payload)
}

export const getEmployeeCoverageTypeAPI = () => {
  return api.get(`${resource}/coverage-type`)
}

export const updateEmployeeCoverageTypeAPI = (payload) => {
  return api.put(`${resource}/coverage-type`, payload)
}

export const createDependentAPI = (payload) => {
  return api.post(`${resource}/add-dependent`, payload)
}

export const updateDependentAPI = (id, payload) => {
  return api.put(`${resource}/update-dependent/${id}`, payload)
}

export const deleteDependentAPI = (id) => {
  return api.delete(`${resource}/delete-dependent/${id}`)
}

export const deleteDependentsByGroupIdAPI = (payload) => {
  return api.post(`${resource}/delete-dependents-by-group`, payload)
}

export const submitFlexbenFormAPI = (payload) => {
  return api.post(`${resource}/submit-form`, payload)
}

export const uploadEnrollmentPdfAPI = (formData) => {
  // TODO replace using the actual endpoint name
  return api.post(`${resource}/save-file`, formData)
}

export const downloadEnrollmentPdfAPI = (payload) => {
  return api.post(`${resource}/download-file/`, payload)
}

export const resetEnrollmentFormAPI = (id, payload) => {
  // payload is not needed on this case
  return api.put(`${resource}/reset-form/${id}`)
}
