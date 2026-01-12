import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

// plural word for READ, getting all

export const getPoliciesAPI = () => {
  return api.get(`${apiPath}/flexben-dependent-policy`)
}

export const getPolicyActiveAPI = () => {
  return api.get(`${apiPath}/flexben-dependent-policy-active`)
}

export const getPolicyByIdAPI = (id) => {
  return api.get(`${apiPath}/flexben-dependent-policy/${id}`)
}

export const createPolicyAPI = (payload) => {
  return api.post(`${apiPath}/flexben-dependent-policy/create`, payload)
}

export const updatePolicyAPI = (id, payload) => {
  return api.put(`${apiPath}/flexben-dependent-policy/update/${id}`, payload)
}

export const deletePolicyAPI = (id) => {
  return api.delete(`${apiPath}/flexben-dependent-policy/delete/${id}`)
}

export const restorePolicyAPI = (id, payload) => {
  return api.put(`${apiPath}/flexben-dependent-policy/restore/${id}`, payload)
}
