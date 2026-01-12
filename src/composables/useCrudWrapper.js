import { ref } from 'vue'

// NOTES:
// useCrudWrapper handles API interaction, should be stateless and composable.
// Store only manages state
// Components manage presentation and toasts, should only care about calling the store
// aside from reasons above, kaya gumagamit tayo ng crudWrapper - para dito nalang yung trycatch
// to get axios error -- return { success: true, data: res.data.data };

/**
 * A crud wrapper for API functions that handles CRUD requests.
 * @param {Function} api - The actual API function to be executed (e.g., createRoleAPI, updateRoleAPI, deleteRoleAPI).
 * @returns {Object} An object containing:
 *    isLoading state,
 *    error state,
 *    create,
 *    fetchAll, fetchOne (read)
 *    update,
 *    remove - (can't use delete keyword - 'delete' cannot be called on an identifier in strict mode.ts(1102)
 *    methods
 */

export const useCrudWrapper = (api) => {
  const isLoading = ref(false)
  const error = ref(null)

  const fetchAll = async () => {
    isLoading.value = true

    try {
      const res = await api.fetchAll()

      let extractedData

      // 1. Prioritize the nested `data` property, but only if it's an array.
      if (res.data && Array.isArray(res.data.data)) {
        extractedData = [...res.data.data]
      }
      // 2. Otherwise, check if the top-level `data` property is an array.
      else if (Array.isArray(res.data)) {
        extractedData = res.data
      } else if (
        res.data &&
        typeof res.data === 'object' &&
        !Array.isArray(res.data)
      ) {
        extractedData = res.data
      }

      // another else if block for
      // for test for session that doesnt kick out the user when cookies got expired
      else if (
        res.data &&
        typeof res.data === 'object' &&
        !Array.isArray(res.data)
      ) {
        extractedData = res.data
      }

      // 3. If neither is an array, the response format is unexpected.
      else {
        // Throw an error to be handled by the catch block.
        throw new Error('API response is not in the expected format.')
      }

      return { success: true, data: extractedData }
    } catch (err) {
      return {
        success: false,
        error: {
          status: err.response?.status || 500,
          // The AxiosError object has the message directly on it.
          message:
            err.response?.data?.message ||
            err.response?.data?.messages[0] ||
            err.response?.data?.messages?.error ||
            err.response?.data?.messages?.message ||
            err.message,
          raw: err,
        },
      }
    } finally {
      isLoading.value = false
    }
  }

  // src/composables/useCrudWrapper.js
  const fetchOne = async (id) => {
    isLoading.value = true
    try {
      if (id === undefined || id === null || id === '') {
        throw new Error('Missing id for fetchOne')
      }

      // ✅ pass the id through to your API function
      const res = await api.fetchOne(id)

      let extractedObject = null

      if (
        res.data &&
        typeof res.data === 'object' &&
        !Array.isArray(res.data)
      ) {
        extractedObject = res.data
      } else if (Array.isArray(res.data) && res.data.length > 0) {
        extractedObject = res.data[0]
      } else if (res.data?.data && typeof res.data.data === 'object') {
        extractedObject = Array.isArray(res.data.data)
          ? res.data.data[0]
          : res.data.data
      } else {
        extractedObject = res
      }

      if (extractedObject) {
        return {
          success: true,
          data: extractedObject?.data ?? extractedObject,
          message: extractedObject.message ?? 'Data as is',
        }
      } else {
        throw new Error(
          'Single resource not found or API response format is unexpected.'
        )
      }
    } catch (err) {
      return {
        success: false,
        error: {
          status: err.response?.status || 404,
          // The AxiosError object has the message directly on it.
          message:
            err.response?.data?.message ||
            err.response?.data?.messages[0] ||
            err.response?.data?.messages?.error ||
            err.response?.data?.messages?.message ||
            err.message,
          raw: err,
        },
      }
    } finally {
      isLoading.value = false
    }
  }

  const create = async (payload) => {
    try {
      const res = await api.create(payload)
      return { success: true, data: res.data }
    } catch (err) {
      return {
        success: false,
        error: {
          status: err.response?.status || 500,
          // The AxiosError object has the message directly on it.
          message:
            err.response?.data?.message ||
            err.response?.data?.messages[0] ||
            err.response?.data?.messages?.error ||
            err.response?.data?.messages?.message ||
            err.response?.data?.messages?.limitation ||
            err.message,
          raw: err,
        },
      }
    }
  }

  const update = async (id, payload) => {
    isLoading.value = true

    try {
      const res = await api.update(id, payload)
      return { success: true, data: res.data }
    } catch (err) {
      return {
        success: false,
        error: {
          status: err.response?.status || 500,
          // The AxiosError object has the message directly on it.
          message:
            err.response?.data?.message ||
            err.response?.data?.messages[0] ||
            err.response?.data?.messages?.error ||
            err.response?.data?.messages?.message ||
            err.response?.data?.messages?.limitation ||
            err.message,
          raw: err,
        },
      }
    } finally {
      isLoading.value = false
    }
  }

  const remove = async (id) => {
    try {
      const res = await api.delete(id)
      return { success: true, data: res.data }
    } catch (err) {
      return {
        success: false,
        error: {
          status: err.response?.status || 500,
          // The AxiosError object has the message directly on it.
          message:
            err.response?.data?.message ||
            err.response?.data?.messages[0] ||
            err.response?.data?.messages?.error ||
            err.response?.data?.messages?.message ||
            err.message,
          raw: err,
        },
      }
    }
  }

  return {
    fetchOne,
    fetchAll,
    create,
    update,
    remove,
    isLoading,
    error,
  }
}
