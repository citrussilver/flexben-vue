<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

const props = defineProps({
  isEditMode: {
    type: Boolean,
    default: false,
  },
  allowDeductionRemindersData: {
    type: Object,
    default: {},
  },
})

const emit = defineEmits(['close', 'update-successful'])

const close = () => {
  emit('close')
}

// group your store declaration and store variables destructuring
import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { civilStatuses } = storeToRefs(sysStore)

const form = ref({
  is_reminder_pdf_view: false,
  is_reminder_summary_view: false,
  reminder_details: '',
})

watch(
  () => props.allowDeductionRemindersData,
  async (newObject) => {
    if (newObject) {
      form.value.is_reminder_summary_view = newObject.is_reminder_summary_view
      form.value.is_reminder_pdf_view = newObject.is_reminder_pdf_view
      form.value.reminder_details = newObject.reminder_details
    }
  },
  { immediate: true }
)

const isTemporarilyHidden = ref(false)
const reminderDetailsInputRef = ref(null)

const handleUpdate = async () => {
  isTemporarilyHidden.value = true
  emit('update-successful', form.value)
}

// To track unsaved changes
const initialFormState = ref(null)

const isFormDirty = computed(() => {
  if (!initialFormState.value) {
    return false // Form hasn't loaded yet
  }

  const formChanged =
    JSON.stringify(form.value) !== JSON.stringify(initialFormState.value.form)

  return formChanged
})

const cancel = async () => {
  // If the form has no changes, just close it.
  if (!isFormDirty.value) {
    close()
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to stop editing deduction reminder?<br>Information will not be saved.</span>',
    '',
    'warning',
    true,
    2000
  )
  if (confirmed) {
    isTemporarilyHidden.value = true
    close()
  } else {
    isTemporarilyHidden.value = false
  }
}

onMounted(async () => {
  document.documentElement.style.overflow = 'hidden'

  // Capture a deep copy of the initial state for dirty checking AFTER data is set
  initialFormState.value = {
    form: JSON.parse(JSON.stringify(form.value)),
  }

  // Focus on reminder details input when modal opens
  await nextTick()
  if (reminderDetailsInputRef.value?.focus) {
    reminderDetailsInputRef.value.focus()
  }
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
        id="allow-deduction-reminders-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="text-md font-semibold dark:text-white">
            Allow Deduction Reminders
          </div>
          <div class="text-sm text-gray-600">
            Enable reminders in Enrollment Summary or PDF.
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

      <div id="allow-deduction-reminders-form-content" class="mt-8">
        <InputWithFloatingLabel
          ref="reminderDetailsInputRef"
          v-model="form.reminder_details"
          :fieldLabel="'Reminder Text'"
          :showClearButton="true"
          :isRequired="false"
        />
        <CheckToggleAndLabel
          class="mt-2 w-full"
          v-model="form.is_reminder_summary_view"
          :toggle="true"
          :labelDetail="'Summary'"
        />
        <CheckToggleAndLabel
          class="mt-2 w-full"
          v-model="form.is_reminder_pdf_view"
          :toggle="true"
          :labelDetail="'PDF'"
        />
      </div>

      <div
        id="allow-deduction-reminders-buttons-group"
        class="mt-4 flex gap-2 justify-center"
      >
        <AnimatedFormButton
          :bgColor="'bg-transparent'"
          :label="'Cancel'"
          :textColor="'text-gray-600'"
          @click="cancel"
        />
        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :label="'Update'"
          @click="handleUpdate"
        />
      </div>
    </div>
  </div>
</template>
