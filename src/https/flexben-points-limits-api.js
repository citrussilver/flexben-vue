import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/flexben-points-limitations'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const readAllFlexbenPointsLimitsAPI = () => {
  return api.get(`${resource}`)
}

export const readFlexbenPointsLimitsLookupAPI = (payload) => {
  return api.post(`${resource}/lookup/`, payload)
}

export const createFlexbenPointsLimitAPI = (payload) => {
  return api.post(`${resource}`, payload)
}

export const updateFlexbenPointsLimitAPI = (id, payload) => {
  return api.put(`${resource}/${id}`, payload)
}

export const deleteFlexbenPointsLimitAPI = (id) => {
  return api.delete(`${resource}/delete/${id}`)
}
