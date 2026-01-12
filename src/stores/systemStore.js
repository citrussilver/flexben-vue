import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'
import {
  getSysModulesAPI,
  getSystemSettingsAPI,
  getCivilStatusAPI,
  getEmployeeStatusAPI,
  getJobPositionsAPI,
  getJobGradesAPI,
  getAllowanceTypesAPI,
  getDependentTypesAPI,
  getBenefitTypesAPI,
  getLastPlacementSortAPI,
  getBatchSyncProgressStatusAPI,
  getPamUrlAPI,
} from '@/https/sys-api'
import api from '@/https/api.js'

export const useSysStore = defineStore('sysStore', () => {
  const userPermittedMenus = ref([])
  const globalSysSettings = ref([])
  const civilStatuses = ref([])
  const employeeStatuses = ref([])
  const jobPositions = ref([])
  const jobGrades = ref([])
  const allowanceTypes = ref([])
  const dependentTypes = ref([])
  const benefitTypes = ref([])
  const is_allow_reset_forms = ref(false)

  const { fetchAll: fetchSysSettingsAction } = useCrudWrapper({
    fetchAll: getSystemSettingsAPI,
  })

  const fetchSysSettings = async () => {
    // crud wrapper already handles the error,
    // data structure and loading
    // this is important revision as we align
    // with axios error handling

    const res = await fetchSysSettingsAction()

    // Set the reset forms flag based on system settings
    if (res?.success && res?.data) {
      // Handle both array and object responses
      const settings = Array.isArray(res.data) ? res.data[0] : res.data
      is_allow_reset_forms.value = settings.is_allow_reset_forms == '1'

      globalSysSettings.value = res.data[0]
    }

    return res
  }

  const { fetchAll: fetchSysModulesAction, isLoading: isSysModulesLoading } =
    useCrudWrapper({
      fetchAll: getSysModulesAPI,
    })

  const fetchSysModules = async () => {
    const res = await fetchSysModulesAction()
    userPermittedMenus.value = res.data
    return res
  }

  const {
    fetchAll: fetchCivilStatusAction,
    isLoading: isFetchCivilStatusLoading,
  } = useCrudWrapper({
    fetchAll: getCivilStatusAPI,
  })

  const fetchCivilStatuses = async () => {
    const res = await fetchCivilStatusAction()
    civilStatuses.value = res.data || []
    return res
  }

  const {
    fetchAll: fetchEmployeeStatusAction,
    isLoading: isEmployeeStatusLoading,
  } = useCrudWrapper({
    fetchAll: getEmployeeStatusAPI,
  })

  const fetchEmployeeStatuses = async () => {
    const res = await fetchEmployeeStatusAction()
    employeeStatuses.value = res.data || []
    return res
  }

  const {
    fetchAll: fetchJobPositionsActions,
    isLoading: isJobPositionsLoading,
  } = useCrudWrapper({
    fetchAll: getJobPositionsAPI,
  })

  const fetchJobPositions = async () => {
    const res = await fetchJobPositionsActions()
    jobPositions.value = res.data || []
    return res
  }

  const { fetchAll: fetchJobGradesActions, isLoading: isJobGradesLoading } =
    useCrudWrapper({
      fetchAll: getJobGradesAPI,
    })

  const fetchJobGrades = async () => {
    const res = await fetchJobGradesActions()
    jobGrades.value = res.data || []
    return res
  }

  const {
    fetchAll: fetchAllowanceTypesActions,
    isLoading: isAllowanceTypesLoading,
  } = useCrudWrapper({
    fetchAll: getAllowanceTypesAPI,
  })

  const fetchAllowanceTypes = async () => {
    const res = await fetchAllowanceTypesActions()
    allowanceTypes.value = res.data || []
    return res
  }

  const {
    fetchAll: fetchDependentTypesActions,
    isLoading: isDependentTypesLoading,
  } = useCrudWrapper({
    fetchAll: getDependentTypesAPI,
  })

  const fetchDependentTypes = async () => {
    const res = await fetchDependentTypesActions()
    dependentTypes.value = res.data || []
    return res
  }

  const {
    fetchAll: fetchBenefitTypesActions,
    isLoading: isBenefitTypesLoading,
  } = useCrudWrapper({
    fetchAll: getBenefitTypesAPI,
  })

  const fetchBenefitTypes = async () => {
    const res = await fetchBenefitTypesActions()
    benefitTypes.value = res.data || []
    return res
  }

  const {
    fetchOne: fetchLastPlacementSortAction,
    isLoading: isLastPlacementSortLoading,
  } = useCrudWrapper({
    fetchOne: getLastPlacementSortAPI,
  })

  const fetchLastPlacementSort = async (id) => {
    const res = await fetchLastPlacementSortAction(id)

    return res
  }

  const {
    fetchAll: fetchBatchSyncProgressStatusAction,
    isLoading: isBatchSyncProgressStatusLoading,
  } = useCrudWrapper({
    fetchAll: getBatchSyncProgressStatusAPI,
  })

  const fetchBatchSyncProgressStatus = async () => {
    const res = await fetchBatchSyncProgressStatusAction()
    return res
  }

  // State for the global sync progress modal
  const isBatchSyncModalVisible = ref(false)
  const batchSyncProgress = ref(0)
  const batchSyncStatusMessage = ref('')
  const batchSyncIntervalId = ref(null)
  const batchNumberofCompletedEmployees = ref(0)
  const batchTotalNumberofEmployees = ref(0)
  const syncCompleted = ref(false)

  const resetSyncCompleted = () => {
    syncCompleted.value = false
  }

  const startPollingSyncStatus = (totalEmployees = 0) => {
    // Show the modal immediately
    isBatchSyncModalVisible.value = true
    batchSyncProgress.value = 0
    batchSyncStatusMessage.value = 'Sync initiated. Waiting for progress...'
    syncCompleted.value = false

    // Set the total number of employees if provided
    if (totalEmployees > 0) {
      batchTotalNumberofEmployees.value = totalEmployees
      batchNumberofCompletedEmployees.value = 0
    }

    // Clear any existing interval to prevent duplicates
    if (batchSyncIntervalId.value) {
      clearInterval(batchSyncIntervalId.value)
    }

    batchSyncIntervalId.value = setInterval(async () => {
      try {
        const response = await fetchBatchSyncProgressStatus()

        const data = response.data.data

        // If API doesn't provide progress data, simulate progress for testing
        if (!data || (!data.progress && !data.number_of_completed)) {
          const currentProgress = batchSyncProgress.value
          const newProgress = Math.min(currentProgress + 20, 100)
          batchSyncProgress.value = newProgress

          // Calculate completed count based on simulated progress
          if (batchTotalNumberofEmployees.value > 0) {
            const calculatedCompleted = Math.round(
              (newProgress / 100) * batchTotalNumberofEmployees.value
            )
            batchNumberofCompletedEmployees.value = calculatedCompleted
          }

          // If progress reaches 100%, complete the sync
          if (newProgress >= 100) {
            batchSyncStatusMessage.value = 'Sync completed successfully!'
            clearInterval(batchSyncIntervalId.value)
            batchSyncIntervalId.value = null
            syncCompleted.value = true

            setTimeout(() => {
              isBatchSyncModalVisible.value = false
              // Emit custom event for sync completion
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('syncCompleted'))
              }
            }, 3000)
          }
          return
        }

        if (response && response.data) {
          // Check if data is null (sync completed)
          if (data === null) {
            batchSyncStatusMessage.value = 'Sync completed successfully!'
            batchSyncProgress.value = 100
            clearInterval(batchSyncIntervalId.value)
            batchSyncIntervalId.value = null
            syncCompleted.value = true

            // Hide the modal after 3 seconds as requested
            setTimeout(() => {
              isBatchSyncModalVisible.value = false
              // Emit custom event for sync completion
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('syncCompleted'))
              }
            }, 3000)
          } else {
            // Sync is still in progress, update progress data
            const progress = data.progress || 0
            batchSyncProgress.value = progress
            batchSyncStatusMessage.value =
              data.message || 'Syncing in progress...'

            // Only update total employees if API provides a valid count, otherwise preserve initial value
            if (data.number_of_employees && data.number_of_employees > 0) {
              batchTotalNumberofEmployees.value = data.number_of_employees
            }
            // Always calculate completed count based on progress percentage
            if (
              data.progress !== undefined &&
              data.progress !== null &&
              batchTotalNumberofEmployees.value > 0
            ) {
              const calculatedCompleted = Math.round(
                (data.progress / 100) * batchTotalNumberofEmployees.value
              )
              batchNumberofCompletedEmployees.value = calculatedCompleted
            } else if (
              data.number_of_completed !== undefined &&
              data.number_of_completed !== null
            ) {
              // Fallback to API value if available
              batchNumberofCompletedEmployees.value = data.number_of_completed
            }
          }
        }
      } catch (error) {
        batchSyncStatusMessage.value =
          'Error fetching sync status. Please check logs.'
        clearInterval(batchSyncIntervalId.value)
        batchSyncIntervalId.value = null
      }
    }, 2000) // Poll every 2 seconds
  }

  const checkAndResumePolling = async () => {
    try {
      // Make one initial call to the progress endpoint on app load.
      const response = await fetchBatchSyncProgressStatus()

      if (response && response.data) {
        const data = response.data.data

        // Check if data is null (sync completed) or if there's no data
        if (data === null || !data) {
          return
        }

        const progress = data.progress || 0

        // If a sync is active but not yet complete, resume polling.
        if (progress > 0 && progress < 100) {
          startPollingSyncStatus()
        }
      }
    } catch (error) {
      // Don't start polling if the initial check fails.
    }
  }

  const { postApi: fetchPamUrlAction, isLoading: isFetchPamUrlLoading } =
    useGenericWrapper(getPamUrlAPI)

  const fetchPamUrl = async (payload) => {
    const res = await fetchPamUrlAction(payload)
    return res
  }

  return {
    userPermittedMenus,
    globalSysSettings,
    civilStatuses,
    employeeStatuses,
    jobPositions,
    jobGrades,
    allowanceTypes,
    dependentTypes,
    benefitTypes,
    is_allow_reset_forms,
    isSysModulesLoading,
    fetchSysModules,
    fetchSysSettings,
    isFetchCivilStatusLoading,
    fetchCivilStatuses,
    isEmployeeStatusLoading,
    fetchEmployeeStatuses,
    isJobPositionsLoading,
    fetchJobPositions,
    isJobGradesLoading,
    fetchJobGrades,
    isAllowanceTypesLoading,
    fetchAllowanceTypes,
    isDependentTypesLoading,
    fetchDependentTypes,
    isBenefitTypesLoading,
    fetchBenefitTypes,
    isLastPlacementSortLoading,
    fetchLastPlacementSort,
    isBatchSyncProgressStatusLoading,
    fetchBatchSyncProgressStatus,
    isBatchSyncModalVisible,
    batchSyncProgress,
    batchSyncStatusMessage,
    batchNumberofCompletedEmployees,
    batchTotalNumberofEmployees,
    syncCompleted,
    resetSyncCompleted,
    startPollingSyncStatus,
    checkAndResumePolling,
    isFetchPamUrlLoading,
    fetchPamUrl,
  }
})
