import api from './api.js'
const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/profile'

// Helper function for testing
const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const updatePasswordAPI = (payload) => {
  return api.post(`${resource}/update-password`, payload)
}

export const updatePasswordViaTokenAPI = async (payload) => {
  // await delay(3000); // This will pause execution for 3 seconds
  return api.post(`${resource}/process-reset-password`, payload)
}

export const resetPasswordAPI = (payload) => {
  return api.post(`${resource}/send-password-reset-link`, payload)
}

export const verifyResetLinkAPI = (payload) => {
  return api.post(`${resource}/verify-password`, payload)
}

export const updateIsNewUserAPI = (payload) => {
  return api.post(`${resource}/update-is-new-user`, payload)
}
