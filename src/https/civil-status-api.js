import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

export const getCivilStatusAPI = () => {
  return api.get(`${apiPath}/civil-status`)
}

export const getCivilStatusActiveAPI = () => {
  return api.get(`${apiPath}/civil-status-active`)
}

export const getCivilStatusByIdAPI = (id) => {
  return api.get(`${apiPath}/civil-status/${id}`)
}

export const createCivilStatusAPI = (payload) => {
  return api.post(`${apiPath}/civil-status/create`, payload)
}

export const updateCivilStatusAPI = (id, payload) => {
  return api.put(`${apiPath}/civil-status/update/${id}`, payload)
}

export const deleteCivilStatusAPI = (id) => {
  return api.delete(`${apiPath}/civil-status/delete/${id}`)
}

export const restoreCivilStatusAPI = (id, payload) => {
  return api.put(`${apiPath}/civil-status/restore/${id}`, payload)
}
