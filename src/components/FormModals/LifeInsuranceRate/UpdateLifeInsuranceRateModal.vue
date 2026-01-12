<!-- src\components\FormModals\LifeInsurance\UpdateLifeInsuranceRateModal.vue -->

<script setup>
import { ref, toRefs, onMounted, computed, watch, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useModal } from '@/composables/useModal.js'
import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
import { useLifeInsuranceRateStore } from '@/stores/lifeInsuranceRateStore.js'

import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'

const { showModal } = useModal()
const flexbenCategoryStore = useFlexbenCategoryStore()
const { activeFlexbenCategories } = storeToRefs(flexbenCategoryStore)
const { updateLifeInsuranceRatesAction } = useLifeInsuranceRateStore()

const activeFlexbenCategoryOptions = computed(() =>
  activeFlexbenCategories.value.map((s) => ({
    id: s.flexben_category_id,
    description: s.description,
  }))
)

const props = defineProps({ form: Object, id: Number })
const emit = defineEmits(['submit', 'close'])
const { form, id } = toRefs(props)

const handleClose = () => emit('close')

const monthsError = ref('')
const isValid = computed(() => !monthsError.value)

watch(
  () => form.value.no_of_months,
  (val) => {
    if (!val || Number(val) <= 0) {
      monthsError.value = 'Number of months must be greater than 0.'
    } else {
      monthsError.value = ''
    }
  }
)

const handleSubmit = async () => {
  // Final check before submit
  if (!isValid.value) {
    await showModal(
      '<b>Validation Error</b>',
      'Number of months must be greater than 0.',
      'error'
    )
    return
  }
  const confirmed = await showModal(
    'Are you sure you want to update this life insurance rate? This action cannot be undone.',
    '',
    'warning',
    true
  )
  if (!confirmed) return

  const payload = {
    flexben_category_id: form.value.flexben_category_id,
    no_of_months: Number(form.value.no_of_months),
  }

  const res = await updateLifeInsuranceRatesAction(id.value, payload)

  if (res.success) {
    await showModal(
      '<b>Life Insurance Rate updated successfully.</b>',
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
      'Failed to update.'
    await showModal('<b>Update Failed</b>', msg, 'error')
  }
}

const noOfMonthsInputRef = ref(null)

onMounted(async () => {
  await flexbenCategoryStore.fetchActiveFlexbenCategory()

  // Focus on number of months input when modal opens
  await nextTick()
  if (noOfMonthsInputRef.value?.focus) {
    noOfMonthsInputRef.value.focus()
  }
})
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
        <DropdownSelect
          label="Job Position Category"
          :options="activeFlexbenCategoryOptions"
          v-model="form.flexben_category_id"
          width="w-full"
        />

        <InputWithFloatingLabel
          ref="noOfMonthsInputRef"
          v-model="form.no_of_months"
          :fieldLabel="'Number of Months'"
          min="1"
        />
        <p v-if="monthsError" class="text-red-500 text-sm mt-1">
          {{ monthsError }}
        </p>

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
            :disabled="!isValid"
            class="w-1/2 px-4 py-2 rounded font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
