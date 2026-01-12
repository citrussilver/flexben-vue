<!-- src/components/FormModals/DependentRelationship.vue -->
<script setup>
import { toRefs, computed, ref, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useDependentRelationshipStore } from '@/stores/dependentRelationshipStore.js'
import { useModal } from '@/composables/useModal.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'

const { showModal } = useModal()

const dependentRelationshipStore = useDependentRelationshipStore()
const { dependentRelationships } = storeToRefs(dependentRelationshipStore)
const {
  createDependentRelationship,
  updateDependentRelationship,
  fetchDependentRelationship,
} = dependentRelationshipStore

const props = defineProps({
  form: Object,
  isEdit: Boolean,
})
const emit = defineEmits(['submit', 'close'])
const { form, isEdit } = toRefs(props)

const handleClose = () => emit('close')

const descriptionInputRef = ref(null)

onMounted(async () => {
  // Focus on description input when modal opens
  await nextTick()
  if (descriptionInputRef.value?.focus) {
    descriptionInputRef.value.focus()
  }
})

const isDescriptionDuplicate = computed(() => {
  if (!form.value?.description?.trim()) return false

  if (
    isEdit.value &&
    form.value.description.trim().toLowerCase() ===
      form.value.original_name?.toLowerCase()
  ) {
    return false
  }

  return dependentRelationships.value.some(
    (g) =>
      g.description.toLowerCase() ===
      form.value.description.trim().toLowerCase()
  )
})

const isFormValid = computed(() => {
  return (
    form.value.description?.trim().length > 0 && !isDescriptionDuplicate.value
  )
})

const handleSubmit = async () => {
  if (!isFormValid.value) return

  const confirmMessage = isEdit.value
    ? 'Are you sure you want to modify this dependent relationship?\nThis action cannot be undone.'
    : 'Are you sure you’d like to add this dependent relationship?'

  const confirmed = await showModal(confirmMessage, '', 'warning', true)

  if (!confirmed) return

  try {
    let res

    if (isEdit.value) {
      res = await updateDependentRelationship(
        form.value.dependent_relationship_id,
        {
          description: form.value.description.trim(),
          is_active: form.value.is_active ? 1 : 0,
        }
      )

      if (res.success) {
        await fetchDependentRelationship()
        await showModal(
          '<b>Dependent Relationship Updated</b>',
          'Dependent Relationship updated successfully!',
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
          'Failed to update dependent relationship.'
        await showModal('<b>Update Failed</b>', msg, 'error')
      }
    } else {
      res = await createDependentRelationship({
        description: form.value.description.trim(),
        is_active: form.value.is_active ? 1 : 0,
      })

      if (res.success) {
        await fetchDependentRelationship()
        await showModal(
          '<b>Dependent Relationship Created</b>',
          'Dependent Relationship added successfully!',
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
          'Failed to create Dependent Relationship.'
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
        {{
          isEdit
            ? 'Update dependent relationship'
            : 'Add new dependent relationship'
        }}
      </h2>
      <p v-if="!isEdit" class="text-sm text-gray-500 mb-4">
        Fill in the required details to proceed
      </p>
      <p v-else class="text-sm text-gray-500 mb-4">
        Review the information and ensure it's up to date.
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div class="relative">
          <InputWithFloatingLabel
            ref="descriptionInputRef"
            v-model="form.description"
            :fieldLabel="'Dependent Relationship'"
          />

          <p v-if="isDescriptionDuplicate" class="text-red-500 text-sm mt-1">
            Dependent Relationship already exists. Please choose another.
          </p>
        </div>

        <CheckToggleAndLabel
          class="flex-1"
          v-model="form.is_active"
          :toggle="true"
          :labelDetail="'Activate Dependent Relationship'"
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
            Save
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
