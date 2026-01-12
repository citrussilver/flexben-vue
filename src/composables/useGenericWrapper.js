import { ref } from 'vue'
/**
 * A generic wrapper for API functions that handle POST requests.
 * @param {Function} api - The actual API function to be executed (e.g., resetPasswordAPI).
 * @returns {Object} An object containing isLoading state, error state, and the postApi method.
 */

export const useGenericWrapper = (apiFunction) => {
  const isLoading = ref(false)
  const isLoadingNoPayload = ref(false)
  const error = ref(null)

  const postApi = async (payload) => {
    isLoading.value = true

    // DEBUG

    // Add a check to ensure what we received is actually a function
    if (typeof apiFunction !== 'function') {
      const err = {
        status: 500,
        message: 'The provided API handler is not a function.',
        raw: new TypeError('apiFunction is not a function in wrapper'),
      }
      error.value = err
      isLoading.value = false
      return { success: false, error: err }
    }

    try {
      const res = await apiFunction(payload)
      return { success: true, data: res.data, status: res.status }
    } catch (error) {
      const responseData = error.response?.data || {}
      // Log detailed error information for debugging
      // console.error('🔴 useGenericWrapper postApi error:', {
      //   message: error.message,
      //   code: error.code,
      //   response: error.response ? {
      //     status: error.response.status,
      //     statusText: error.response.statusText,
      //     data: error.response.data,
      //   } : null,
      //   request: error.request ? {
      //     url: error.config?.url,
      //     method: error.config?.method,
      //     baseURL: error.config?.baseURL,
      //   } : null,
      // })

      // Structured error object for better error handling in components.
      return {
        success: false,
        // data: responseData,
        error: {
          status: error.response?.status || 500,
          message:
            error.response?.data?.message ||
            error.response?.data?.messages?.error ||
            error.response?.data?.messages?.message ||
            error.message ||
            'Unknown error',
          raw: error,
        },
      }
    } finally {
      // CRUCIAL: Set loading to false after everything is done
      isLoading.value = false
      // DEBUG
    }
  }

  const getApi = async (payload) => {
    isLoading.value = true

    // DEBUG

    // Add a check to ensure what we received is actually a function
    if (typeof apiFunction !== 'function') {
      const err = {
        status: 500,
        message: 'The provided API handler is not a function.',
        raw: new TypeError('apiFunction is not a function in wrapper'),
      }
      error.value = err
      isLoading.value = false
      return { success: false, error: err }
    }

    try {
      const res = await apiFunction(payload)
      return { success: true, data: res.data, status: res.status }
    } catch (error) {
      const responseData = error.response?.data || {}
      // Structured error object for better error handling in components.
      return {
        success: false,
        // data: responseData,
        error: {
          status: error.response?.status || 500,
          message:
            error.response?.data?.message ||
            error.response?.data?.messages?.error ||
            error.response?.data?.messages?.message ||
            'Unknown error',
          raw: error,
        },
      }
    } finally {
      // CRUCIAL: Set loading to false after everything is done
      isLoading.value = false
      // DEBUG
    }
  }

  const getNoParameterApi = async () => {
    isLoadingNoPayload.value = true

    // DEBUG

    // Add a check to ensure what we received is actually a function
    if (typeof apiFunction !== 'function') {
      const err = {
        status: 500,
        message:
          'The provided API handler for getNoParameterApi is not a function.',
        raw: new TypeError('apiFunction is not a function in wrapper'),
      }
      error.value = err
      isLoadingNoPayload.value = false
      return { success: false, error: err }
    }

    try {
      const res = await apiFunction()
      return { success: true, data: res.data, status: res.status }
    } catch (error) {
      const responseData = error.response?.data || {}
      // Structured error object for better error handling in components.
      return {
        success: false,
        data: responseData,
        error: {
          status: error.response?.status || 500,
          message:
            error.response?.data?.message ||
            error.response?.data?.messages?.error ||
            error.response?.data?.messages?.message ||
            'Unknown error',
          raw: error,
        },
      }
    } finally {
      // CRUCIAL: Set loading to false after everything is done
      isLoadingNoPayload.value = false
      // DEBUG
    }
  }

  const postNoParameterApi = async () => {
    isLoadingNoPayload.value = true

    // DEBUG

    // Add a check to ensure what we received is actually a function
    if (typeof apiFunction !== 'function') {
      const err = {
        status: 500,
        message:
          'The provided API handler for postNoParameterAPi is not a function.',
        raw: new TypeError('apiFunction is not a function in wrapper'),
      }
      error.value = err
      isLoadingNoPayload.value = false
      return { success: false, error: err }
    }

    try {
      const res = await apiFunction()
      return { success: true, data: res.data, status: res.status }
    } catch (error) {
      const responseData = error.response?.data || {}
      // Structured error object for better error handling in components.
      return {
        success: false,
        data: responseData,
        error: {
          status: error.response?.status || 500,
          message:
            error.response?.data?.message ||
            error.response?.data?.messages?.error ||
            error.response?.data?.messages?.message ||
            'Unknown error',
          raw: error,
        },
      }
    } finally {
      // CRUCIAL: Set loading to false after everything is done
      isLoadingNoPayload.value = false
      // DEBUG
    }
  }

  const putApi = async (id) => {
    isLoading.value = true

    // DEBUG

    // Add a check to ensure what we received is actually a function
    if (typeof apiFunction !== 'function') {
      const err = {
        status: 500,
        message: 'The provided API handler is not a function.',
        raw: new TypeError('apiFunction is not a function in wrapper'),
      }
      error.value = err
      isLoading.value = false
      return { success: false, error: err }
    }

    try {
      const res = await apiFunction(id)
      return { success: true, data: res.data, status: res.status }
    } catch (error) {
      const responseData = error.response?.data || {}
      // Structured error object for better error handling in components.
      return {
        success: false,
        // data: responseData,
        error: {
          status: error.response?.status || 500,
          message:
            error.response?.data?.message ||
            error.response?.data?.messages?.error ||
            error.response?.data?.messages?.message ||
            'Unknown error',
          raw: error,
        },
      }
    } finally {
      // CRUCIAL: Set loading to false after everything is done
      isLoading.value = false
      // DEBUG
    }
  }

  return {
    error,
    isLoading,
    postApi,
    putApi,
    isLoadingNoPayload,
    postNoParameterApi,
    getApi,
    getNoParameterApi,
  }
}
