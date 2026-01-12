<!-- src/components/FormModals/CivilStatus.vue -->
<script setup>
import { toRefs, computed, ref, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { civilStatusStore } from '@/stores/civilStatusStore.js'
import { useModal } from '@/composables/useModal.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'

const { showModal } = useModal()

const store = civilStatusStore()
const { civilStatus } = storeToRefs(store)
const { createCivilStatusAction, updateCivilStatusAction, fetchCivilStatus } =
  store

const props = defineProps({
  form: Object,
  isEdit: Boolean,
})
const emit = defineEmits(['submit', 'close'])
const { form, isEdit } = toRefs(props)

const civilStatusInputRef = ref(null)

const handleClose = () => emit('close')

onMounted(async () => {
  // Focus on civil status input when modal opens
  await nextTick()
  if (civilStatusInputRef.value?.focus) {
    civilStatusInputRef.value.focus()
  }
})

const isCivilStatusDuplicate = computed(() => {
  if (!form.value?.civil_status?.trim()) return false

  if (
    isEdit.value &&
    form.value.civil_status.trim().toLowerCase() ===
      form.value.original_name?.toLowerCase()
  ) {
    return false
  }

  return civilStatus.value.some(
    (g) =>
      g.civil_status.toLowerCase() ===
      form.value.civil_status.trim().toLowerCase()
  )
})

const isFormValid = computed(() => {
  return (
    form.value.civil_status?.trim().length > 0 && !isCivilStatusDuplicate.value
  )
})

const handleSubmit = async () => {
  if (!isFormValid.value) return

  const confirmMessage = isEdit.value
    ? 'Are you sure you want to modify this civil status?\nThis action cannot be undone.'
    : "Are you sure you'd like to add this civil status?"

  const confirmed = await showModal(confirmMessage, '', 'warning', true)

  if (!confirmed) return

  try {
    let res

    if (isEdit.value) {
      res = await updateCivilStatusAction(form.value.id, {
        civil_status: form.value.civil_status.trim(),
        is_active: form.value.is_active ? 1 : 0,
      })

      if (res.success) {
        await fetchCivilStatus()
        await showModal(
          '<b>Civil Status Updated</b>',
          'Civil status updated successfully!',
          'success'
        )
        emit('submit', res.data)
        handleClose()
      } else {
        const msg =
          res?.error?.message?.error ||
          res?.error?.response?.data?.messages?.error ||
          res?.error?.response?.data?.messages?.message ||
          res?.error?.message ||
          'Failed to update civil status.'
        await showModal('<b>Update Failed</b>', msg, 'error')
      }
    } else {
      res = await createCivilStatusAction({
        civil_status: form.value.civil_status.trim(),
        is_active: form.value.is_active ? 1 : 0,
      })

      if (res.success) {
        await fetchCivilStatus()
        await showModal(
          '<b>Civil Status Created</b>',
          'Civil status added successfully!',
          'success'
        )
        emit('submit', res.data)
        handleClose()
      } else {
        const msg =
          res?.error?.message?.error ||
          res?.error?.response?.data?.messages?.error ||
          res?.error?.response?.data?.messages?.message ||
          res?.error?.message ||
          'Failed to create civil status.'
        await showModal('<b>Create Failed</b>', msg, 'error')
      }
    }
  } catch (err) {
    await showModal(
      '<b>Unexpected Error</b>',
      err?.response?.data?.messages?.error ||
        err?.response?.data?.messages?.message ||
        'Something went wrong. Please try again.',
      'error'
    )
  }
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-white/30 backdrop-blur-sm"
  >
    <div
      class="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md"
    >
      <h2 class="text-lg font-semibold mb-1">
        {{ isEdit ? 'Update civil status' : 'Add new civil status' }}
      </h2>
      <p v-if="!isEdit" class="text-sm text-gray-500 mb-4">
        Fill in the required details to proceed
      </p>
      <p v-else class="text-sm text-gray-500 mb-4">
        Review the information and ensure it's up to date.
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div class="relative">
          <InputWithFloatingLabel
            ref="civilStatusInputRef"
            class="mt-2 flex"
            v-model="form.civil_status"
            :fieldLabel="'Civil Status'"
          />

          <label
            for="group_name"
            class="absolute left-2 -top-2.5 font-normal bg-white px-1 text-sm text-blue-500 transition-all peer-placeholder-shown:top-2 peer-placeholder-shown:text-gray-400 peer-placeholder-shown:text-base peer-focus:-top-2.5 peer-focus:text-sm peer-focus:text-blue-500"
          >
            Civil Status
          </label>

          <p v-if="isCivilStatusDuplicate" class="text-red-500 text-sm mt-1">
            Civil Status already exists. Please choose another.
          </p>
        </div>

        <CheckToggleAndLabel
          class="flex-1"
          v-model="form.is_active"
          :toggle="true"
          :labelDetail="'Activate Civil Status'"
        />

        <div class="flex justify-between gap-2">
          <button
            type="button"
            @click="handleClose"
            class="w-1/2 border-1 text-gray-700 px-4 py-2 rounded dark:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="!isFormValid"
            :class="[
              'w-1/2 px-4 py-2 rounded font-medium transition-colors',
              !isFormValid
                ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer',
            ]"
          >
            {{ isEdit ? 'Update' : 'Save' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
