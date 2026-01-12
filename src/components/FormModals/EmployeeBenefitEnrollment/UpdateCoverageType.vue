<script setup>
import { ref, watch, onMounted, onUnmounted, reactive } from 'vue'
import { storeToRefs } from 'pinia'
import DropdownSelect from '@/components/DropdownSelect.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()

const props = defineProps({
  coverageTypeData: {
    type: Object,
    default: {
      id: null,
      description: '',
    },
  },
})

const emit = defineEmits(['close', 'update-successful'])

const close = () => {
  emit('close')
  // Restore background scrolling when modal closes
  document.documentElement.style.overflow = ''
}

const isTemporarilyHidden = ref(false)

const coverageTypes = [
  { id: 1, description: 'With dependent' },
  { id: 2, description: 'Without dependent' },
]

const handleUpdateCoverageType = async () => {
  const confirmed = await showModal(
    '<span class="text-sm font-semibold">Changing your coverage type will reset all existing <br>benefit allowances. Do you want to continue?</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const payload = {
      coverage_type: coverageTypeForm.description,
    }

    // api function call here
    const res =
      await employeeFlexbenFormStore.updateEmployeeCoverageType(payload)

    if (res.success) {
      emit('update-successful')
      close()
    } else {
      close()
      await showModal(
        `<span class="text-sm font-semibold">${res.error.message}</span>`,
        '',
        'error',
        false,
        2000
      )
    }
  }
}

const coverageTypeForm = reactive({
  id: null,
  description: '',
})

// const handleDataParser = () => {

// }

watch(
  () => props.coverageTypeData,
  async (newObject) => {
    try {
      if (!newObject) {
        return
      }

      // Reassigning into reactive object.
      // assign its properties, by using Object.assign
      Object.assign(coverageTypeForm, props.coverageTypeData)
    } catch (error) {}
  },
  { immediate: true }
)

const handleDropdownChange = async (arrayRef, id) => {
  let resultObj = arrayRef.find((a) => a.id === id)

  Object.assign(coverageTypeForm, resultObj)
}

onMounted(() => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'
})

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})
</script>
<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[416px] my-[64px]"
    >
      <div
        id="update-coverage-type-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-xs">
            Update coverage type
          </div>
          <div class="text-gray-600 text-xs">
            Review the information and ensure it's up to date.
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

      <div id="update-coverage-type-form-content" class="mt-3">
        <!-- Main components UI here -->
        <div
          v-if="!coverageTypeForm.id"
          class="bg-blue-50 rounded-md px-2 py-3 flex gap-2 justify-center"
        >
          <div>
            <svg
              class="w-[16px]"
              viewBox="0 0 16 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="8" cy="10" r="8" fill="#3B82F6" />
              <g clip-path="url(#clip0_670_165427)">
                <path
                  d="M7.99989 12.2226V10.0004M7.99989 7.77816H8.00545M13.5554 10.0004C13.5554 13.0686 11.0681 15.5559 7.99989 15.5559C4.93164 15.5559 2.44434 13.0686 2.44434 10.0004C2.44434 6.93213 4.93164 4.44482 7.99989 4.44482C11.0681 4.44482 13.5554 6.93213 13.5554 10.0004Z"
                  stroke="white"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </g>
              <defs>
                <clipPath id="clip0_670_165427">
                  <rect
                    width="13.3333"
                    height="13.3333"
                    fill="white"
                    transform="translate(1.33301 3.3335)"
                  />
                </clipPath>
              </defs>
            </svg>
          </div>
          <div class="text-xs">
            Don't forget to add your dependent's details before submitting.
          </div>
        </div>
        <DropdownSelect
          class="mt-2"
          label="Coverage Type"
          v-model="coverageTypeForm.id"
          @change="(newId) => handleDropdownChange(coverageTypes, newId)"
          :options="coverageTypes"
          :isRequired="false"
        />
      </div>

      <div id="update-coverage-type-button-group" class="mt-3">
        <div class="flex gap-2 justify-end">
          <AnimatedFormButton
            :bgColor="'bg-transparent'"
            :label="'Cancel'"
            :textColor="'text-gray-600'"
            @click="close"
          />
          <AnimatedFormButton
            class=""
            :bgColor="'bg-flexben-skyblue'"
            :textColor="'text-white'"
            :label="'Update'"
            @click="handleUpdateCoverageType"
          />
        </div>
      </div>
    </div>
  </div>
</template>
<style></style>
