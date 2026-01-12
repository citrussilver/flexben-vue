import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH
const resource = apiPath + '/roles'

// using return api.get/put/post/delete to get the actual axios error

// plural word for READ
export const readRolesAPI = () => {
  return api.get(resource)
}

// singular word for the non-READ
export const createRoleAPI = (role) => {
  return api.post(resource, role)
}

export const updateRoleAPI = (id, payload) => {
  return api.put(`${resource}/update/${id}`, payload)
}
// possible other version
// export const updateRole = (id) => api.put(`${resource}/update/${id}`)

export const deleteRoleAPI = (id) => {
  return api.delete(`${resource}/${id}`)
}
