// src\https\uploading-of-points-api.js

import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/employee-flexben-points'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const getEmployeeFlexbenPointsByYearAPI = (year) => {
  return api.get(`${resource}/year/${year}`)
}

export const getEmployeeFlexbenPointsByIdAPI = (id) => {
  return api.post(`${resource}/`, id)
}

export const updateEmployeeFlexbenPointsAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}

export const downloadEmployeeFlexbenPointsAPI = (payload) => {
  return api.post(`${resource}/download-template/`, payload, {
    responseType: 'blob',
  })
}

export const uploadEmployeeFlexbenPointsAPI = (formData) => {
  return api.post(`${resource}/upload-template`, formData)
}
