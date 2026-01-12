<!-- src\components\FormModals\Category.vue -->

<script setup>
import { toRefs, computed, ref, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
import { useModal } from '@/composables/useModal.js'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'

const { showModal } = useModal()
const store = useFlexbenCategoryStore()
const { activeFlexbenCategories } = storeToRefs(store)
const { createFlexbenCategory, updateFlexbenCategory } = store

const props = defineProps({
  form: Object,
  isEdit: Boolean,
})
const emit = defineEmits(['submit', 'close'])
const { form, isEdit } = toRefs(props)

const categoryCodeInputRef = ref(null)

const handleClose = () => emit('close')

onMounted(async () => {
  // Focus on category code input when modal opens
  await nextTick()
  if (categoryCodeInputRef.value?.focus) {
    categoryCodeInputRef.value.focus()
  }
})

const isDescriptionDuplicate = computed(() => {
  if (!form.value?.description?.trim()) return false
  return activeFlexbenCategories.value.some(
    (c) =>
      c.description.toLowerCase() ===
        form.value.description.trim().toLowerCase() &&
      c.flexben_category_id !== form.value.flexben_category_id
  )
})

const isCategoryCodeDuplicate = computed(() => {
  if (!form.value?.category_code?.trim()) return false

  if (
    isEdit.value &&
    form.value.category_code.trim().toLowerCase() ===
      form.value.original_code?.toLowerCase()
  ) {
    return false
  }

  return activeFlexbenCategories.value.some(
    (g) =>
      g.category_code.toLowerCase() ===
        form.value.category_code.trim().toLowerCase() &&
      g.flexben_category_id !== form.value.flexben_category_id
  )
})

const isCategoryCodeTooLong = computed(() => {
  if (!form.value?.category_code?.trim()) return false
  return form.value.category_code.trim().length > 4
})

const isFormValid = computed(() => {
  return (
    form.value.category_code?.trim().length > 0 &&
    form.value.description?.trim().length > 0 &&
    !isDescriptionDuplicate.value &&
    !isCategoryCodeDuplicate.value &&
    !isCategoryCodeTooLong.value
  )
})

const handleSubmit = async () => {
  if (!isFormValid.value) {
    await showModal(
      '<b>Validation Error</b>',
      'Please check your inputs and fix validation issues before submitting.',
      'error'
    )
    return
  }

  const confirmMessage = isEdit.value
    ? 'Are you sure you want to modify this category?\nThis action cannot be undone.'
    : 'Are you sure you’d like to add this category?'

  const confirmed = await showModal(confirmMessage, '', 'warning', true)
  if (!confirmed) return

  try {
    let res
    const payload = {
      category_code: form.value.category_code.trim(),
      description: form.value.description.trim(),
      is_active: form.value.is_active ? 1 : 0,
    }

    if (isEdit.value) {
      res = await updateFlexbenCategory(form.value.flexben_category_id, payload)
    } else {
      res = await createFlexbenCategory(payload)
    }

    if (res.success) {
      await showModal(
        `<b>Category ${isEdit.value ? 'Updated' : 'Created'}</b>`,
        `Category ${isEdit.value ? 'updated' : 'added'} successfully!`,
        'success'
      )
      emit('submit', res.data)
      handleClose()
    } else {
      // Handle API error response correctly
      const msg =
        res?.error?.message || // ✅ useCrudWrapper already extracts the message
        'Failed to save category.'

      await showModal('<b>Failed</b>', msg, 'error')
    }
  } catch (err) {
    const msg =
      err?.response?.data?.messages?.[0] || // ✅ backend messages array
      err?.response?.data?.message ||
      err?.message ||
      'Something went wrong. Please try again.'

    await showModal('<b>Unexpected Error</b>', msg, 'error')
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
        {{ isEdit ? 'Update Category' : 'Add New Category' }}
      </h2>
      <p class="text-sm text-gray-500 mb-4">
        {{
          isEdit
            ? "Review the information and ensure it's up to date."
            : 'Fill in the required details to proceed'
        }}
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <InputWithFloatingLabel
          ref="categoryCodeInputRef"
          v-model="form.category_code"
          :fieldLabel="'Category Code'"
        />

        <p v-if="isCategoryCodeDuplicate" class="text-red-500 text-sm mt-1">
          Category code already exists. Please choose another.
        </p>

        <p v-if="isCategoryCodeTooLong" class="text-red-500 text-sm mt-1">
          Category code must not exceed 4 characters.
        </p>

        <InputWithFloatingLabel
          v-model="form.description"
          :fieldLabel="'Description'"
        />

        <p v-if="isDescriptionDuplicate" class="text-red-500 text-sm mt-1">
          Description already exists. Please choose another.
        </p>

        <div
          class="flex items-center ps-4 border border-gray-200 rounded-sm dark:border-gray-700"
        >
          <label class="flex items-center cursor-pointer w-full py-4">
            <input
              type="checkbox"
              id="is_active"
              v-model="form.is_active"
              :true-value="true"
              :false-value="false"
              class="sr-only peer"
            />

            <div
              class="relative flex-shrink-0 w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5 peer-checked:after:border-white"
            ></div>

            <span
              class="ms-3 text-sm font-normal text-gray-500 peer-checked:text-black dark:peer-checked:text-white"
            >
              Activate Flexben Category
            </span>
          </label>
        </div>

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
