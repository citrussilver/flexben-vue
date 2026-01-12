<!-- src\components\FormModals\UploadingOfPoints\UploadingOfPOintsUpdateModal.vue -->

<script setup>
import { ref, toRefs, onMounted, nextTick } from 'vue'
import { useModal } from '@/composables/useModal.js'
import { useUploadingOfPointsStore } from '@/stores/uploadingOfPointsStore.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'

const { showModal } = useModal()
const store = useUploadingOfPointsStore()
const { updateEmployeeFlexbenPointsAction } = store

const props = defineProps({
  form: Object, // object with editable fields
  id: Number, // employee flexben points record id
})
const emit = defineEmits(['submit', 'close'])

const { form, id } = toRefs(props)

const vacationLeavePointsInputRef = ref(null)

const handleClose = () => emit('close')

// ✅ build year dropdown options
const yearOptions = ref([])
onMounted(async () => {
  const currentYear = new Date().getFullYear()
  for (let y = currentYear; y >= 1990; y--) {
    yearOptions.value.push({ id: y, description: String(y) })
  }

  // Focus on vacation leave points input when modal opens
  await nextTick()
  if (vacationLeavePointsInputRef.value?.focus) {
    vacationLeavePointsInputRef.value.focus()
  }
})

const handleSubmit = async () => {
  const confirmed = await showModal(
    'Are you sure you want to update this employee’s Flex Points? Changes can’t be undone.',
    '',
    'warning',
    true
  )
  if (!confirmed) return

  const payload = {
    employee_number: form.value.employee_number,
    year: Number(form.value.year),
    vacation_leave_points: Number(form.value.vacation_leave_points),
    premium_points: Number(form.value.premium_points),
    additional_points: Number(form.value.additional_points),
  }

  const res = await updateEmployeeFlexbenPointsAction(id.value, payload)

  if (res.success) {
    await showModal(
      '<b>Flex Points for the selected employee were updated successfully.</b>',
      'Changes have been successfully applied.',
      'success'
    )
    emit('submit')
    handleClose()
  } else {
    const msg =
      res?.error?.message?.error ||
      res?.error?.response?.data?.messages?.error ||
      res?.error?.response?.data?.messages?.message ||
      res?.error?.message ||
      'Failed to update points.'
    await showModal('<b>Update Failed</b>', msg, 'error')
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
      <h2 class="text-lg font-semibold mb-1">Update Flexben Points</h2>
      <p class="text-sm text-gray-500 mb-4">
        Edit the fields below and click Save
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <InputWithFloatingLabel
          v-model="form.employee_number"
          :fieldLabel="'Employee Number'"
          :disabled="true"
        />

        <DropdownSelect
          label="Flexben Year"
          :options="yearOptions"
          v-model="form.year"
          width="w-full"
        />

        <InputWithFloatingLabel
          ref="vacationLeavePointsInputRef"
          v-model="form.vacation_leave_points"
          :fieldLabel="'Vacation Leave Points'"
        />
        <InputWithFloatingLabel
          v-model="form.premium_points"
          :fieldLabel="'Premium Points'"
        />
        <InputWithFloatingLabel
          v-model="form.additional_points"
          :fieldLabel="'Additional Points'"
        />

        <div class="flex justify-between gap-2">
          <button
            type="button"
            @click="handleClose"
            class="w-1/2 border text-gray-700 px-4 py-2 rounded dark:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="w-1/2 px-4 py-2 rounded font-medium bg-blue-600 text-white hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
