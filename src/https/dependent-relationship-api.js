import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

export const getDependentRelationshipAPI = () => {
  return api.get(`${apiPath}/dependent-relationships`)
}

export const getDependentRelationshipActiveAPI = () => {
  return api.get(`${apiPath}/dependent-relationships-active`)
}

export const getDependentRelationshipByIdAPI = (id) => {
  return api.get(`${apiPath}/dependent-relationships/${id}`)
}

export const createDependentRelationshipAPI = (payload) => {
  return api.post(`${apiPath}/dependent-relationships/create`, payload)
}

export const updateDependentRelationshipAPI = (id, payload) => {
  return api.put(`${apiPath}/dependent-relationships/update/${id}`, payload)
}

export const deleteDependentRelationshipAPI = (id) => {
  return api.delete(`${apiPath}/dependent-relationships/delete/${id}`)
}

export const restoreDependentRelationshipAPI = (id, payload) => {
  return api.put(`${apiPath}/dependent-relationships/restore/${id}`, payload)
}
