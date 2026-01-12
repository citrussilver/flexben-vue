import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'

import {
  getEmployeeFormAPI,
  getFlexbenPointsDetailsAPI,
  getEmployeeCivilStatusAPI,
  updateEmployeeCivilStatusAPI,
  getEmployeeCoverageTypeAPI,
  updateEmployeeCoverageTypeAPI,
  createDependentAPI,
  updateDependentAPI,
  deleteDependentAPI,
  deleteDependentsByGroupIdAPI,
  submitFlexbenFormAPI,
  uploadEnrollmentPdfAPI,
  downloadEnrollmentPdfAPI,
  resetEnrollmentFormAPI,
} from '@/https/employee-flexben-forms-api.js'
import { is } from 'date-fns/locale'

export const useEmployeeFlexbenFormStore = defineStore(
  'EmployeeFlexbenFormStore',
  () => {
    const employeeFlexbenForms = ref([])
    const flexbenPointsDetails = ref([])

    const {
      fetchAll: fetchEmployeeFormAction,
      isLoading: isFetchEmployeeFormLoading,
    } = useCrudWrapper({
      fetchAll: getEmployeeFormAPI,
    })

    const {
      create: createDependentAction,
      isLoading: isCreateDependentLoading,
    } = useCrudWrapper({
      create: createDependentAPI,
    })

    const {
      fetchAll: fetchEmployeeCivilStatusAction,
      isLoading: isFetchEmployeeCivilStatusLoading,
    } = useCrudWrapper({
      fetchAll: getEmployeeCivilStatusAPI,
    })

    const {
      update: updateEmployeeCivilStatusAction,
      isLoading: isUpdateEmployeeCivilStatusLoading,
    } = useCrudWrapper({
      update: updateEmployeeCivilStatusAPI,
    })

    const {
      fetchAll: fetchEmployeeCoverageTypeAction,
      isLoading: isFetchEmployeeCoverageTypeLoading,
    } = useCrudWrapper({
      fetchAll: getEmployeeCoverageTypeAPI,
    })

    const {
      update: updateEmployeeCoverageTypeAction,
      isLoading: isUpdateEmployeeCoverageTypeLoading,
    } = useCrudWrapper({
      update: updateEmployeeCoverageTypeAPI,
    })

    const {
      update: updateDependentAction,
      isLoading: isUpdateDependentLoading,
    } = useCrudWrapper({
      update: updateDependentAPI,
    })

    const {
      remove: deleteDependentAction,
      isLoading: isDeleteDependentLoading,
    } = useCrudWrapper({
      delete: deleteDependentAPI,
    })

    const {
      postApi: submitFlexbenFormAction,
      isLoading: isSubmitFlexbenFormLoading,
    } = useGenericWrapper(submitFlexbenFormAPI)

    const fetchEmployeeEnrollmentForm = async () => {
      const res = await fetchEmployeeFormAction()

      employeeFlexbenForms.value = res.data

      return res
    }

    const {
      postApi: fetchFlexbenPointsDetailsAction,
      isLoading: isFetchFlexbenPointsDetailsLoading,
    } = useGenericWrapper(getFlexbenPointsDetailsAPI)

    const fetchFlexbenPointsDetails = async (payload) => {
      const res = await fetchFlexbenPointsDetailsAction(payload)

      flexbenPointsDetails.value = res.data

      return res
    }

    const fetchAllEmployeeCivilStatus = async () => {
      const res = await fetchEmployeeCivilStatusAction()

      return res
    }

    const updateEmployeeCivilStatus = async (payload) => {
      const res = await updateEmployeeCivilStatusAction(payload)

      return res
    }

    const fetchEmployeeCoverageType = async () => {
      const res = await fetchEmployeeCoverageTypeAction()

      return res
    }

    const updateEmployeeCoverageType = async (payload) => {
      const res = await updateEmployeeCoverageTypeAction(payload)

      return res
    }

    const createDependent = async (payload) => {
      const res = await createDependentAction(payload)

      return res
    }

    const updateDependent = async (id, payload) => {
      const res = await updateDependentAction(id, payload)

      return res
    }

    const removeDependent = async (id) => {
      const res = await deleteDependentAction(id)

      return res
    }

    const {
      postApi: deleteDependentsByGroupIdAction,
      isLoading: isDeleteDependentsByGroupIdLoading,
    } = useGenericWrapper(deleteDependentsByGroupIdAPI)

    const deleteDependentsByGroupId = async (payload) => {
      const res = await deleteDependentsByGroupIdAction(payload)

      return res
    }

    const submitFlexbenForm = async (payload) => {
      const res = await submitFlexbenFormAction(payload)

      return res
    }

    const {
      postApi: uploadEnrollmentPDFAction,
      isLoading: isUploadEnrollmentPDFLoading,
    } = useGenericWrapper(uploadEnrollmentPdfAPI)

    const uploadEnrollmentPDF = async (payload) => {
      const res = await uploadEnrollmentPDFAction(payload)
      return res
    }

    const {
      postApi: downloadEnrollmentPDFAction,
      isLoading: isDownloadEnrollmentPDFLoading,
    } = useGenericWrapper(downloadEnrollmentPdfAPI)

    const downloadEnrollmentPDF = async (payload) => {
      const res = await downloadEnrollmentPDFAction(payload)
      return res
    }

    const {
      putApi: resetEnrollmentFormAction,
      isLoading: isResetEnrollmentFormLoading,
    } = useGenericWrapper(resetEnrollmentFormAPI)

    const resetEnrollmentForm = async (id) => {
      // payload is not needed on this case
      const res = await resetEnrollmentFormAction(id)

      return res
    }

    return {
      employeeFlexbenForms,
      isFetchEmployeeFormLoading,
      fetchEmployeeEnrollmentForm,
      isFetchFlexbenPointsDetailsLoading,
      fetchFlexbenPointsDetails,
      isFetchEmployeeCivilStatusLoading,
      fetchAllEmployeeCivilStatus,
      isUpdateEmployeeCivilStatusLoading,
      updateEmployeeCivilStatus,
      isFetchEmployeeCoverageTypeLoading,
      fetchEmployeeCoverageType,
      isUpdateEmployeeCoverageTypeLoading,
      updateEmployeeCoverageType,
      isCreateDependentLoading,
      createDependent,
      isUpdateDependentLoading,
      updateDependent,
      isDeleteDependentLoading,
      removeDependent,
      isDeleteDependentsByGroupIdLoading,
      deleteDependentsByGroupId,
      isSubmitFlexbenFormLoading,
      submitFlexbenForm,
      isUploadEnrollmentPDFLoading,
      uploadEnrollmentPDF,
      isDownloadEnrollmentPDFLoading,
      downloadEnrollmentPDF,
      isResetEnrollmentFormLoading,
      resetEnrollmentForm,
    }
  }
)
