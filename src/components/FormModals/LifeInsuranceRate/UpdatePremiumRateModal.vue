<!-- src\components\FormModals\LifeInsuranceRate\UpdatePremiumRateModal.vue -->

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useModal } from '@/composables/useModal.js'
import { updatePremiumRatesAPI } from '@/https/life-insurance-rate-api.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'

const props = defineProps({
  currentRate: { type: Number, required: true },
  lastUpdatedBy: { type: String, default: 'Admin' },
  lastUpdatedAt: { type: String, default: '' },
})
const emit = defineEmits(['close', 'updated'])

const { showModal } = useModal()

const premiumRate = ref(props.currentRate.toFixed(2))
const isSaving = ref(false)
const premiumRateInputRef = ref(null)

const handleClose = () => emit('close')

const formattedDate = computed(() => {
  if (!props.lastUpdatedAt) return ''
  return new Date(props.lastUpdatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
})

const handleUpdate = async () => {
  const confirmed = await showModal(
    '<b>Update Premium Rate</b>',
    'The premium rate will be applied to all job categories. Continue?',
    'warning',
    true
  )
  if (!confirmed) return

  isSaving.value = true
  try {
    const payload = { rate: Number(premiumRate.value) }

    const res = await updatePremiumRatesAPI(2, payload)

    if (res?.status === 200) {
      await showModal(
        '<b>Premium Rate Updated Successfully!</b>',
        'The new premium rate has been saved and applied',
        'success'
      )
      emit('updated', payload.rate)
      handleClose()
    } else {
      throw new Error('Unexpected response')
    }
  } catch (err) {
    await showModal(
      '<b>Update Failed</b>',
      err.message || 'Error occurred.',
      'error'
    )
  } finally {
    isSaving.value = false
  }
}

onMounted(async () => {
  // Focus on premium rate input when modal opens
  await nextTick()
  if (premiumRateInputRef.value?.focus) {
    premiumRateInputRef.value.focus()
  }
})
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
  >
    <div class="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
      <h2 class="text-lg font-semibold mb-1">Update Premium Rate</h2>
      <p class="text-sm text-gray-500 mb-4">
        Last updated by {{ lastUpdatedBy }} on {{ formattedDate }}
      </p>

      <div
        class="bg-blue-50 border border-blue-100 rounded-lg px-4 py-2 mb-4 text-sm text-black"
      >
        <strong class="text-blue-500">Remember</strong><br />
        The premium rate you set will be applied to all job categories
      </div>

      <div class="space-y-4">
        <InputWithFloatingLabel
          ref="premiumRateInputRef"
          v-model="premiumRate"
          :fieldLabel="'Premium Rate'"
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
            type="button"
            @click="handleUpdate"
            :disabled="isSaving"
            class="w-1/2 px-4 py-2 rounded font-medium bg-blue-600 text-white hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
