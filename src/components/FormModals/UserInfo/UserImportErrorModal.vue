<script setup>
import { computed, watch, ref } from 'vue'
import ErrorSummary from '@/components/ErrorSummary.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

const props = defineProps({
  errorsData: {
    type: Object,
    default: () => ({}),
  },
})

const errorSummary = computed(() => ({
  'Total Errors': props.errorsData.errorCount,
  'Duplicate Entries': props.errorsData.duplicateErrorCount,
  'Invalid Entries': props.errorsData.invalidErrorCount,
}))

const filteredErrors = computed(() => {
  if (!props.errorsData.errors) return {}

  const filtered = {}
  Object.entries(props.errorsData.errors).forEach(([key, errObject]) => {
    if (errObject && errObject.length > 0) {
      filtered[key] = errObject
    }
  })
  return filtered
})

const emit = defineEmits(['close'])
const close = () => emit('close')

const isTemporarilyHidden = ref(false)

const formatTitle = (key) => {
  const titles = {
    invalid: 'Invalid Fields',
    duplicate: 'Duplicate Entries',
    employee_number: 'Invalid Employee Numbers',
    invalid_field: 'Invalid Fields',
    duplicate_employee: 'Duplicate Employees',
  }
  return titles[key] || key.replace(/_/g, ' ')
}

watch(props.errorsData, (newVal) => {}, { immediate: true })
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
  >
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[640px] my-[64px]"
    >
      <div
        id="user-import-error-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="text-sm font-semibold dark:text-white">
            File Upload Failed
          </div>
          <div class="text-sm text-gray-600">
            We found several issues with your uploaded file.
          </div>
        </div>
        <div v-else class="flex items-center mt-4">
          <svg
            class="w-10 h-10 me-3 text-gray-200 dark:text-gray-700"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              d="M10 0a10 10 0 1 0 10 10A10.011 10.011 0 0 0 10 0Zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 13a8.949 8.949 0 0 1-4.951-1.488A3.987 3.987 0 0 1 9 13h2a3.987 3.987 0 0 1 3.951 3.512A8.949 8.949 0 0 1 10 18Z"
            />
          </svg>
          <div>
            <div
              class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-32 mb-2"
            ></div>
            <div
              class="w-48 h-2 bg-gray-200 rounded-full dark:bg-gray-700"
            ></div>
          </div>
        </div>
        <span class="sr-only">Skeleton Loading...</span>

        <button
          type="button"
          class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors transition-transform duration-200 ease-in-out active:translate-y-1"
          @click="close"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 5L15 15M5 15L15 5L5 15Z"
              stroke="#1A1A1A"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <div id="user-import-error-form-content">
        <ErrorSummary
          class="mb-4"
          title="Error Summary"
          subtitle="The file you uploaded contains errors that need to be resolved before uploading."
          :summary="errorSummary"
          columns-class="grid-cols-3"
        />

        <div v-for="(errObject, key) in filteredErrors" :key="key" class="mb-4">
          <h3 class="font-semibold text-red-500 mb-2">
            {{ formatTitle(key) }}
          </h3>
          <div
            class="bg-red-50 border border-red-200 rounded p-2 text-sm text-gray-700 whitespace-pre-line max-h-40 overflow-y-auto"
          >
            <div v-if="Array.isArray(errObject)">
              <!-- Separate duplicate and invalid entries -->
              <div
                v-if="errObject.some((e) => e.type === 'duplicate')"
                class="mb-3"
              >
                <h4 class="font-medium text-red-600 mb-1">
                  Duplicate Entries:
                </h4>
                <div
                  v-for="(e, index) in errObject.filter(
                    (e) => e.type === 'duplicate'
                  )"
                  :key="`duplicate-${index}`"
                  class="ml-2"
                >
                  <div v-if="typeof e === 'object'">
                    <div v-if="e.row && e.message">
                      Row {{ e.row }}: {{ e.message }}
                    </div>
                    <div v-else-if="e.message">
                      {{ e.message }}
                    </div>
                    <div v-else>
                      <pre class="text-xs">{{
                        JSON.stringify(e, null, 2)
                      }}</pre>
                    </div>
                  </div>
                  <div v-else-if="typeof e === 'string'">
                    {{ e }}
                  </div>
                  <div v-else>
                    <pre class="text-xs">{{ JSON.stringify(e, null, 2) }}</pre>
                  </div>
                </div>
              </div>

              <div
                v-if="errObject.some((e) => e.type === 'invalid')"
                class="mb-3"
              >
                <h4 class="font-medium text-red-600 mb-1">Invalid Entries:</h4>
                <div
                  v-for="(e, index) in errObject.filter(
                    (e) => e.type === 'invalid'
                  )"
                  :key="`invalid-${index}`"
                  class="ml-2"
                >
                  <div v-if="typeof e === 'object'">
                    <div v-if="e.row && e.message">
                      Row {{ e.row }}: {{ e.message }}
                    </div>
                    <div v-else-if="e.message">
                      {{ e.message }}
                    </div>
                    <div v-else>
                      <pre class="text-xs">{{
                        JSON.stringify(e, null, 2)
                      }}</pre>
                    </div>
                  </div>
                  <div v-else-if="typeof e === 'string'">
                    {{ e }}
                  </div>
                  <div v-else>
                    <pre class="text-xs">{{ JSON.stringify(e, null, 2) }}</pre>
                  </div>
                </div>
              </div>

              <!-- Fallback for entries without type or other types -->
              <div
                v-if="
                  errObject.some(
                    (e) => !e.type || !['duplicate', 'invalid'].includes(e.type)
                  )
                "
              >
                <div
                  v-for="(e, index) in errObject.filter(
                    (e) => !e.type || !['duplicate', 'invalid'].includes(e.type)
                  )"
                  :key="`other-${index}`"
                  class="ml-2"
                >
                  <div v-if="typeof e === 'object'">
                    <div v-if="e.row && e.message">
                      Row {{ e.row }}: {{ e.message }}
                    </div>
                    <div v-else-if="e.message">
                      {{ e.message }}
                    </div>
                    <div v-else>
                      <pre class="text-xs">{{
                        JSON.stringify(e, null, 2)
                      }}</pre>
                    </div>
                  </div>
                  <div v-else-if="typeof e === 'string'">
                    {{ e }}
                  </div>
                  <div v-else>
                    <pre class="text-xs">{{ JSON.stringify(e, null, 2) }}</pre>
                  </div>
                </div>
              </div>
            </div>

            <div v-else>
              <div v-for="(value, key) in errObject" :key="key">
                {{ value }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="user-import-error-button-group">
        <div class="flex gap-2 justify-end">
          <AnimatedFormButton
            :bgColor="'bg-blue-500'"
            :label="'Got it'"
            :textColor="'text-white'"
            @click="close"
          />
        </div>
      </div>
    </div>
  </div>
</template>
