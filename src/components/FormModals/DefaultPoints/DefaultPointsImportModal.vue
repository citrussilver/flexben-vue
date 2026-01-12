<!-- src/components/FormModals/PointImportModal.vue -->
<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useModal } from '@/composables/useModal.js'
import DropdownSelect from '@/components/DropdownSelect.vue'
import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
import { useDefaultPointsStore } from '@/stores/useDefaultPointsStore.js'
import DefaultPointsErrorModal from '@/components/FormModals/DefaultPoints/DefaultPointsErrorModal.vue'

const { showModal } = useModal()

const flexbenCategoryStore = useFlexbenCategoryStore()
const { activeFlexbenCategories } = storeToRefs(flexbenCategoryStore)

const defaultPointsStore = useDefaultPointsStore()

const selectedCategory = ref(null)
const selectedFile = ref(null)
const fileInput = ref(null)

const showErrorModal = ref(false)
const errorPayload = ref({
  errors: {},
  errorCount: 0,
  invalidErrorCount: 0,
  duplicateErrorCount: 0,
  backendError: null,
})

const activeFlexbenCategoryOptions = computed(() =>
  activeFlexbenCategories.value.map((s) => ({
    id: s.flexben_category_id,
    description: s.description,
  }))
)

const emit = defineEmits(['close', 'imported'])
const handleClose = () => emit('close')

const triggerFileUpload = () => fileInput.value.click()
const handleFileChange = (e) => (selectedFile.value = e.target.files[0])

const parseErrors = (errorList = []) => {
  return errorList.map((err) => {
    // Ensure err is a string before calling match
    const errorString = typeof err === 'string' ? err : String(err)
    const match = errorString.match(/^Row\s+(\d+):\s*(.*)$/)
    return match
      ? { row: match[1], message: match[2] }
      : { row: '-', message: errorString }
  })
}

const submitUpload = async () => {
  if (!selectedFile.value) {
    await showModal(
      '<b>No File Selected</b>',
      'Please select a file first.',
      'warning'
    )
    return
  }

  if (!selectedCategory.value) {
    await showModal(
      '<b>No Category Selected</b>',
      'Please select a Flexben Category.',
      'warning'
    )
    return
  }

  const confirmed = await showModal(
    '',
    'Feel confident about this file? Make sure it aligns with the expected format.',
    'warning',
    true
  )

  if (!confirmed) return

  try {
    const formData = new FormData()
    formData.append('default_points_template', selectedFile.value)
    formData.append('flexben_category_id', selectedCategory.value)

    const response = await defaultPointsStore.uploadPoint(formData)

    if (response?.status === 200) {
      await showModal(
        '<b>Success</b>',
        'Points imported successfully!',
        'success'
      )
      emit('imported')
      handleClose()
    } else if (response?.status === 400) {
      // Check if there are detailed error messages to show in error modal
      if (response?.data?.messages?.errors) {
        const messages = response.data.messages
        const errors = {}

        // Process all error types from the backend
        if (messages.errors) {
          Object.entries(messages.errors).forEach(([key, value]) => {
            // Skip non-array fields like counts
            if (Array.isArray(value) && value.length > 0) {
              errors[key] = parseErrors(value)
            }
          })
        }

        errorPayload.value = {
          errors,
          errorCount: Number(messages.errors?.total_errors) || 0,
          invalidErrorCount: Number(messages.errors?.invalid_header_count) || 0,
          duplicateErrorCount:
            Number(messages.errors?.error_duplicate_counter) || 0,
          backendError: response.data, // Store the full backend error
        }

        showErrorModal.value = true
        // Don't close the import modal - let the error modal handle the close
      } else {
        // Fallback to generic error message if no detailed errors
        await showModal(
          '<b>Invalid File</b>',
          response?.data?.message ||
            'Invalid file format. Please check your file.',
          'error'
        )
      }
    } else {
      await showModal(
        '<b>Upload Failed</b>',
        response?.data?.message || 'Upload failed. Please check your file.',
        'error'
      )
    }
  } catch (err) {
    if (err.response?.data?.messages) {
      const messages = err.response.data.messages
      const errors = {}

      // Process all error types from the backend
      if (messages.errors) {
        Object.entries(messages.errors).forEach(([key, value]) => {
          // Skip non-array fields like counts
          if (Array.isArray(value) && value.length > 0) {
            errors[key] = parseErrors(value)
          }
        })
      }

      errorPayload.value = {
        errors,
        errorCount: Number(messages.errors?.total_errors) || 0,
        invalidErrorCount: Number(messages.errors?.invalid_header_count) || 0,
        duplicateErrorCount:
          Number(messages.errors?.error_duplicate_counter) || 0,
        backendError: err.response.data, // Store the full backend error
      }

      showErrorModal.value = true
      // Don't close the import modal - let the error modal handle the close
    } else {
      await showModal(
        '<b>Unexpected Error</b>',
        'Something went wrong while importing.',
        'error'
      )
    }
  }
}

