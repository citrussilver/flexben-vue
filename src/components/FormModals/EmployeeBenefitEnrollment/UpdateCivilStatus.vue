<script setup>
import { ref, reactive, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import DropdownSelect from '@/components/DropdownSelect.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

const props = defineProps({
  civilStatusData: {
    type: Object,
    default: {
      id: null,
      description: '',
    },
  },
})

const emit = defineEmits(['close', 'create-successful', 'update-successful'])

const close = () => {
  emit('close')
}

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { civilStatuses } = storeToRefs(sysStore)

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()

const isTemporarilyHidden = ref(false)

const handleUpdateCivilStatus = async () => {
  const confirmed = await showModal(
    '<span class="text-sm font-semibold">Changing your civil status will reset all existing benefit <br>allowances. Do you want to continue?</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const payload = {
      civil_status_id: civilStatusForm.id,
    }

    const res =
      await employeeFlexbenFormStore.updateEmployeeCivilStatus(payload)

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

const civilStatusForm = reactive({
  id: null,
  description: '',
})

watch(
  () => props.civilStatusData,
  async (newObject) => {
    try {
      if (!newObject) {
        return
      }

      const res = await sysStore.fetchCivilStatuses()

      if (res.success && res.data) {
        // Reassigning into reactive object.
        // assign its properties, by using Object.assign
        Object.assign(civilStatusForm, props.civilStatusData)

        // show active civil status only
        civilStatuses.value = civilStatuses.value.filter(
          (status) => status.is_active == '1'
        )
      }
    } catch (error) {}
  },
  { immediate: true }
)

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
        id="update-civil-status-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-xs">
            Update civil status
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

      <div id="update-civil-status-form-content" class="mt-3">
        <!-- Main components UI here -->
        <DropdownSelect
          label="Civil Status"
          v-model="civilStatusForm.id"
          :options="civilStatuses"
          :optionLabel="'civil_status'"
        />
      </div>

      <div id="update-civil-status-button-group" class="mt-3">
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
            @click="handleUpdateCivilStatus"
          />
        </div>
      </div>
    </div>
  </div>
</template>
<style></style>
