<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useDefaultPointsStore } from '@/stores/useDefaultPointsStore.js'
import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import DefaultPointsImportModal from '@/components/FormModals/DefaultPoints/DefaultPointsImportModal.vue'
import DefaultPointUpdateModal from '@/components/FormModals/DefaultPoints/DefaultPointsUpdateModal.vue'

import { useModal } from '@/composables/useModal.js'

const props = defineProps({ rate: Number })
const emit = defineEmits(['update:rate'])

const { showModal } = useModal()
const store = useDefaultPointsStore()
const { defaultPoints, isDefaultPointsLoading } = storeToRefs(store)
const { fetchDefaultPointsByCategory } = store

const flexbenCategoryStore = useFlexbenCategoryStore()
const { activeFlexbenCategories } = storeToRefs(flexbenCategoryStore)

const searchQuery = ref('')
const sortField = ref(null)
const sortOrder = ref('asc')
const selectedFlexbenCategory = ref(null)
const isEditMode = ref(false)
const showUpdatePointsModal = ref(false)
const defaultPointsForm = ref(null)

const tableData = ref([])
watch(
  defaultPoints,
  (newVal) => {
    tableData.value = newVal || []
  },
  { immediate: true }
)

const handleImportPoints = ref(false)
const openImportModal = () => (handleImportPoints.value = true)
const closeImportModal = () => (handleImportPoints.value = false)

const activeFlexbenCategoryOptions = computed(() =>
  activeFlexbenCategories.value.map((s) => ({
    id: s.flexben_category_id,
    description: s.description,
  }))
)

const flexbenCategoryDropdownWidth = computed(() => {
  if (!activeFlexbenCategoryOptions.value.length) return '10rem'

  // Find the longest description
  const longestDescription = activeFlexbenCategoryOptions.value.reduce(
    (longest, option) =>
      option.description?.length > longest.length
        ? option.description
        : longest,
    ''
  )

  // Estimate width: approximately 0.6rem per character, with min/max constraints
  // Add extra padding for dropdown arrow and label
  const estimatedWidth = Math.max(
    longestDescription.length * 0.6 + 4,
    8 // minimum width in rem
  )

  return `${Math.min(estimatedWidth, 30)}rem` // cap at 30rem max
})

const dynamicColumns = ref([
  { key: 'allowance_type', label: 'Allowance Type' },
  { key: 'benefits_group', label: 'Benefits Group' },
  { key: 'amount', label: 'Amount' },
  { key: 'points', label: 'Points' },
])

const rateOptions = [
  { id: 1, description: 'Default Points' },
  { id: 2, description: 'Life Insurance' },
]

onMounted(async () => {
  await flexbenCategoryStore.fetchActiveFlexbenCategory()

  if (activeFlexbenCategoryOptions.value.length > 0) {
    selectedFlexbenCategory.value = activeFlexbenCategoryOptions.value[0].id
  }
})

watch(selectedFlexbenCategory, async (newVal) => {
  if (newVal) await fetchDefaultPointsByCategory(newVal)
})

const openEditModal = (row) => {
  const {
    default_flexben_points_id,
    allowance_type_id,
    flexben_category_id,
    benefits_group_id,
    amount,
    points,
  } = row

  defaultPointsForm.value = {
    default_flexben_points_id,
    allowance_type_id,
    benefits_group_id,
    flexben_category_id,
    amount,
    points,
    allowance_type: row.allowance_type,
    benefits_group: row.benefits_group,
  }

  isEditMode.value = true
  showUpdatePointsModal.value = true
}

const closeUpdateModal = () => {
  showUpdatePointsModal.value = false
  defaultPointsForm.value = null
}

const refreshTable = async () => {
  await fetchDefaultPointsByCategory(selectedFlexbenCategory.value)
  closeUpdateModal()
}

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
}

const sortedRows = computed(() => {
  if (!sortField.value) return tableData.value
  return [...tableData.value].sort((a, b) => {
    const fieldA = String(a[sortField.value] ?? '').toLowerCase()
    const fieldB = String(b[sortField.value] ?? '').toLowerCase()
    return sortOrder.value === 'asc'
      ? fieldA.localeCompare(fieldB)
      : fieldB.localeCompare(fieldA)
  })
})
</script>

<template>
  <div>
    <div
      class="mt-2 mb-2 flex flex-col xl:flex-row xl:justify-between xl:items-center gap-3"
    >
      <div class="flex gap-2 sm:gap-4 flex-wrap">
        <DropdownSelect
          label="Rate"
          :options="rateOptions"
          :modelValue="props.rate"
          @update:modelValue="emit('update:rate', $event)"
          class="w-32 sm:w-40 default-points-rate-dropdown"
        />
        <DropdownSelect
          label="Flexben Category"
          :options="activeFlexbenCategoryOptions"
          v-model="selectedFlexbenCategory"
          :style="{ width: flexbenCategoryDropdownWidth }"
          class="default-points-category-dropdown"
        />
      </div>

      <div
        class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 xl:ml-2"
      >
        <SearchInput
          v-model="searchQuery"
          placeholder="Search"
          :debounce="300"
          class="w-full sm:w-80 default-points-search"
        />
        <div class="flex gap-2 items-center justify-center sm:justify-start">
          <SortDropdown :columns="dynamicColumns" @sort="handleSort" />
          <AnimatedFormButton
            :bgColor="'bg-gray-200'"
            :textColor="'text-black'"
            :hoverBgColor="'hover:bg-flexben-skyblue'"
            :hoverTextColor="'hover:text-white'"
            :label="'Import File'"
            @click="openImportModal"
          />
        </div>
      </div>
    </div>

    <DefaultPointsImportModal
      v-if="handleImportPoints"
      @close="closeImportModal"
    />

    <DefaultPointUpdateModal
      v-if="showUpdatePointsModal"
      :form="defaultPointsForm"
      :isEdit="true"
      :default_flexben_points_id="
        Number(defaultPointsForm?.default_flexben_points_id)
      "
      :flexben_category_name="
        activeFlexbenCategories.find(
          (c) => c.flexben_category_id === selectedFlexbenCategory
        )?.description
      "
      @close="closeUpdateModal"
      @submit="refreshTable"
    />

    <DataTable
      :rows="sortedRows"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isDefaultPointsLoading"
      :hasActions="true"
      :actions="['edit']"
      @edit-row="openEditModal"
      class="default-points-table"
    />
  </div>
</template>
