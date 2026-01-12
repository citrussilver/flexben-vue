<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()
const { user } = storeToRefs(authStore)

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()
const { employeeFlexbenForms } = storeToRefs(employeeFlexbenFormStore)

const props = defineProps({
  pdfData: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['close'])

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

// const pdfPreviewUrl = ref('')
const isLoadingPreview = ref(true)
// openRetrievedEnrollmentFormPDF etc.

const isUserAdmin = ref(false)

const pdfDoc = ref(null)

watch(
  () => props.pdfData,
  (val) => {
    if (val) isLoadingPreview.value = false
    else isLoadingPreview.value = true
  },
  { immediate: true }
)

const generateAndPreviewPdf = async () => {
  isLoadingPreview.value = true
  //   await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()
  isLoadingPreview.value = false
}

const handlePDFDownload = async () => {
  if (!props.pdfData.pdfPreviewUrl) {
    alert('No PDF to download!')
    return
  }

  const link = document.createElement('a')
  link.href = props.pdfData.pdfPreviewUrl
  // Optionally, use a dynamic filename, or default to something sensible:
  const dynamicFileName = `${props.pdfData.flexbenYear}_Enrollment_Summary_${props.pdfData.employeeNumber}_${props.pdfData.fullName}.pdf`
  link.download = dynamicFileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const cancel = async () => {
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="text-sm font-semibold">Are you sure you want to stop viewing this PDF Enrollment Summary?</span>',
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

const handleRequestReset = async () => {
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    `<span class="font-semibold text-sm">Are you sure you'd like to reset this enrollment form?</span>`,
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const res = await employeeFlexbenFormStore.resetEnrollmentForm(
      props.pdfData.employeeFlexbenFormId
    )

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">Enrollment form reset successfully!</span>',
        '',
        'success',
        false,
        2000
      )
      emit('reset-successful')
      close()
    } else {
      await showModal(
        '<span class="text-sm font-semibold">Failed to reset enrollment form!</span>',
        '',
        'error',
        false,
        2000
      )
    }
  } else {
    // show again the modal
    isTemporarilyHidden.value = false
  }
}

onMounted(async () => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'
  await sysStore.fetchSysSettings()

  await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()

  // for identifying if user is admin
  try {
    // Check if user has user_id before proceeding
    if (!user.value?.user_id) {
      // Wait a bit for the user data to be loaded
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    const userStoreRes = await userStore.fetchUserById(user.value?.user_id)

    // Check if the response has the expected structure
    if (userStoreRes && userStoreRes.data) {
      isUserAdmin.value = userStoreRes.data.user.is_admin == '1' ? true : false
    } else {
      isUserAdmin.value = false
    }
  } catch (error) {
    isUserAdmin.value = false
  }

  generateAndPreviewPdf()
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
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[864px] my-[64px] flex flex-col h-[90vh]"
    >
      <div
        id="submitted-enrollment-form-pdf-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-sm">
            Preview Enrollment PDF Form
          </div>
          <div class="text-gray-600 text-xs">
            Preview your submitted enrollment form. You can download a copy for
            your records.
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
          @click="cancel"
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

      <div
        id="submitted-enrollment-form-pdf-form-content"
        class="flex-grow overflow-y-auto my-4 border border-gray-200 dark:border-gray-700 rounded-md"
      >
        <div
          v-if="isLoadingPreview"
          class="flex items-center justify-center h-full"
        >
          <p class="text-gray-500">Generating PDF preview...</p>
        </div>
        <iframe
          v-else
          :src="pdfData.pdfPreviewUrl"
          class="w-full h-full"
        ></iframe>
      </div>

      <div id="submitted-enrollment-form-pdf-button-group" class="mt-auto pt-4">
        <div class="flex gap-2 justify-end">
          <AnimatedFormButton
            :bgColor="'bg-transparent'"
            :label="'Cancel'"
            :textColor="'text-gray-600'"
            @click="cancel"
          />
          <AnimatedFormButton
            v-if="isUserAdmin"
            :bgColor="'bg-red-500'"
            :textColor="'text-white'"
            :label="'Reset'"
            @click="handleRequestReset"
          />
          <AnimatedFormButton
            v-if="sysStore.is_allow_reset_forms && !isUserAdmin"
            :bgColor="'bg-red-500'"
            :textColor="'text-white'"
            :label="'Request Reset'"
            @click="handleRequestReset"
          />
          <AnimatedFormButton
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Download'"
            @click="handlePDFDownload"
          />
        </div>
      </div>
    </div>
  </div>
</template>
