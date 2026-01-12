<!-- src\components\FormModals\UploadingOfPoints\UploadingOfPointsModal.vue -->
<script setup>
import { ref, onMounted, computed } from 'vue'
import { useModal } from '@/composables/useModal.js'
import { useUploadingOfPointsStore } from '@/stores/uploadingOfPointsStore.js'
import { getActiveFlexBenYearAPI } from '@/https/flexben-years-api.js'
import UploadingOfPointsErrorModal from '@/components/FormModals/UploadingOfPoints/UploadingOfPointsErrorModal.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'

const { showModal } = useModal()
const uploadingOfPointsStore = useUploadingOfPointsStore()

const selectedFile = ref(null)
const fileInput = ref(null)

const is_merge = ref(false)
const isVlPoints = ref(false)
const isPremiumPoints = ref(false)
const isAdditionalPoints = ref(true)
const model = defineModel({ type: Boolean })
const activeYear = ref('')
const hasChanges = ref(false)

const emit = defineEmits(['close', 'imported', 'update:toggle'])
const handleClose = async () => {
  if (hasChanges.value) {
    const confirmed = await showModal(
      '<b>Confirm Cancel</b>',
      'Are you sure you want to cancel? Any unsaved changes will be lost.',
      'warning',
      true
    )

    if (!confirmed) return
  }

  emit('close')
}
defineProps({
  toggle: Boolean,
  labelDetail: String,
})

const triggerFileUpload = () => fileInput.value.click()
const handleFileChange = (e) => {
  selectedFile.value = e.target.files[0]
  hasChanges.value = true
}

const showErrorModal = ref(false)
const errorPayload = ref({
  errors: {},
  errorCount: 0,
  invalidErrorCount: 0,
  duplicateErrorCount: 0,
  backendError: null,
})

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

  const confirmed = await showModal(
    '',
    `<b>Are you sure you want to upload this FlexBen points? This action cannot be undone.</b>`,
    'warning',
    true
  )

  if (!confirmed) return

  try {
    const formData = new FormData()
    formData.append('employee_points_template', selectedFile.value)
    formData.append('is_merge', is_merge.value ? 1 : 0)

    const response = await uploadingOfPointsStore.uploadPoint(formData)

    if (response?.status === 200) {
      await showModal(
        '<b>Success</b>',
        'Flexben Point Added Successfully!',
        'success'
      )
      emit('imported')
      handleClose()
    }
  } catch (err) {
    if (err.response?.data?.messages) {
      const messages = err.response.data.messages
      const errors = {}

      // Process all error types from the backend
      if (messages.error) {
        Object.entries(messages.error).forEach(([key, value]) => {
          errors[key] = parseErrors(Array.isArray(value) ? value : [value])
        })
      }

      errorPayload.value = {
        errors,
        errorCount: Number(messages.error_count) || 0,
        invalidErrorCount: Number(messages.invalid_error_count) || 0,
        duplicateErrorCount: Number(messages.duplicate_error_count) || 0,
        backendError: err.response.data, // Store the full backend error
      }
    }

    showErrorModal.value = true
  }
}

const downloadPointsTemplate = async () => {
  hasChanges.value = true

  const payload = {
    is_vl_points: isVlPoints.value ? 1 : 0,
    is_premium_points: isPremiumPoints.value ? 1 : 0,
    is_additional_points: isAdditionalPoints.value ? 1 : 0,
  }

  try {
    const res = await uploadingOfPointsStore.downloadPointsTemplate(payload)

    const blob = new Blob([res.data], { type: res.headers['content-type'] })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'flexben-points-template.xlsx'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  } catch (err) {
    await showModal('<b>Error</b>', 'Unable to download the template.', 'error')
  }
}

onMounted(async () => {
  try {
    const res = await getActiveFlexBenYearAPI()
    activeYear.value = res.data.data.year
  } catch (error) {
    activeYear.value = 'N/A'
  }
})
</script>

