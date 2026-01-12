// src\https\flexben-category-api.js

import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/flexben-category'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const getFlexbenCategoryAPI = () => {
  return api.get(`${resource}`)
}

export const readActiveFlexbenCategoryAPI = () => {
  return api.get(`${resource}/active`)
}

export const getFlexbenCategoryByIdAPI = (id) => {
  return api.get(`${resource}/${id}`)
}

export const createFlexbenCategoryAPI = (payload) => {
  return api.post(`${resource}/create`, payload)
}

export const updateFlexbenCategoryAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}

export const deleteFlexbenCategoryAPI = (id) => {
  return api.delete(`${resource}/delete/${id}`)
}
