<!-- src/components/FormModals/OtherSetting/ConfigureLoginModal.vue -->

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useModal } from '@/composables/useModal.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import {
  getSystemSettingsAPI,
  updateSystemSettingsAPI,
} from '@/https/user-management-api.js'

const props = defineProps({
  isEdit: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'updated'])

const { showModal } = useModal()

const form = ref({
  user_lock_counter: '', // backend field
  lockoutDuration: 15,
})

const isSaving = ref(false)
const userLockCounterInputRef = ref(null)

const quickAttempts = [
  { value: 3, label: '3 attempts', desc: 'High security', icon: '🔒' },
  { value: 5, label: '5 attempts', desc: 'Recommended', icon: '⭐' },
  { value: 7, label: '7 attempts', desc: 'Moderate security', icon: '⚖️' },
  { value: 10, label: '10 attempts', desc: 'Low security', icon: '⚠️' },
]

onMounted(async () => {
  try {
    const { data } = await getSystemSettingsAPI()

    if (Array.isArray(data) && data.length > 0) {
      const settings = data[0]

      form.value.user_lock_counter = settings.user_lock_counter
    }
  } catch (err) {}

  // Focus on user lock counter input when modal opens
  await nextTick()
  if (userLockCounterInputRef.value?.focus) {
    userLockCounterInputRef.value.focus()
  }
})

const handleClose = () => emit('close')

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
    const payload = {
      user_lock_counter: String(form.value.user_lock_counter),
    }

    await updateSystemSettingsAPI(payload)

    await showModal(
      '<b>Settings Saved Successfully!</b>',
      'Login security settings updated.',
      'success'
    )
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
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
  >
    <div
      class="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md"
    >
      <!-- Title -->
      <h2 class="text-lg font-semibold mb-1">Login Security Settings</h2>
      <p class="text-sm text-gray-500 mb-4">
        Set protections to safeguard login access.
      </p>

      <!-- Form -->
      <form @submit.prevent="handleSubmit" class="space-y-6">
        <!-- Max Login Attempts -->
        <div>
          <InputWithFloatingLabel
            ref="userLockCounterInputRef"
            v-model="form.user_lock_counter"
            fieldLabel="Maximum Login Attempts"
          />

          <!-- Quick buttons -->
          <div class="grid grid-cols-2 gap-2 mt-3">
            <button
              v-for="opt in quickAttempts"
              :key="opt.value"
              type="button"
              @click="form.user_lock_counter = opt.value"
              :class="[
                'flex flex-col items-center border rounded-lg px-3 py-2 text-sm cursor-pointer',
                Number(form.user_lock_counter) === opt.value
                  ? 'bg-blue-50 border-blue-600 text-blue-700 font-semibold'
                  : 'border-gray-300 text-gray-600 hover:bg-gray-50',
              ]"
            >
              <span class="text-base">{{ opt.icon }} {{ opt.label }}</span>
              <span class="text-xs">{{ opt.desc }}</span>
            </button>
          </div>
        </div>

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
            :disabled="isSaving"
            :class="[
              'w-1/2 px-4 py-2 rounded font-medium transition-colors',
              isSaving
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
