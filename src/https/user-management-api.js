// src\https\user-management-api.js

import api from './api.js'
const apiPath = import.meta.env.VITE_API_PATH

// plural word for READ
export const getInfosAPI = () => {
  return api.get(`${apiPath}/users`)
}

export const getSysModulesAPI = () => api.get(`${apiPath}/sys-modules`)

// singular word for the non-READ

// using return api.get/put/post/delete to get the actual axios error

// Groups

export const getGroupsAPI = () => api.get(`${apiPath}/sys-user-groups`)

export const createUserGroupAPI = (row) => {
  return api.post(`${apiPath}/sys-user-groups/create`, row)
}

export const getGroupByIdAPI = (id) =>
  api.get(`${apiPath}/sys-user-groups/${id}`)

export const updateUserGroupAPI = (id, row) => {
  return api.put(`${apiPath}/sys-user-groups/update/${id}`, row)
}

export const deleteUserGroupAPI = (id) =>
  api.put(`${apiPath}/sys-user-groups/delete/${id}`)

export const createMemberAPI = (row) => {
  return api.post(`${apiPath}/sys-user-groups/add-member`, row)
}

export const removeGroupMemberAPI = (payload) =>
  api.post(`${apiPath}/sys-user-groups/remove-member`, payload)

export const downloadTemplateUserGroupAPI = () =>
  api.get(`${apiPath}/sys-user-groups/download-template`, {
    responseType: 'blob',
  })

export const uploadUserGroupAPI = (row) => {
  return api.post(`${apiPath}/sys-user-groups/read-xlsx`, row)
}

// Roles

export const getRolesAPI = () => {
  return api.get(`${apiPath}/roles`)
}

export const getRoleByIdAPI = (id) => {
  return api.get(`${apiPath}/roles/${id}`)
}

export const createUserRoleAPI = (row) =>
  api.post(`${apiPath}/roles/create`, row)

export const updateUserRoleAPI = (id, payload) =>
  api.put(`${apiPath}/roles/update/${id}`, payload)

export const deleteUserRoleAPI = (id) =>
  api.delete(`${apiPath}/roles/delete/${id}`)

export const getSystemSettingsAPI = () => api.get(`${apiPath}/sys-settings`)

export const updateSystemSettingsAPI = (payload) =>
  api.put(`${apiPath}/sys-settings/update/1`, payload)
