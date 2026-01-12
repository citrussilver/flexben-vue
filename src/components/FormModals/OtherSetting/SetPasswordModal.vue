<!-- src/components/FormModals/OtherSetting/SetPasswordModal.vue -->

<script setup>
import { ref, watch, onMounted, nextTick } from 'vue'
import { useModal } from '@/composables/useModal.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import RadioButton from '@/components/RadioButton.vue'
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
  renew_password_days: '',
})

const passwordUpdateSchedule = ref('')
const isSaving = ref(false)
const renewPasswordDaysInputRef = ref(null)

watch(passwordUpdateSchedule, (newVal) => {
  form.value.renew_password_days = newVal
})

onMounted(async () => {
  try {
    const { data } = await getSystemSettingsAPI()

    if (Array.isArray(data) && data.length > 0) {
      const settings = data[0] // ✅ pick the first settings object

      form.value.renew_password_days = settings.renew_password_days
      passwordUpdateSchedule.value = settings.renew_password_days
    }
  } catch (err) {}

  // Focus on renew password days input when modal opens
  await nextTick()
  if (renewPasswordDaysInputRef.value?.focus) {
    renewPasswordDaysInputRef.value.focus()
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
      renew_password_days: String(form.value.renew_password_days),
    }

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
      <h2 class="text-lg font-semibold mb-1">Password Update Schedule</h2>
      <p class="text-sm text-gray-500 mb-4">
        Set how often users are reminded to update their passwords.
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <InputWithFloatingLabel
          ref="renewPasswordDaysInputRef"
          v-model="form.renew_password_days"
          fieldLabel="Password Expiration Days"
        />

        <div>
          <span class="text-sm text-gray-500 block mb-2">Quick options</span>
          <div class="space-y-2">
            <RadioButton
              v-model="passwordUpdateSchedule"
              name="passwordSchedule"
              value="7"
              label="7 days (Weekly)"
            />
            <RadioButton
              v-model="passwordUpdateSchedule"
              name="passwordSchedule"
              value="30"
              label="30 days (Monthly)"
            />
            <RadioButton
              v-model="passwordUpdateSchedule"
              name="passwordSchedule"
              value="90"
              label="90 days (Quarterly)"
            />
            <RadioButton
              v-model="passwordUpdateSchedule"
              name="passwordSchedule"
              value="364"
              label="364 days (Annually)"
            />
          </div>
        </div>

        <div class="flex justify-between gap-2 pt-2">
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