onMounted(async () => {
  await flexbenCategoryStore.fetchActiveFlexbenCategory()
  if (activeFlexbenCategoryOptions.value.length > 0) {
    selectedCategory.value = activeFlexbenCategoryOptions.value[0].id
  }
})

const downloadPointsTemplate = async () => {
  if (!selectedCategory.value) {
    await showModal('Please select a Flexben Category first.', '', 'warning')
    return
  }

  const category = activeFlexbenCategoryOptions.value.find(
    (c) => c.id === selectedCategory.value
  )

  await defaultPointsStore.downloadTemplate(
    selectedCategory.value,
    category?.description || 'Category'
  )
}
</script>

<template>
  <div
    class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/30 backdrop-blur-sm"
  >
    <div
      class="relative bg-white rounded-lg shadow-lg max-w-lg w-full mx-4 my-8 overflow-hidden"
    >
      <div class="p-5 border-gray-200 flex justify-between items-center">
        <h2 class="text-lg font-semibold">Import default points from XLSX</h2>
        <button
          @click="handleClose"
          class="text-gray-400 hover:text-gray-600 text-xl font-bold"
        >
          ×
        </button>
      </div>

      <div class="p-5 space-y-4">
        <p class="text-sm text-black font-medium">
          Get Your Excel File Ready for Upload
        </p>
        <ul class="text-sm text-black space-y-1 mt-1">
          <li>Step 1: Select a spreadsheet in Excel format.</li>
          <li>
            Step 2: Make sure your file contains the following columns in this
            exact order:
            <br />
            <span class="font-medium mt-1">
              Job Position Category (based on your selected category), Allowance
              Type, Benefit Group, and Amount.
            </span>
          </li>
          <li>Step 3: Upload your XLSX file using the upload button below.</li>
        </ul>

        <DropdownSelect
          label="Flexben Category"
          :options="activeFlexbenCategoryOptions"
          v-model="selectedCategory"
        />

        <div
          class="border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:border-blue-500"
          @click="triggerFileUpload"
        >
          <p class="flex items-center justify-center text-black">
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              class="mr-2 shrink-0"
            >
              <path
                d="M19 13V14.2C19 15.8802 19 16.7202 18.673 17.362C18.3854 17.9265 17.9265 18.3854 17.362 18.673C16.7202 19 15.8802 19 14.2 19H5.8C4.11984 19 3.27976 19 2.63803 18.673C2.07354 18.3854 1.6146 17.9265 1.32698 17.362C1 16.7202 1 15.8802 1 14.2V13M15 6L10 1M10 1L5 6M10 1V13"
                stroke="#1A1A1A"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Click to upload or drag and drop
          </p>
          <p class="text-xs text-black mt-2 text-center">
            {{
              selectedFile
                ? selectedFile.name
                : 'Make sure your file is no larger than 10 MB.'
            }}
          </p>
        </div>

        <input
          type="file"
          ref="fileInput"
          accept=".xls,.xlsx,.csv"
          class="hidden"
          @change="handleFileChange"
        />

        <p class="text-sm text-black">
          Not sure about the format?
          <button
            @click="downloadPointsTemplate"
            class="text-blue-600 underline cursor-pointer"
          >
            Download our Excel template
          </button>
          and fill it in.
        </p>
      </div>

      <div class="p-4 flex justify-end gap-2">
        <button
          type="button"
          @click="handleClose"
          class="px-4 py-2 rounded border text-sm"
        >
          Cancel
        </button>
        <button
          @click="submitUpload"
          class="px-4 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          Submit
        </button>
      </div>
    </div>
  </div>

  <DefaultPointsErrorModal
    v-if="showErrorModal"
    :backend-error="errorPayload.backendError"
    :errors="errorPayload.errors"
    :error-count="errorPayload.errorCount"
    :invalid-error-count="errorPayload.invalidErrorCount"
    :duplicate-error-count="errorPayload.duplicateErrorCount"
    @close="showErrorModal = false"
    @close-import-modal="handleClose"
  />
</template>
