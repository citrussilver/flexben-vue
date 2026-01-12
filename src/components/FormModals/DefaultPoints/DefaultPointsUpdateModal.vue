<!-- src\components\FormModals\PointUpdateModal.vue -->

<script setup>
import { ref, toRefs, watch } from 'vue'
import { useDefaultPointsStore } from '@/stores/useDefaultPointsStore.js'
import DropdownSelect from '@/components/DropdownSelect.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import { useModal } from '@/composables/useModal.js'
import { getFlexbenPointsByBenefitGroup } from '@/https/default-points-api.js'

const { showModal } = useModal()
const store = useDefaultPointsStore()
const { updateDefaultPoints } = store

const props = defineProps({
  form: Object,
  isEdit: Boolean,
  default_flexben_points_id: Number,
  flexben_category_name: String,
})
const emit = defineEmits(['submit', 'close'])
const { form, isEdit, default_flexben_points_id, flexben_category_name } =
  toRefs(props)

const amountOptions = ref([])

const fetchAmounts = async () => {
  const { data } = await getFlexbenPointsByBenefitGroup(
    form.value.benefits_group_id
  )
  amountOptions.value = [
    { id: '', description: 'No default point', points: '' },
    ...data.data.map((item) => ({
      id: item.amount,
      description: `₱${Number(item.amount).toLocaleString()}`,
      points: item.points,
    })),
  ]
}

watch(
  () => form.value.benefits_group_id,

  (newVal) => {
    if (newVal) fetchAmounts()
  },
  { immediate: true }
)
const handleClose = () => emit('close')

const handleSubmit = async () => {
  const confirmMessage = isEdit.value
    ? 'Are you sure you want to update this default  point? This action cannot be undone.'
    : 'Are you sure you’d like to add this default points entry?'
  const confirmed = await showModal(confirmMessage, '', 'warning', true)
  if (!confirmed) return

  const payload = {
    amount: Number(form.value.amount),
    points: Number(form.value.points),
  }

  const res = await updateDefaultPoints(
    default_flexben_points_id.value,
    payload
  )

  if (res.success) {
    await showModal(
      '<b>Default Points Updated</b>',
      'Default Points updated successfully!',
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
      'Failed to update default points.'

    await showModal('<b>Update Failed</b>', msg, 'error')
  }
}

const handleAmountChange = (selectedAmountId) => {
  // selectedAmountId is the id value from DropdownSelect

  if (selectedAmountId) {
    const selectedOption = amountOptions.value.find(
      (opt) => opt.id === selectedAmountId
    )

    if (selectedOption) {
      form.value.amount = selectedOption.id
      form.value.points = selectedOption.points
    }
  } else {
    form.value.amount = ''
    form.value.points = ''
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
      <h2 class="text-lg font-semibold mb-1">Update default points</h2>
      <p class="text-sm text-gray-500 mb-4">
        Fill in the required details to proceed
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <InputWithFloatingLabel
          v-model="flexben_category_name"
          :fieldLabel="'Job Position Category'"
          :disabled="true"
        />

        <InputWithFloatingLabel
          v-model="form.allowance_type"
          :fieldLabel="'Allowance Type'"
          :disabled="true"
        />

        <InputWithFloatingLabel
          v-model="form.benefits_group"
          :fieldLabel="'Benefit Group'"
          :disabled="true"
        />

        <DropdownSelect
          label="Amount"
          v-model="form.amount"
          :options="amountOptions"
          @change="handleAmountChange"
          class="w-full"
        />

        <InputWithFloatingLabel
          v-model="form.points"
          :fieldLabel="'Points'"
          :disabled="true"
        />

        <div class="flex justify-between gap-2">
          <button
            type="button"
            @click="handleClose"
            class="w-1/2 border-1 text-gray-700 px-4 py-2 rounded dark:text-white"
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
