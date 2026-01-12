import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'
import { useApiDownload } from '@/composables/useApiDownload.js'

import {
  readAllUsersAPI,
  readUserByIdAPI,
  readUserFromPathsByEmpIdAPI,
  createUserAPI,
  syncAllAPI,
  batchSyncAPI,
  uploadUserAPI,
  updateUserAPI,
  deleteUserAPI,
  downloadUserExcelAPI,
} from '@/https/users-api.js'

export const useUserStore = defineStore('userStore', () => {
  const users = ref([])
  const usersMappedFields = ref([])
  const usersCount = ref(0)

  const lastInsertedUserId = ref(null)

  const {
    fetchOne: readUserFromPathsByEmpIdAction,
    isLoading: isIndividualManualSyncLoading,
  } = useCrudWrapper({
    fetchOne: readUserFromPathsByEmpIdAPI,
  })

  const { postApi: readAllUsersAction, isLoading: isFetchAllUsersLoading } =
    useGenericWrapper(readAllUsersAPI)

  const { fetchOne: readUserByIdAction, isLoading: isFetchUserByIdLoading } =
    useCrudWrapper({
      fetchOne: readUserByIdAPI,
    })

  const { create: createUserAction, isLoading: isCreateUserLoading } =
    useCrudWrapper({
      create: createUserAPI,
    })

  const { postNoParameterApi: syncAllAction, isLoading: isSyncAllLoading } =
    useGenericWrapper(syncAllAPI)

  const { postApi: batchSyncAction, isLoading: isBatchSyncLoading } =
    useGenericWrapper(batchSyncAPI)

  const { postApi: uploadUserAction, isLoading: isUploadUserLoading } =
    useGenericWrapper(uploadUserAPI)

  const { postApi: updateUserAction, isLoading: isUpdateUserLoading } =
    useGenericWrapper(updateUserAPI)

  const { remove: deleteUserAction, isLoading: isDeleteUserLoading } =
    useCrudWrapper({
      delete: deleteUserAPI,
    })

  const {
    download: downloadUserExcelAction,
    isLoading: isdownloadUserExcelLoading,
    error: downloadUserExcelError,
  } = useApiDownload(downloadUserExcelAPI)

  const fetchAllUsers = async (payload) => {
    // const res = await readAllUsersAction(payload)

    // users.value = res.data

    // return res

    try {
      const res = await readAllUsersAction(payload)

      // Check for different possible response structures
      let dataArray = null
      let totalRecords = 0
      let currentPageNum = payload?.page || 1
      let pageSizeNum = payload?.limit || 10

      // Check if response has pagination object (preferred structure)
      if (
        res.data &&
        res.data.pagination &&
        res.data.data &&
        Array.isArray(res.data.data)
      ) {
        dataArray = res.data.data
        totalRecords = res.data.pagination.total_records || 0
        currentPageNum = res.data.pagination.current_page || payload?.page || 1
        pageSizeNum = res.data.pagination.per_page || payload?.limit || 10
      }
      // Check if response has pagination object at root level
      else if (res.pagination && res.data && Array.isArray(res.data)) {
        dataArray = res.data
        totalRecords = res.pagination.total_records || 0
        currentPageNum = res.pagination.current_page || payload?.page || 1
        pageSizeNum = res.pagination.per_page || payload?.limit || 10
      }
      // Try other possible response structures
      else if (res.data && Array.isArray(res.data)) {
        dataArray = res.data
        totalRecords = res.total || res.data.length
        currentPageNum = res.currentPage || payload?.page || 1
        pageSizeNum = res.pageSize || payload?.limit || 10
      } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
        dataArray = res.data.data
        totalRecords = res.data.total || res.data.data.length
        currentPageNum = res.data.currentPage || payload?.page || 1
        pageSizeNum = res.data.pageSize || payload?.limit || 10
      } else if (Array.isArray(res)) {
        dataArray = res
        totalRecords = res.length
      } else {
        usersMappedFields.value = []
        return { data: [], total: 0, currentPage: 1, totalPages: 0 }
      }

      users.value = res.data

      // Return pagination metadata if available
      const result = {
        data: res.data,
        total: totalRecords,
        currentPage: currentPageNum,
        totalPages: Math.ceil(totalRecords / pageSizeNum),
        pageSize: pageSizeNum,
      }
      return result
    } catch (error) {
      usersMappedFields.value = []
      return { data: [], total: 0, currentPage: 1, totalPages: 0 }
    }
  }

  const fetchAllUsersMappedFields = async (payload) => {
    try {
      const res = await readAllUsersAction(payload)

      // Check for different possible response structures
      let dataArray = null
      let totalRecords = 0
      let currentPageNum = payload?.page || 1
      let pageSizeNum = payload?.limit || 10

      // Check if response has pagination object (preferred structure)
      if (
        res.data &&
        res.data.pagination &&
        res.data.data &&
        Array.isArray(res.data.data)
      ) {
        dataArray = res.data.data

        totalRecords = res.data.pagination.total_records || 0
        currentPageNum = res.data.pagination.current_page || payload?.page || 1
        pageSizeNum = res.data.pagination.per_page || payload?.limit || 10
      }
      // Check if response has pagination object at root level
      else if (res.pagination && res.data && Array.isArray(res.data)) {
        dataArray = res.data
        totalRecords = res.pagination.total_records || 0
        currentPageNum = res.pagination.current_page || payload?.page || 1
        pageSizeNum = res.pagination.per_page || payload?.limit || 10
      }
      // Try other possible response structures
      else if (res.data && Array.isArray(res.data)) {
        dataArray = res.data
        totalRecords = res.total || res.data.length
        currentPageNum = res.currentPage || payload?.page || 1
        pageSizeNum = res.pageSize || payload?.limit || 10
      } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
        dataArray = res.data.data
        totalRecords = res.data.total || res.data.data.length
        currentPageNum = res.data.currentPage || payload?.page || 1
        pageSizeNum = res.data.pageSize || payload?.limit || 10
      } else if (Array.isArray(res)) {
        dataArray = res
        totalRecords = res.length
      } else {
        usersMappedFields.value = []
        return { data: [], total: 0, currentPage: 1, totalPages: 0 }
      }

      const mappedData = dataArray
        // .filter(item => item.is_active == '1')
        .map((item) => ({
          user_id: item.user_id,
          employee_num: item.employee_num,
          username: item.username,
          full_name: [item.first_name, item.last_name]
            .filter(Boolean)
            .join(' ')
            .trim(),
          is_active: item.is_active,
          last_synced: item.last_synced,
          is_syncable: item.is_syncable,
        }))

      usersMappedFields.value = mappedData

      // usersCount.value = mappedData.filter(item => item.is_active == '1').length

      usersCount.value = totalRecords

      // Return pagination metadata if available
      const result = {
        data: usersMappedFields.value,
        total: totalRecords,
        currentPage: currentPageNum,
        totalPages: Math.ceil(totalRecords / pageSizeNum),
        pageSize: pageSizeNum,
      }

      return result
    } catch (error) {
      usersMappedFields.value = []
      return { data: [], total: 0, currentPage: 1, totalPages: 0 }
    }
  }

  const fetchUserById = async (id) => {
    const res = await readUserByIdAction(id)

    return res
  }

  const individualManualSyncByEmployeeId = async (employeeNumber) => {
    const res = await readUserFromPathsByEmpIdAction(employeeNumber)

    return res
  }

  const createUser = async (payload) => {
    const res = await createUserAction(payload)

    // store the last inserted user id
    // lastInsertedUserId.value = res.data.user_id

    return res
  }

  const syncAllEmployees = async () => {
    const res = await syncAllAction()

    return res
  }

  const batchSync = async (payload) => {
    const res = await batchSyncAction(payload)
    return res
  }

  const importUsers = async (payload) => {
    const res = await uploadUserAction(payload)
    return res
  }

  const updateUser = async (id, row) => {
    const payload = { id: id, payload: row }
    const res = await updateUserAction(payload)
    return res
  }

  const deleteUser = async (id) => {
    const res = await deleteUserAction(id)
    return res
  }

  const downloadUserExcelTemplate = async () => {
    const res = await downloadUserExcelAction('users_template.xlsx')
    return res
  }

  return {
    users,
    usersMappedFields,
    usersCount,
    isFetchAllUsersLoading,
    fetchAllUsers,
    fetchAllUsersMappedFields,
    isFetchUserByIdLoading,
    fetchUserById,
    isIndividualManualSyncLoading,
    individualManualSyncByEmployeeId,
    isCreateUserLoading,
    createUser,
    isSyncAllLoading,
    syncAllEmployees,
    isBatchSyncLoading,
    batchSync,
    isUploadUserLoading,
    importUsers,
    isUpdateUserLoading,
    updateUser,
    isDeleteUserLoading,
    deleteUser,
    isdownloadUserExcelLoading,
    downloadUserExcelTemplate,
  }
})
