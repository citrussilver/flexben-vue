// resources/js/composables/useCrud.js

import { ref } from 'vue'
import { useModal } from './useModal'
import { useToast } from '@/composables/useToast'

export function useCrud(defaultForm, options = {}) {
  const { showModal: confirmModal } = useModal()
  const { handleShowToast } = useToast()

  const isEditMode = ref(false)
  const currentId = ref(null)
  const showModal = ref(false)
  const form = ref({ ...defaultForm })

  const resetForm = () => {
    form.value = { ...defaultForm }
    currentId.value = null
    isEditMode.value = false
  }

  const openCreateModal = () => {
    resetForm()
    showModal.value = true
  }

  const openEditModal = (row) => {
    isEditMode.value = true
    currentId.value = row.user_group_id
    form.value = {
      group_name: row.group_name,
      user_role_id: String(row.user_role_id),
      is_active: String(row.is_active),
    }
    showModal.value = true
  }

  const closeModal = () => {
    showModal.value = false
    resetForm()
  }

  return {
    isEditMode,
    currentId,
    showModal,
    form,
    openCreateModal,
    openEditModal,
    resetForm,
    closeModal,
  }
}
