<!-- src\components\FormModals\UserGroup\UserGroupImportModal.vue -->

<script setup>
import { ref } from 'vue'
import { useUserManagementStore } from '@/stores/userManagementStore.js'
import { useModal } from '@/composables/useModal.js'
import UserGroupErrorModal from './UserGroupErrorModal.vue'

const props = defineProps({
  groupId: {
    type: Number,
    required: true,
  },
})

const { showModal } = useModal()
const userStore = useUserManagementStore()

const emit = defineEmits(['close', 'imported'])
const handleClose = () => emit('close')

const fileInput = ref(null)
const selectedFile = ref(null)
const showErrorModal = ref(false)
const errorData = ref(null)

const triggerFileUpload = () => {
  fileInput.value.click()
}

const handleFileChange = (event) => {
  selectedFile.value = event.target.files[0]
}

const downloadUserTemplate = () => {
  userStore.downloadUserGroupTemplate()
}

const submitUpload = async () => {
  if (!selectedFile.value) {
    await showModal('Please select a file first.', '', 'warning')
    return
  }

  const confirmed = await showModal(
    'Are you sure you want to import users from this file? This may add or update members in the group.',
    '',
    'warning',
    true
  )
  if (!confirmed) return

  try {
    const formData = new FormData()
    formData.append('file', selectedFile.value)
    formData.append('user_group_id', props.groupId)

    const response = await userStore.uploadUserGroup(formData)

    if (response?.success === true) {
      await userStore.fetchGroupById(props.groupId)
      await showModal('Users imported successfully!', '', 'success')
      emit('imported')
      handleClose()
    } else {
      const errorResponseData = response?.error?.raw?.response?.data

      if (
        errorResponseData?.messages &&
        (errorResponseData.messages.error ||
          errorResponseData.messages.errors ||
          errorResponseData.messages.message)
      ) {
        errorData.value = errorResponseData
        showErrorModal.value = true
      } else {
        await showModal(
          response?.error?.message ||
            'Duplicate found: a member already exists in the group.',
          '',
          'error'
        )
      }
    }
  } catch (err) {
    // Check if error response contains structured error data
    if (
      err?.response?.data?.messages &&
      (err.response.data.messages.error ||
        err.response.data.messages.errors ||
        err.response.data.messages.message)
    ) {
      errorData.value = err.response.data
      showErrorModal.value = true
    } else {
      await showModal(
        err?.message || 'Something went wrong while importing.',
        '',
        'error'
      )
    }
  }
}

const handleErrorModalClose = () => {
  showErrorModal.value = false
  errorData.value = null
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
        <h2 class="text-lg font-semibold">Import users from Excel</h2>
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
              Employee number, Employee Name (Last name, First name, Middle
              Name), & User group
            </span>
          </li>
          <li>Step 3: Upload your file using the button below.</li>
        </ul>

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
            @click="downloadUserTemplate"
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

  <!-- Error Modal -->
  <UserGroupErrorModal
    v-if="showErrorModal"
    :backend-error="errorData"
    @close="handleErrorModalClose"
    @close-import-modal="handleClose"
  />
</template>
