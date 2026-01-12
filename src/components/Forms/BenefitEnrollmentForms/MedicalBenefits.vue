<script setup>
import {
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  watch,
  watchEffect,
} from 'vue'
import ToggleWithLabel from '@/components/ToggleWithLabel.vue'
import DataTable from '@/components/DataTable.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import { formatNumber, formatNumberWithCommas } from '@/utils/helpers.js'

const props = defineProps({
  benefits: {
    type: Array,
    required: true,
  },
  selectedBenefits: {
    type: Object,
    required: true,
  },
  isEnrolled: {
    type: Boolean,
    default: false,
  },
  isUserAdmin: {
    type: Boolean,
    default: false,
  },
  coverageType: {
    type: String,
    default: '',
  },
  dataTableKeys: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits([
  'update:benefits',
  'add-dependent',
  'edit-dependent',
  'delete-dependent',
  'before-select',
])

// A computed property to process benefits for rendering.
// It filters out invalid benefits and applies disabled states based on coverage type.
const processedBenefits = computed(() => {
  if (!Array.isArray(props.benefits)) {
    return []
  }

  const isWithoutDependent = props.coverageType === 'Without dependent'

  return props.benefits
    .filter(
      (benefit) => Array.isArray(benefit.points) && benefit.points.length > 0
    )
    .map((benefit) => {
      const isDisabled =
        isWithoutDependent &&
        (benefit.policy === 'PRIMARY DEPENDENT' ||
          benefit.policy === 'SECONDARY DEPENDENT')

      // Force reactivity by accessing dependents data
      const dependentsCount = benefit.dependents?.length || 0

      return {
        ...benefit,
        disabled: isDisabled,
        // Include dependents count to ensure reactivity
        dependentsCount,
      }
    })
})

// Find the HMO benefit to check its selection status
const hmoBenefit = computed(() =>
  props.benefits.find((b) => b.is_hmo_employee == '1')
)

// Check if the HMO benefit is selected
const isHmoBenefitSelected = computed(() => {
  if (!hmoBenefit.value) return false
  const hmoSelection = props.selectedBenefits[hmoBenefit.value.id]
  return hmoSelection && hmoSelection !== 'none'
})

// Helpers for Medical Benefits
const getUsedPointsFor = (options, selectedKey) => {
  if (!Array.isArray(options)) return '0.00'
  const selected = options.find((o) => o.id === selectedKey)
  return selected ? formatNumber(selected.points) : '0.00'
}

const getUsedPointsFromDependents = (dependents) => {
  if (!Array.isArray(dependents) || dependents.length === 0) return '0.00'
  const total = dependents.reduce((sum, dependent) => {
    const points = parseFloat(dependent.flexben_points) || 0
    return sum + points
  }, 0)
  return formatNumber(total)
}

const getUsedPoints = (benefit) => {
  // If is_required_dependent is "0", get points from selected toggle option
  if (benefit.is_required_dependent == '0') {
    const selectedOptionId = props.selectedBenefits[benefit.id]
    return getUsedPointsFor(benefit.points, selectedOptionId)
  }
  // If is_required_dependent is "1", get points from dependents
  return getUsedPointsFromDependents(benefit.dependents)
}

const handleSelect = (benefitId, optionId) => {
  if (props.isEnrolled) return

  const benefit = props.benefits.find((b) => b.id === benefitId)
  const option = benefit?.points.find((p) => p.id === optionId)

  if (option) {
    emit('before-select', { benefitId, option })
  }
}

// Add viewport width tracking for responsive layout
const viewportWidth = ref(window.innerWidth)
const handleResize = () => {
  viewportWidth.value = window.innerWidth
}

// Split options into two columns dynamically with 3 items per column group
const splitOptionsTwoColumns = (options) => {
  if (!Array.isArray(options)) return { left: [], right: [] }
  if (viewportWidth.value <= 592) return { left: options, right: [] }

  const left = []
  const right = []

  // Distribute items in groups of 3: left gets 0-2, 6-8, 12-14...; right gets 3-5, 9-11, 15-17...
  for (let i = 0; i < options.length; i++) {
    const groupIndex = Math.floor(i / 3)

    // Even groups (0, 2, 4...) go to left, odd groups (1, 3, 5...) go to right
    if (groupIndex % 2 === 0) {
      left.push(options[i])
    } else {
      right.push(options[i])
    }
  }

  return { left, right }
}

const medDependentCols = [
  { key: 'relationship', label: 'Relationship' },
  { key: 'full_name', label: 'Full Name' },
  { key: 'gender', label: 'Gender' },
  { key: 'civil_status', label: 'Civil Status' },
  { key: 'birthdate', label: 'Birthdate' },
  { key: 'occupation', label: 'Occupation' },
  { key: 'mbl_plan', label: 'MBL Plan' },
]

const sortState = ref({})

const getSortedDependents = (dependents, benefitId) => {
  if (!Array.isArray(dependents)) {
    return []
  }
  const state = sortState.value[benefitId]
  if (!state || !state.field) {
    return dependents
  }

  // 1. Map to a new array to include the age in the birthdate string
  const dependentsWithAge = dependents.map((dep) => ({
    ...dep,
    birthdate: `${dep.birthdate} (${dep.age} years old)`,
    mbl_plan: `${formatNumberWithCommas(parseInt(dep.mbl_plan))} MBL`,
  }))

  // 2. Sort the new array
  const sorted = [...dependentsWithAge].sort((a, b) => {
    const fieldA = String(a[state.field] ?? '').toLowerCase()
    const fieldB = String(b[state.field] ?? '').toLowerCase()
    return state.order === 'asc'
      ? fieldA.localeCompare(fieldB)
      : fieldB.localeCompare(fieldA)
  })

  return sorted
}

const handleSort = ({ field, order }, benefitId) => {
  sortState.value[benefitId] = { field, order }
}

// Watch for changes in benefits data
watchEffect(
  () => {
    // Access props.benefits to make it reactive
    props.benefits
  },
  { flush: 'post' }
)

// Watch for changes in benefits data to force re-render when dependents change
watch(
  () => props.benefits,
  (newBenefits) => {
    if (newBenefits && Array.isArray(newBenefits)) {
      // Force reactivity by accessing the dependents data
      newBenefits.forEach((benefit) => {
        if (benefit.dependents) {
          // This ensures Vue's reactivity system tracks changes to dependents
          benefit.dependents.length
        }
      })
    }
  },
  { deep: true, flush: 'post' }
)

// Watch for changes in dataTableKeys
watch(
  () => props.dataTableKeys,
  (newKeys) => {},
  { deep: true }
)

onMounted(() => window.addEventListener('resize', handleResize))
onBeforeUnmount(() => window.removeEventListener('resize', handleResize))
</script>

<template>
  <div
    v-for="medBenefit in processedBenefits"
    :key="`${medBenefit.id}-${medBenefit.dependents?.length || 0}-${medBenefit.points?.length || 0}`"
    class="mt-2"
  >
    <div
      class="flex justify-between bg-gray-100 dark:bg-gray-700 p-5 border-gray-100 rounded-t-md"
    >
      <div class="font-semibold text-xs">{{ medBenefit.description }}</div>
      <div class="text-xs whitespace-nowrap">
        Used Points: {{ getUsedPoints(medBenefit) }}
      </div>
    </div>
    <div
      class="border-gray-100 dark:border-gray-700 border-r border-l border-b rounded-b-md"
    >
      <div
        class="grid grid-cols-2 gap-2 p-2"
        v-if="medBenefit.is_hmo_employee == '1'"
      >
        <!-- Left Column -->
        <div>
          <div
            v-for="option in splitOptionsTwoColumns(medBenefit.points).left"
            :key="option.id + '-left'"
            class="flex justify-between items-center"
          >
            <div class="flex items-center">
              <ToggleWithLabel
                class="flex-1 whitespace-nowrap"
                :modelValue="
                  props.selectedBenefits[medBenefit.id] === option.id
                "
                @click="handleSelect(medBenefit.id, option.id)"
                :toggle="true"
                :preventUpdate="true"
                :labelDetail="option.description"
                :borderOn="false"
                :disabled="
                  isEnrolled ||
                  medBenefit.disabled ||
                  isUserAdmin ||
                  (medBenefit.is_required_dependent == '1' &&
                    !isHmoBenefitSelected)
                "
              />
              <div
                v-if="medBenefit.is_required_dependent == 1"
                class="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-md"
              >
                {{ formatNumber(option.default_points) }}
              </div>
            </div>
            <div class="flex-1 p-3 text-right">
              <span class="pr-3 text-xs md:text-sm">{{
                option.points > 0 ? formatNumber(option.points) : '-'
              }}</span>
            </div>
          </div>
        </div>
        <!-- Right Column -->
        <div>
          <div
            v-for="option in splitOptionsTwoColumns(medBenefit.points).right"
            :key="option.id + '-right'"
            class="flex justify-between items-center"
          >
            <div class="flex items-center">
              <ToggleWithLabel
                class="flex-1 whitespace-nowrap"
                :modelValue="
                  props.selectedBenefits[medBenefit.id] === option.id
                "
                @click="handleSelect(medBenefit.id, option.id)"
                :toggle="true"
                :preventUpdate="true"
                :labelDetail="option.description"
                :borderOn="false"
                :disabled="
                  isEnrolled ||
                  medBenefit.disabled ||
                  isUserAdmin ||
                  (medBenefit.is_required_dependent == '1' &&
                    !isHmoBenefitSelected)
                "
              />
              <div
                v-if="medBenefit.is_required_dependent == 1"
                class="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-md"
              >
                {{ formatNumber(option.default_points) }}
              </div>
            </div>
            <div class="flex-1 p-3 text-right">
              <span class="pr-3 text-xs md:text-sm">{{
                option.points > 0 ? formatNumber(option.points) : '-'
              }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Dependents Section -->
      <div v-if="medBenefit.is_required_dependent == 1" class="p-5">
        <div
          class="mb-4 px-3 py-3 border border-gray-300 rounded-lg dark:border-gray-700"
        >
          <div class="flex gap-2 mt-2 justify-between">
            <InputWithFloatingLabel
              class="mt-2"
              :modelValue="medBenefit.policy"
              :fieldLabel="'Dependent Policy'"
              :disabled="true"
            />
            <div class="flex items-center">
              <SortDropdown
                :columns="medDependentCols"
                :sort-field="sortState[medBenefit.id]?.field"
                :sort-order="sortState[medBenefit.id]?.order"
                @sort="(sort) => handleSort(sort, medBenefit.id)"
              />
              <AnimatedFormButton
                class="!ml-auto"
                bgColor="bg-blue-500"
                textColor="text-white"
                :label="'Add dependent'"
                @click="emit('add-dependent', medBenefit)"
                :disabled="
                  isEnrolled ||
                  medBenefit.disabled ||
                  (medBenefit.is_required_dependent == '1' &&
                    (!isHmoBenefitSelected ||
                      (medBenefit.is_hmo_employee == '1' &&
                        (!props.selectedBenefits[medBenefit.id] ||
                          props.selectedBenefits[medBenefit.id] === 'none'))))
                "
              />
            </div>
          </div>
          <!-- Warning for missing dependents -->
          <div
            v-if="
              medBenefit.is_required_dependent == 1 &&
              props.selectedBenefits[medBenefit.id] &&
              props.selectedBenefits[medBenefit.id] !== 'none' &&
              (!medBenefit.dependents || medBenefit.dependents.length === 0)
            "
            class="mt-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 p-2 rounded-md border border-red-200 dark:border-red-700/50"
          >
            <p class="font-semibold">Action Required</p>
            <p>
              Please add at least one dependent to proceed with this benefit
              selection.
            </p>
          </div>
          <div class="mt-2">
            <!-- hasActions coniditions  && props.selectedBenefits[medBenefit.id] && props.selectedBenefits[medBenefit.id] !== 'none' -->
            <DataTable
              :key="props.dataTableKeys[medBenefit.id]"
              :rows="getSortedDependents(medBenefit?.dependents, medBenefit.id)"
              :cols="medDependentCols"
              :hasActions="!isEnrolled"
              :actions="['edit', 'delete']"
              @edit-row="(row) => emit('edit-dependent', { row, medBenefit })"
              @delete-row="(row) => emit('delete-dependent', row)"
            />
            <!-- Debug info -->
            <div v-if="medBenefit.id === 1" class="text-xs text-gray-500 mt-2">
              Debug: Key={{ props.dataTableKeys[medBenefit.id] }}, Dependents={{
                medBenefit?.dependents?.length || 0
              }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
