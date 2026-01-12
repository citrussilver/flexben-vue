import { defineStore } from 'pinia'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'
import {
  updatePasswordAPI,
  updatePasswordViaTokenAPI,
  resetPasswordAPI,
  verifyResetLinkAPI,
  updateIsNewUserAPI,
} from '@/https/profile-api.js'

export const useProfileStore = defineStore('profileStore', () => {
  const { postApi: updatePasswordAction, isLoading: isUpdatePasswordLoading } =
    useGenericWrapper(updatePasswordAPI)

  const {
    postApi: updatePasswordViaTokenAction,
    isLoading: isUpdatePasswordViaTokenLoading,
  } = useGenericWrapper(updatePasswordViaTokenAPI)

  const { postApi: resetPasswordAction, isLoading: isResetPasswordLoading } =
    useGenericWrapper(resetPasswordAPI)

  const { postApi: verifyResetLinkAction, isLoading: isVerifyPasswordLoading } =
    useGenericWrapper(verifyResetLinkAPI)

  const {
    postApi: updateIsNewUserAction,
    isLoading: isUpdateIsNewUserLoading,
  } = useGenericWrapper(updateIsNewUserAPI)

  const updatePassword = async (payload) => {
    const res = await updatePasswordAction(payload)
    return res
  }

  const updatePasswordViaToken = async (payload) => {
    const res = await updatePasswordViaTokenAction(payload)
    return res
  }

  const resetPassword = async (payload) => {
    const res = await resetPasswordAction(payload)
    return res
  }

  const verifyResetLink = async (payload) => {
    const res = await verifyResetLinkAction(payload)
    return res
  }

  const updateIsNewUser = async (payload) => {
    const res = await updateIsNewUserAction(payload)
    return res
  }

  return {
    isUpdatePasswordLoading,
    updatePassword,
    isUpdatePasswordViaTokenLoading,
    updatePasswordViaToken,
    isResetPasswordLoading,
    resetPassword,
    isVerifyPasswordLoading,
    verifyResetLink,
    isUpdateIsNewUserLoading,
    updateIsNewUser,
  }
})
