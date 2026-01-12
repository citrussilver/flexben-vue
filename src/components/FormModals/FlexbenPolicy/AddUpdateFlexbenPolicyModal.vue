<!-- src/components/FormModals/FlexbenPolicy/AddUpdateFlexbenPolicyModal.vue -->
<script setup>
import { toRefs, computed, ref, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { usePolicyStore } from '@/stores/policyStore.js'
import { civilStatusStore } from '@/stores/civilStatusStore.js'
import { useDependentRelationshipStore } from '@/stores/dependentRelationshipStore.js'
import { dependentTypeStore } from '@/stores/dependentTypeStore.js'
import { useModal } from '@/composables/useModal.js'
import DropdownSelect from '@/components/DropdownSelect.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'

const { showModal } = useModal()

const store = usePolicyStore()
const { policy } = storeToRefs(store)
const { createPolicy, updatePolicy, fetchPolicies } = store

const civilStore = civilStatusStore()
const { civilStatus } = storeToRefs(civilStore)

const depStore = useDependentRelationshipStore()
const { dependentRelationships } = storeToRefs(depStore)

const depTypeStore = dependentTypeStore()
const { dependentType } = storeToRefs(depTypeStore)

const props = defineProps({
  form: Object,
  isEdit: Boolean,
})

const activeDependentType = computed(() =>
  Array.isArray(dependentType?.value)
    ? dependentType.value.map((t) => ({
        id: t.dependent_type_id,
        description: t.dependent_type,
      }))
    : []
)

const activeCivilStatus = computed(() =>
  civilStatus.value
    .filter((s) => s.is_active == '1')
    .map((s) => ({
      id: s.id,
      description: s.civil_status,
    }))
)

const activeDependentRelationship = computed(() =>
  Array.isArray(dependentRelationships?.value)
    ? dependentRelationships.value
        .filter((r) => r.is_active == 1)
        .map((r) => ({
          id: r.dependent_relationship_id,
          description: r.description,
        }))
    : []
)

const ageMinInputRef = ref(null)

onMounted(async () => {
  await depTypeStore.fetchDependentType()
  await civilStore.fetchCivilStatus()
  await depStore.fetchDependentRelationship()

  // Focus on minimum age input when modal opens
  await nextTick()
  if (ageMinInputRef.value?.focus) {
    ageMinInputRef.value.focus()
  }
})

const emit = defineEmits(['submit', 'close'])
const { form, isEdit } = toRefs(props)

const handleClose = () => emit('close')

const ageError = computed(() => {
  const min = Number(form.value.age_min)
  const max = Number(form.value.age_max)

  if (!form.value.age_min || !form.value.age_max) return ''
  if (isNaN(min) || isNaN(max)) return ''
  if (min > max) return 'Minimum age cannot be greater than maximum age.'

  return ''
})

const isFormValid = computed(() => {
  const min = Number(form.value.age_min)
  const max = Number(form.value.age_max)

  return (
    form.value.dependent_relationship &&
    form.value.civil_status &&
    form.value.age_min &&
    form.value.age_max &&
    !isNaN(min) &&
    !isNaN(max) &&
    min <= max
  )
})

const handleSubmit = async () => {
  if (!isFormValid.value) {
    await showModal(
      '<b>Validation Error</b>',
      'Minimum age should not be greater than maximum age.',
      'error'
    )
    return
  }

  const confirmMessage = isEdit.value
    ? 'Are you sure you want to modify this policy?\nThis action cannot be undone.'
    : 'Are you sure you’d like to add this policy?'

  const confirmed = await showModal(confirmMessage, '', 'warning', true)
  if (!confirmed) return

  try {
    let res
    const payload = {
      dependent_type_id: form.value.dependent_type,
      civil_status: form.value.civil_status,
      relationship: form.value.dependent_relationship,
      age_min: form.value.age_min,
      age_max: form.value.age_max,
      is_active: form.value.is_active ? 1 : 0,
    }

    if (isEdit.value) {
      res = await updatePolicy(form.value.dependent_policy_id, payload)
      if (res.success) {
        await fetchPolicies()
        await showModal(
          '<b>Policy Updated</b>',
          'Policy updated successfully!',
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
          'Failed to update policy.'
        await showModal('<b>Update Failed</b>', msg, 'error')
      }
    } else {
      res = await createPolicy(payload)
      if (res.success) {
        await fetchPolicies()
        await showModal(
          '<b>Policy Created</b>',
          'Policy added successfully!',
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
          'Failed to create policy.'
        await showModal('<b>Create Failed</b>', msg, 'error')
      }
    }
  } catch (err) {
    await showModal(
      '<b>Unexpected Error</b>',
      err?.response?.data?.messages?.error ||
        err?.response?.data?.messages?.message ||
        'Something went wrong. Please try again.',
      'error'
    )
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
      <h2 class="text-lg font-semibold mb-1">
        {{ isEdit ? 'Update policy' : 'Add new policy' }}
      </h2>
      <p v-if="!isEdit" class="text-sm text-gray-500 mb-4">
        Fill in the required details to proceed
      </p>
      <p v-else class="text-sm text-gray-500 mb-4">
        Review the information and ensure it's up to date.
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <DropdownSelect
          label="Dependent Type"
          v-model="form.dependent_type"
          :options="activeDependentType"
        />

        <DropdownSelect
          label="Civil Status"
          v-model="form.civil_status"
          :options="activeCivilStatus"
        />

        <DropdownSelect
          label="Relationship"
          v-model="form.dependent_relationship"
          :options="activeDependentRelationship"
        />

        <div class="flex gap-3">
          <InputWithFloatingLabel
            ref="ageMinInputRef"
            v-model="form.age_min"
            :fieldLabel="'Minimum Age Limit'"
            class="w-1/2"
          />

          <InputWithFloatingLabel
            v-model="form.age_max"
            :fieldLabel="'Maximum Age Limit'"
            class="w-1/2"
          />
        </div>

        <p v-if="ageError" class="text-red-500 text-sm mt-1">
          {{ ageError }}
        </p>

        <CheckToggleAndLabel
          class="flex-1"
          :toggle="true"
          v-model="form.is_active"
          :labelDetail="'Activate FlexBen Policy'"
        />

        <div class="flex justify-between gap-2">
          <button
            type="button"
            @click="handleClose"
            class="w-1/2 border-1 text-gray-700 px-4 py-2 rounded dark:text-white cursor-pointer"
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
            {{ isEdit ? 'Update' : 'Save' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
