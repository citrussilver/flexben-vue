import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  readRolesAPI,
  createRoleAPI,
  updateRoleAPI,
  deleteRoleAPI,
} from '@/https/role-management-api'

export const useRoleManagementStore = defineStore('roleManagementStore', () => {
  const roles = ref([])

  const {
    fetchAll: fetchRolesAction,
    create,
    update,
    remove,
    isLoading: isRoleLoading,
  } = useCrudWrapper({
    fetchAll: readRolesAPI,
    create: createRoleAPI,
    update: updateRoleAPI,
    remove: deleteRoleAPI,
  })

  const fetchAllRoles = async () => {
    const res = await fetchRolesAction()
    roles.value = res.data
  }

  const createRole = async (newRole) => {
    const res = await create(newRole)
    return res
  }

  const updateRole = async (id, payload) => {
    const res = await update(id, payload)
    return res
  }

  const removeRole = async (id, payload) => {
    const res = await remove(id, payload)
    return res
  }

  return {
    roles,
    isRoleLoading,
    fetchAllRoles,
    createRole,
    updateRole,
    removeRole,
  }
})
