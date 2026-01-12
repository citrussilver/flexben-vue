import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/flexben-points'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const readFlexbenPointsByIdAPI = () => {
  return api.get(`${resource}/${id}`)
}

export const createFlexbenPointsAPI = (payload) => {
  return api.post(`${resource}/create`, payload)
}

export const updateFlexbenPointsAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}

export const deleteFlexbenPointsAPI = (id) => {
  return api.delete(`${resource}/delete/${id}`)
}
