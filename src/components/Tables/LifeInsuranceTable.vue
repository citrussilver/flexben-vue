<!-- src\components\Tables\LifeInsuranceTable.vue -->

<script setup>
import { ref, onMounted } from 'vue'
import { useLifeInsuranceRateStore } from '@/stores/lifeInsuranceRateStore.js'
import { getBenefitTypesAPI } from '@/https/sys-api.js'
import UpdateLifeInsuranceRateModal from '@/components/FormModals/LifeInsuranceRate/UpdateLifeInsuranceRateModal.vue'
import UpdatePremiumRateModal from '@/components/FormModals/LifeInsuranceRate/UpdatePremiumRateModal.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import DataTable from '@/components/DataTable.vue'

const store = useLifeInsuranceRateStore()
const {
  fetchLifeInsuranceRates,
  fetchLifeInsuranceRatesById,
  isLifeInsuranceRatesLoading,
} = store

const showLifeInsuranceRatesUpdateModal = ref(false)
const isPremiumRateUpdateModalVisible = ref(false)
const editingId = ref(null)
const lifeInsuranceRatesForm = ref({})
const premiumRate = ref(0)

const premiumRateUpdatedAt = ref('')

const props = defineProps({
  rate: Number,
  selectedCategory: {
    type: [String, Number],
    default: null,
  },
})
const emit = defineEmits(['update:rate'])

const rateOptions = [
  { id: 1, description: 'Default Points' },
  { id: 2, description: 'Life Insurance' },
]

const dynamicColumns = ref([
  { key: 'flexben_category', label: 'Job Position Category' },
  { key: 'no_of_months', label: 'Number of Months' },
])

const handleUpdate = () => {
  emit('update:rate', props.rate)
}

const openLifeInsuranceRateEditModal = async (row) => {
  editingId.value = row.life_insurance_rate_id
  await fetchLifeInsuranceRatesById(editingId.value)
  lifeInsuranceRatesForm.value = { ...store.selectedRate }
  showLifeInsuranceRatesUpdateModal.value = true
}

const openPremiumRateUpdateModal = () => {
  isPremiumRateUpdateModalVisible.value = true
}

onMounted(async () => {
  await fetchLifeInsuranceRates()

  const res = await getBenefitTypesAPI()
  const premium = res.data.data.find(
    (item) => String(item.benefit_type_id) === '2'
  )

  if (premium) {
    premiumRate.value = Number(premium.rate) || 0
    // ✅ capture the updated_at field
    premiumRateUpdatedAt.value = premium.updated_at || ''
  }
})

const closeLifeInsuranceRateUpdateModal = () => {
  showLifeInsuranceRatesUpdateModal.value = false
  lifeInsuranceRatesForm.value = null
}

const closePremiumRateUpdateModal = () => {
  isPremiumRateUpdateModalVisible.value = false
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <DropdownSelect
        label="Rate"
        :options="rateOptions"
        :modelValue="props.rate"
        @update:modelValue="emit('update:rate', $event)"
        class="w-50"
      />

      <div
        class="flex items-center bg-blue-50 border border-blue-100 rounded-lg px-4 py-2"
      >
        <span class="text-blue-700 font-medium">
          Premium Rate: {{ premiumRate.toFixed(2) }}
        </span>
        <button
          class="ml-4 bg-blue-500 hover:bg-blue-600 text-white font-medium py-1 px-4 rounded transition-colors duration-200 cursor-pointer"
          @click="openPremiumRateUpdateModal"
        >
          Update
        </button>
      </div>
    </div>

    <UpdateLifeInsuranceRateModal
      v-if="showLifeInsuranceRatesUpdateModal"
      :form="lifeInsuranceRatesForm"
      :id="editingId"
      @close="closeLifeInsuranceRateUpdateModal"
      @submit="fetchLifeInsuranceRates"
    />

    <UpdatePremiumRateModal
      v-if="isPremiumRateUpdateModalVisible"
      :currentRate="premiumRate"
      :lastUpdatedBy="'Admin'"
      :lastUpdatedAt="premiumRateUpdatedAt"
      @close="closePremiumRateUpdateModal"
      @updated="premiumRate = $event"
    />

    <DataTable
      :rows="store.lifeInsuranceRates"
      :cols="dynamicColumns"
      :loading="isLifeInsuranceRatesLoading"
      :hasActions="true"
      :actions="['edit']"
      @edit-row="openLifeInsuranceRateEditModal"
    />
  </div>
</template>
