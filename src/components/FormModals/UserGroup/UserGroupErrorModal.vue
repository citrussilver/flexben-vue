<!-- src\components\FormModals\UserGroup\UserGroupErrorModal.vue -->

<script setup>
import { computed } from 'vue'
import ErrorSummary from '@/components/ErrorSummary.vue'

const props = defineProps({
  errors: { type: Object, default: () => ({}) },
  errorCount: { type: Number, default: 0 },
  invalidErrorCount: { type: Number, default: 0 },
  duplicateErrorCount: { type: Number, default: 0 },
  // New prop for backend error object
  backendError: { type: Object, default: null },
})

const errorSummary = computed(() => {
  // If backend error is provided, use it directly
  if (props.backendError && props.backendError.messages) {
    return props.backendError
  }

  // Fallback to individual props
  return {
    'Total Errors': props.errorCount,
    'Duplicate Entries': props.duplicateErrorCount,
    'Invalid Entries': props.invalidErrorCount,
  }
})

const emit = defineEmits(['close', 'closeImportModal'])
const handleClose = () => {
  emit('close')
  emit('closeImportModal') // Also close the import modal
}

const formatTitle = (key) => {
  const titles = {
    employee_number: 'Invalid Employee Numbers',
    invalid_field: 'Invalid Fields',
    duplicate_employee: 'Duplicate Employees',
    required_field: 'Required Field Errors',
    invalid_user_group: 'Invalid User Group',
    invalid_employee_name: 'Invalid Employee Names',
    missing_employee_number: 'Missing Employee Numbers',
    missing_employee_name: 'Missing Employee Names',
    missing_user_group: 'Missing User Group',
  }
  return (
    titles[key] ||
    key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
  )
}

const formatObjectErrors = (errorObj) => {
  return Object.entries(errorObj)
    .map(([key, value]) => {
      // Handle empty key case (like duplicate_employee with empty string key)
      if (key === '') {
        return value
      }
      // Handle key-value pairs
      return `${key}: ${value}`
    })
    .join('\n')
}

// Handle backend error messages
const processedErrors = computed(() => {
  if (props.backendError && props.backendError.messages) {
    const backendErrors = {}

    // Handle simple message format (like "message": "error text")
    if (props.backendError.messages.message) {
      backendErrors['Error Message'] = [props.backendError.messages.message]
      return backendErrors
    }

    // Check both old and new error structure
    const errorObj =
      props.backendError.messages.error || props.backendError.messages.errors

    if (errorObj && typeof errorObj === 'object') {
      Object.entries(errorObj).forEach(([key, value]) => {
        // Skip count fields
        if (
          [
            'total_errors',
            'invalid_header_count',
            'error_duplicate_counter',
          ].includes(key)
        ) {
          return
        }

        if (Array.isArray(value)) {
          backendErrors[key] = value
        } else if (typeof value === 'object' && value !== null) {
          // Keep objects as objects for proper formatting
          backendErrors[key] = value
        } else {
          // Convert other types to arrays
          backendErrors[key] = [value]
        }
      })
    }
    return backendErrors
  }
  return props.errors
})
</script>

<template>
  <div
    class="fixed inset-0 z-[10000] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4"
  >
    <div
      class="bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-4xl max-h-[90vh] flex flex-col"
    >
      <!-- Header -->
      <div
        class="p-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0"
      >
        <h2 class="text-xl font-semibold">User Group Import Failed</h2>
        <p class="text-sm text-gray-500 mt-1">
          We found several issues with your uploaded file.
        </p>
      </div>

      <!-- Scrollable Content -->
      <div class="flex-1 overflow-y-auto p-6">
        <ErrorSummary
          class="mb-6"
          title="Error Summary"
          subtitle="The file you uploaded contains errors that need to be resolved before uploading."
          :summary="errorSummary"
          columns-class="grid-cols-4"
        />

        <div v-for="(errGroup, key) in processedErrors" :key="key" class="mb-6">
          <h3 class="font-semibold text-red-500 mb-2">
            {{ formatTitle(key) }}
          </h3>
          <div
            class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line max-h-60 overflow-y-auto"
          >
            <div v-if="Array.isArray(errGroup)">
              {{
                errGroup
                  .map((e) =>
                    typeof e === 'object'
                      ? e.row
                        ? `Row ${e.row}: ${e.message}`
                        : JSON.stringify(e)
                      : e
                  )
                  .join('\n')
              }}
            </div>

            <div v-else-if="typeof errGroup === 'object'">
              {{ formatObjectErrors(errGroup) }}
            </div>

            <div v-else>
              {{ errGroup }}
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end flex-shrink-0"
      >
        <button
          @click="handleClose"
          class="px-6 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
        >
          Got It
        </button>
      </div>
    </div>
  </div>
</template>
