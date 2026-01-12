import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

export const getSysModulesAPI = () => {
  return api.get('api/sys-modules')
}

export const getSystemSettingsAPI = () => {
  return api.get('api/sys-settings')
}

export const getCivilStatusAPI = () => {
  return api.get('api/civil-status')
}

export const getEmployeeStatusAPI = () => {
  return api.get('api/employee-status')
}

export const getJobPositionsAPI = () => {
  return api.get('api/positions')
}

export const getJobGradesAPI = () => {
  return api.get('api/job-grades')
}

export const getAllowanceTypesAPI = () => {
  return api.get('api/allowance-types')
}

export const getDependentTypesAPI = () => {
  return api.get('api/dependent-types')
}

export const getBenefitTypesAPI = () => {
  return api.get('api/benefit-types')
}

export const getLastPlacementSortAPI = (id) => {
  return api.get(`api/sort-by-allowance-type/${id}`, id)
}

export const getBatchSyncProgressStatusAPI = () => {
  return api.get('api/sync-tasks')
}

export const getPamUrlAPI = (payload) => {
  return api.post('api/sys-settings/get-pam-url', payload)
}