<template>
  <div
    id="uploading-points-modal"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
  >
    <div class="relative w-full max-w-3xl p-2 sm:p-4">
      <div class="relative bg-white rounded-lg shadow dark:bg-gray-800">
        <div
          class="flex items-start sm:items-center justify-between p-4 sm:p-5 rounded-t dark:border-gray-600"
        >
          <div class="flex-1 pr-2">
            <h2 class="text-base sm:text-lg font-semibold mb-1">
              Not sure about the template?
            </h2>
            <p class="text-xs sm:text-sm text-gray-500">
              Select the columns you want for your template, then click
              Download.
            </p>
          </div>
          <button
            @click="handleClose"
            type="button"
            class="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center dark:hover:bg-gray-600 dark:hover:text-white"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10
                8.586l4.293-4.293a1 1 0 111.414
                1.414L11.414 10l4.293
                4.293a1 1 0 01-1.414
                1.414L10 11.414l-4.293
                4.293a1 1 0 01-1.414-1.414L8.586
                10 4.293 5.707a1 1 0 010-1.414z"
                clip-rule="evenodd"
              ></path>
            </svg>
          </button>
        </div>

        <div
          class="p-4 sm:p-6 space-y-4 sm:space-y-5 text-gray-700 dark:text-gray-200"
        >
          <fieldset class="mt-3 border border-gray-200 rounded p-3 sm:p-4">
            <legend class="text-sm font-semibold text-gray-700 px-1">
              Template column (optional)
            </legend>

            <div
              class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-sm mt-2"
            >
              <label
                class="inline-flex items-center p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <input
                  v-model="isVlPoints"
                  type="checkbox"
                  class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                />
                <span class="ml-2 text-sm sm:text-base"
                  >Vacation Leave Point</span
                >
              </label>

              <label
                class="inline-flex items-center p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <input
                  v-model="isPremiumPoints"
                  type="checkbox"
                  class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                />
                <span class="ml-2 text-sm sm:text-base">Premium Point</span>
              </label>

              <label
                class="inline-flex items-center p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors sm:col-span-2 lg:col-span-1"
              >
                <input
                  v-model="isAdditionalPoints"
                  type="checkbox"
                  class="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                />
                <span class="ml-2 text-sm sm:text-base"
                  >Additional Point (optional)</span
                >
              </label>
            </div>
          </fieldset>

          <button
            @click="downloadPointsTemplate"
            class="mt-4 px-4 py-2 text-white bg-blue-600 rounded cursor-pointer hover:bg-blue-700 text-sm"
          >
            Download Template
          </button>

          <div class="border-t border-gray-200"></div>

          <div class="space-y-3">
            <div
              class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <h4 class="font-medium text-sm sm:text-base">
                Upload Flex Points
              </h4>
              <span class="text-xs sm:text-sm text-blue-600 font-semibold">
                Active Year: {{ activeYear }}
              </span>
            </div>

            <ol class="list-decimal list-inside text-xs sm:text-sm space-y-1">
              <li>
                Make sure your file contains the following columns in this exact
                order:
                <span class="font-semibold">
                  Employee Number, Year, Vacation Leave Points, Premium Points,
                  Additional (optional)
                </span>
              </li>
              <li>
                Before uploading, remove the green-highlighted headers. Keep the
                row titles with underscores as the first row (file header).
              </li>
              <li>Upload your XLSX file using the upload button below.</li>
            </ol>

            <div
              class="border-2 border-dashed border-gray-300 rounded-lg p-4 sm:p-6 cursor-pointer hover:border-blue-500 text-center transition-colors"
              @click="triggerFileUpload"
            >
              <p
                class="text-black dark:text-gray-100 font-medium text-sm sm:text-base"
              >
                Click to upload or drag and drop
              </p>
              <p class="text-xs text-gray-500 mt-1 break-words">
                {{ selectedFile ? selectedFile.name : 'Max file size: 10 MB' }}
              </p>
            </div>
            <input
              type="file"
              ref="fileInput"
              accept=".xls,.xlsx"
              class="hidden"
              @change="handleFileChange"
            />

            <label class="inline-flex items-center mt-2">
              <CheckToggleAndLabel
                class="flex-1"
                :toggle="true"
                v-model="is_merge"
                :labelDetail="'Toggle to merge new points with current points.'"
              />
            </label>
          </div>
        </div>

        <div
          class="flex flex-col sm:flex-row items-stretch sm:items-center justify-end p-4 sm:p-6 space-y-2 sm:space-y-0 sm:space-x-2 border-t border-gray-200 rounded-b dark:border-gray-600"
        >
          <button
            @click="handleClose"
            type="button"
            class="px-4 py-2 text-sm cursor-pointer text-gray-700 bg-white border rounded hover:bg-gray-100 order-2 sm:order-1"
          >
            Cancel
          </button>
          <button
            @click="submitUpload"
            type="button"
            :disabled="!selectedFile"
            class="px-4 py-2 text-sm text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed order-1 sm:order-2"
          >
            Upload
          </button>
        </div>
      </div>
    </div>
  </div>

  <UploadingOfPointsErrorModal
    v-if="showErrorModal"
    :backend-error="errorPayload.backendError"
    :errors="errorPayload.errors"
    :error-count="errorPayload.errorCount"
    :invalid-error-count="errorPayload.invalidErrorCount"
    :duplicate-error-count="errorPayload.duplicateErrorCount"
    @close="showErrorModal = false"
  />
</template>
