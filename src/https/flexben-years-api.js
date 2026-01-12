import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

const resource = apiPath + '/flexben-year'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const readAllFlexbenYearsAPI = () => {
  return api.get(`${resource}`)
}
export const getActiveFlexBenYearAPI = () => {
  return api.get(`${resource}/active-year`)
}

export const readFlexbenYearByIdAPI = (id) => {
  return api.get(`${resource}/${id}`)
}

export const createFlexbenYearAPI = (payload) => {
  return api.post(`${resource}/create`, payload)
}

export const updateFlexbenYearAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}

export const deleteFlexbenYearAPI = (id) => {
  return api.delete(`${resource}/delete/${id}`)
}
