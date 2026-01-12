import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/benefits-groups'

const delay = (ms) => new Promise((res) => setTimeout(res, ms))

export const readAllBenefitsGroupsAPI = () => {
  return api.get(`${resource}`)
}

export const readBenefitGroupByIdAPI = (id) => {
  return api.get(`${resource}/${id}`)
}

export const createBenefitGroupAPI = (payload) => {
  return api.post(`${resource}/create`, payload)
}

export const updateBenefitGroupAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}

export const deleteBenefitGroupAPI = (id) => {
  return api.delete(`${resource}/delete/${id}`)
}

export const calculateBenefitGroupPointsAPI = (payload) => {
  return api.post(`${apiPath}/benefits-group/calculate-points`, payload)
}

export const readAllowedRelationshipsByIdAPI = (id) => {
  return api.get(
    `${apiPath}/flexben-dependent-policy/list-by-dependent-type/${id}`
  )
}

export const getLastFormPlacementAPI = (id) => {
  return api.get(`${apiPath}/sort-by-allowance-type/${id}`)
}
