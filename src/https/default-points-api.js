// src\https\default-points-api.js

import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

export const getDefaultPointsByIdFlexbenCategory = (id) => {
  return api.get(`${apiPath}/default-points/by-flexben-category/${id}`)
}

export const downloadDefaultPointsAPI = (id, config = {}) => {
  return api.get(`${apiPath}/default-points/download-template/${id}`, config)
}

export const uploadDefaultPointsAPI = (row) => {
  return api.post(`${apiPath}/default-points/upload-template`, row)
}

export const updateDefaultPointsByIdFlexbenCategory = (id, payload) => {
  return api.put(`${apiPath}/default-points/update/${id}`, payload)
}

export const getFlexbenPointsByBenefitGroup = (id) => {
  return api.get(`${apiPath}/flexben-points/by-benefits-group/${id}`)
}
