import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/users'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const readAllUsersAPI = (payload) => {
  return api.post(`${resource}`, payload)
}

export const readUserByIdAPI = (id) => {
  return api.get(`${resource}/${id}`)
}

// Manual Sync - Individual
export const readUserFromPathsByEmpIdAPI = (id) => {
  // await delay(7000);
  return api.get(`${resource}/retrieve-sync/${id}`)
}

export const createUserAPI = (payload) => {
  return api.post(`${resource}/create`, payload)
}

export const syncAllAPI = () => {
  return api.post(`${resource}/all-sync`)
}

export const batchSyncAPI = (payload) => {
  return api.post(`${resource}/batch-sync`, payload)
}

export const uploadUserAPI = (payload) => {
  return api.post(`${resource}/upload-excel`, payload)
}

// spread id and payload here for formData-requiring endpoint
export const updateUserAPI = ({ id, payload }) => {
  return api.post(`${resource}/update/${id}`, payload)
}

export const deleteUserAPI = (id) => {
  return api.delete(`${resource}/soft-delete/${id}`)
}

export const downloadUserExcelAPI = () => {
  return api.get(`${resource}/download-excel`, {
    responseType: 'blob',
  })
}
