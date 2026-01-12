import api from './api.js'
const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/auth'

// functions that consume auth related endpoints

export const loginAPI = (credentials) => {
  return api.post(`${resource}/login`, credentials)
}

export const registerAPI = (user) => {
  return api.post(`${resource}/register`, user)
}

export const logoutAPI = () => {
  return api.post(`${resource}/logout`)
}

export const getUserAPI = () => {
  return api.get(`${resource}/user`)
}

export const getPamUserAPI = (oPam) => {
  return api.post(`${resource}/verify-employee-id`, oPam)
}
