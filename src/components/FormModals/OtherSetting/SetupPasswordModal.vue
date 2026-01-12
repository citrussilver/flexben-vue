<!-- src/components/FormModals/OtherSetting/SetupPasswordModal.vue -->

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useModal } from '@/composables/useModal.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import {
  getSystemSettingsAPI,
  updateSystemSettingsAPI,
} from '@/https/user-management-api.js'

const props = defineProps({
  isEdit: { type: Boolean, default: false },
  useDefaults: { type: Boolean, default: false },
  defaultValues: {
    type: Object,
    default: () => ({
      minimum_length: 9,
      uppercase_letter: 1,
      lowercase_letter: 1,
      numeric: 1,
      symbols: 1,
    }),
  },
})
const emit = defineEmits(['close', 'updated'])

const { showModal } = useModal()

const form = ref({
  minimum_length: '',
  uppercase_letter: '',
  lowercase_letter: '',
  numeric: '',
  symbols: '',
})

const isSaving = ref(false)
const minimumLengthInputRef = ref(null)

const isFormValid = computed(() => {
  const {
    minimum_length,
    uppercase_letter,
    lowercase_letter,
    numeric,
    symbols,
  } = form.value

  return (
    minimum_length !== '' &&
    !isNaN(Number(minimum_length)) &&
    Number(minimum_length) > 0 &&
    uppercase_letter !== '' &&
    !isNaN(Number(uppercase_letter)) &&
    Number(uppercase_letter) >= 0 &&
    lowercase_letter !== '' &&
    !isNaN(Number(lowercase_letter)) &&
    Number(lowercase_letter) >= 0 &&
    numeric !== '' &&
    !isNaN(Number(numeric)) &&
    Number(numeric) >= 0 &&
    symbols !== '' &&
    !isNaN(Number(symbols)) &&
    Number(symbols) >= 0
  )
})

onMounted(async () => {
  if (props.useDefaults) {
    // Use default values instead of loading from API
    form.value.minimum_length = props.defaultValues.minimum_length
    form.value.uppercase_letter = props.defaultValues.uppercase_letter
    form.value.lowercase_letter = props.defaultValues.lowercase_letter
    form.value.numeric = props.defaultValues.numeric
    form.value.symbols = props.defaultValues.symbols
  } else {
    try {
      const { data } = await getSystemSettingsAPI()

      if (Array.isArray(data) && data.length > 0) {
        const settings = data[0]

        form.value.minimum_length = settings.minimum_length
        form.value.uppercase_letter = settings.uppercase_letter
        form.value.lowercase_letter = settings.lowercase_letter
        form.value.numeric = settings.numeric
        form.value.symbols = settings.symbols
      }
    } catch (err) {}
  }

  // Focus on minimum length input when modal opens
  await nextTick()
  if (minimumLengthInputRef.value?.focus) {
    minimumLengthInputRef.value.focus()
  }
})

const handleClose = () => emit('close')

const resetToDefaults = () => {
  form.value.minimum_length = props.defaultValues.minimum_length
  form.value.uppercase_letter = props.defaultValues.uppercase_letter
  form.value.lowercase_letter = props.defaultValues.lowercase_letter
  form.value.numeric = props.defaultValues.numeric
  form.value.symbols = props.defaultValues.symbols
}

// Expose the resetToDefaults method to parent component
defineExpose({
  resetToDefaults,
})

const handleSubmit = async () => {
  const confirmed = await showModal(
    '',
    '<b> Are you sure about your updates? Your changes will replace the existing settings. </b>',
    'warning',
    true
  )
  if (!confirmed) return

  isSaving.value = true
  try {
    const payload = { ...form.value }

    await updateSystemSettingsAPI(payload)

    await showModal('', '<b> Updates are saved Successfully! </b>', 'success')
    emit('updated', payload)
    handleClose()
  } catch (err) {
    await showModal(
      '<b>Update Failed</b>',
      err.message || 'Something went wrong.',
      'error'
    )
  } finally {
    isSaving.value = false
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
      <!-- Title -->
      <h2 class="text-lg font-semibold mb-1">Update password format</h2>
      <p class="text-sm text-gray-500 mb-4">
        Redefine password rules to maintain account protection.
      </p>

      <!-- Form -->
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <InputWithFloatingLabel
          ref="minimumLengthInputRef"
          v-model="form.minimum_length"
          fieldLabel="Password Minimum Length"
        />

        <InputWithFloatingLabel
          v-model="form.uppercase_letter"
          fieldLabel="Number of Required Uppercase Letters"
        />

        <InputWithFloatingLabel
          v-model="form.lowercase_letter"
          fieldLabel="Number of Required Lowercase Letters"
        />

        <InputWithFloatingLabel
          v-model="form.numeric"
          fieldLabel="Number of Required Numeric Characters"
        />

        <InputWithFloatingLabel
          v-model="form.symbols"
          fieldLabel="Number of Required Special Characters"
        />

        <!-- Buttons -->
        <div class="flex justify-between gap-2">
          <button
            type="button"
            @click="handleClose"
            class="w-1/2 border border-gray-300 text-gray-700 px-4 py-2 rounded dark:text-white cursor-pointer"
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
            Save Changes
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
