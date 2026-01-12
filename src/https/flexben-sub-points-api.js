import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/flexben-sub-points'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const readFlexbenSubPointsByFlexbenPointsIdAPI = (id) => {
  return api.get(`${resource}/by-flexben-points/${id}`)
}

export const readFlexbenSubPointsByIdAPI = (id) => {
  return api.get(`${resource}/${id}`)
}

export const createFlexbenSubPointsAPI = (payload) => {
  return api.post(`${resource}/create`, payload)
}

export const updateFlexbenSubPointsAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}

export const deleteFlexbenSubPointsAPI = (id) => {
  return api.delete(`${resource}/delete/${id}`)
}
