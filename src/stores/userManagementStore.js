// src/stores/userManagementStore.js

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'

import {
  getInfosAPI,
  getGroupsAPI,
  getGroupByIdAPI,
  createUserGroupAPI,
  updateUserGroupAPI,
  deleteUserGroupAPI,
  getRolesAPI,
  getRoleByIdAPI,
  createUserRoleAPI,
  updateUserRoleAPI,
  deleteUserRoleAPI,
  getSysModulesAPI,
  createMemberAPI,
  removeGroupMemberAPI,
  downloadTemplateUserGroupAPI,
  uploadUserGroupAPI,
  updateSystemSettingsAPI,
} from '@/https/user-management-api.js'

export const useUserManagementStore = defineStore('userManagementStore', () => {
  // ===== CRUD Wrappers =====

  // ===== State =====
  const userInfos = ref([])
  const userGroups = ref([])
  const userRoles = ref([])
  const userSysModules = ref([])

  const { fetchAll: fetchInfosAction, isLoading: isInfoLoading } =
    useCrudWrapper({ fetchAll: getInfosAPI })

  const {
    fetchAll: fetchGroupsAction,
    fetchOne: fetchGroupByIdAction,
    create: createUserGroupAction,
    update: updateUserGroupAction,
    remove: deleteUserGroupAction,
    isLoading: isGroupLoading,
  } = useCrudWrapper({
    fetchAll: getGroupsAPI,
    fetchOne: getGroupByIdAPI,
    create: createUserGroupAPI,
    update: updateUserGroupAPI,
    delete: deleteUserGroupAPI,
  })

  const {
    fetchAll: fetchRolesAction,
    fetchOne: fetchRoleByIdAction,
    create: createUserRoleAction,
    update: updateUserRoleAction,
    remove: deleteUserRoleAction,
    isLoading: isRoleLoading,
  } = useCrudWrapper({
    fetchAll: getRolesAPI,
    fetchOne: getRoleByIdAPI,
    create: createUserRoleAPI,
    update: updateUserRoleAPI,
    delete: deleteUserRoleAPI,
  })

  const { fetchAll: fetchSysModulesAction } = useCrudWrapper({
    fetchAll: getSysModulesAPI,
  })

  const { create: createMemberAction } = useCrudWrapper({
    create: createMemberAPI,
  })

  // ===== Fetch functions =====
  const fetchUserInfos = async () => {
    const res = await fetchInfosAction()

    userInfos.value = res.data.map((item) => ({
      user_id: item.user_id,
      employee_num: item.employee_num,
      username: item.username,
      full_name: [item.first_name, item.last_name]
        .filter(Boolean)
        .join(' ')
        .trim(),
      is_active: item.is_active,
      last_synced: item.last_synced,
    }))
  }

  // Groups

  const fetchUserGroups = async () => {
    const res = await fetchGroupsAction()
    userGroups.value = res.data
  }

  const createGroup = async (row) => {
    const res = await createUserGroupAction(row)
    return res
  }

  const groupMembers = ref([])

  const fetchGroupById = async (id) => {
    const res = await fetchGroupByIdAction(id)

    const group = res.data
    if (!group) {
      return null
    }

    groupMembers.value = (group.sys_group_members || []).map((m) => {
      const member = {
        // group_member_id: m.group_member_id,
        user_id: m.user_id,
        username: m.username ?? '',
        full_name: [m.first_name, m.middle_name, m.last_name]
          .filter(Boolean)
          .join(' ')
          .trim(),
        position_title: m.position_title ?? '',
        user_role_id: m.user_role_id,
      }
      return member
    })

    return group
  }

  const updateGroup = async (id, row) => {
    const res = await updateUserGroupAction(id, row)
    return res
  }

  const deleteGroup = async (id) => await deleteUserGroupAction(id)

  const createMember = async (row) => {
    const res = await createMemberAction(row)
    return res
  }

  const removeGroupMember = async (groupId, userId, userRoleId) => {
    try {
      const payload = {
        user_group_id: groupId,
        user_id: userId,
        user_role_id: userRoleId,
      }

      const res = await removeGroupMemberAPI(payload)
      return res
    } catch (error) {
      throw error
    }
  }

  const downloadUserGroupTemplate = async () => {
    try {
      const res = await downloadTemplateUserGroupAPI()

      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'user-group-template.xlsx')
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      // Failed to download template
    }
  }

  const uploadUserGroup = async (row) => {
    try {
      const res = await uploadUserGroupAPI(row)
      return res
    } catch (error) {
      throw error
    }
  }

  const {
    update: updateSystemSettingsAction,
    isLoading: isUpdateSystemSettingsLoading,
  } = useCrudWrapper({
    update: updateSystemSettingsAPI,
  })

  // System Settings
  const updateSystemSettings = async (payload) => {
    const res = await updateSystemSettingsAction(payload)

    return res
  }

  // Roles

  const fetchUserRoles = async () => {
    const res = await fetchRolesAction()

    if (res.success) {
      userRoles.value = res.data.map((item) => ({
        role_id: item.role_id,
        name: item.name,
        description: item.description,
        is_active: item.is_active,
        is_deleted: item.is_deleted ?? 0,
      }))
    } else {
      userRoles.value = []
    }
  }

  const fetchRoleById = async (id) => {
    const res = await fetchRoleByIdAction(id)

    return res
  }

  const createRole = async (row) => await createUserRoleAction(row)

  const updateRole = async (id, row) => await updateUserRoleAction(id, row)

  const deleteRole = async (id) => await deleteUserRoleAction(id)

  const fetchSysModules = async () => {
    const res = await fetchSysModulesAction()

    userSysModules.value = res.data.map((module) => ({
      module_category_id: module.module_category_id,
      module: module.module,
      icon: module.icon,
      path: module.path,
      is_active: module.is_active,
      sub_modules: module.sub_modules.map((sub) => ({
        module_sub_category_id: sub.module_sub_category_id,
        sub_module: sub.sub_module,
        icon: sub.icon,
        path: sub.path,
        is_active: sub.is_active,
      })),
    }))
  }

  return {
    // Infos
    userInfos,
    isInfoLoading,
    fetchUserInfos,

    // Groups
    userGroups,
    isGroupLoading,
    fetchUserGroups,
    fetchGroupById,
    createGroup,
    updateGroup,
    deleteGroup,
    createMember,
    groupMembers,
    removeGroupMember,
    downloadUserGroupTemplate,
    uploadUserGroup,

    // Roles
    userRoles,
    isRoleLoading,
    fetchUserRoles,
    fetchRoleById,
    createRole,
    updateRole,
    deleteRole,

    // SysModules
    userSysModules,
    fetchSysModules,

    updateSystemSettings,
    isUpdateSystemSettingsLoading,
  }
})
