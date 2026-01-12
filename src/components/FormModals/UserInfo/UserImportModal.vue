<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useUserStore } from '@/stores/userStore.js'
import { useModal } from '@/composables/useModal.js'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import UserImportErrorModal from '@/components/FormModals/UserInfo/UserImportErrorModal.vue'

const props = defineProps({})

const { showModal } = useModal()
const userStore = useUserStore()

const emit = defineEmits(['close', 'imported'])

const isTemporarilyHidden = ref(false)
const isLoading = ref(false)

const close = () => {
  isTemporarilyHidden.value = true
  emit('close')
}

const fileInput = ref(null)
const selectedFile = ref(null)

const triggerFileUpload = () => {
  fileInput.value.click()
}

const handleFileChange = (event) => {
  selectedFile.value = event.target.files[0]
}

const isModalOpenUserImportErrorModal = ref(false)
const errorPayload = ref({
  errors: {},
  errorCount: 0,
  invalidErrorCount: 0,
  duplicateErrorCount: 0,
})

const closeUserImportErrorModal = () => {
  isModalOpenUserImportErrorModal.value = false
  isTemporarilyHidden.value = false
}

const submitUpload = async () => {
  if (selectedFile.value) {
    isTemporarilyHidden.value = true

    const confirmed = await showModal(
      '<span class="text-sm font-semibold">Feel confident about this file?<br>Make sure it aligns with the expected format.</span>',
      '',
      'warning',
      true,
      2000
    )

    if (confirmed) {
      const formData = new FormData()

      formData.append('file', selectedFile.value)

      // Show loading screen
      isLoading.value = true

      const res = await userStore.importUsers(formData)

      if (res.success) {
        // Hide loading screen
        isLoading.value = false

        await showModal(
          '<span class="text-sm font-semibold">Imported successfully!</span>',
          'Great! You can now view and manage your imported users.',
          'success'
        )
        emit('imported')
        isTemporarilyHidden.value = true
        close()
      } else {
        // Hide loading screen
        isLoading.value = false
        // Check if we have detailed error messages with errors array
        const hasDetailedErrors =
          res.error.raw?.response?.data?.messages?.errors

        if (hasDetailedErrors && Array.isArray(hasDetailedErrors)) {
          // Handle detailed error structure with errors array
          const errorMessagesArray = hasDetailedErrors

          errorPayload.value = {
            errors: {
              invalid:
                errorMessagesArray.filter((e) => e.error_type === 'invalid') ||
                [],
              duplicate:
                errorMessagesArray.filter(
                  (e) => e.error_type === 'duplicate'
                ) || [],
            },
            errorCount: Number(errorMessagesArray.length) || 0,
            invalidErrorCount: errorMessagesArray.filter(
              (e) => e.error_type === 'invalid'
            ).length,
            duplicateErrorCount: errorMessagesArray.filter(
              (e) => e.error_type === 'duplicate'
            ).length,
          }

          isModalOpenUserImportErrorModal.value = true
        } else {
          // Handle simple one-liner error message

          await showModal(
            `<span class="text-sm font-semibold">${res.error.message}<span>`,
            '',
            'error'
          )

          isTemporarilyHidden.value = false
        }
      }
    } else {
      isTemporarilyHidden.value = false
    }
  }
}

const downloadedTemplate = ref(null)

const handleExcelDownload = async () => {
  // useful here if you want to show a loading spinner
  // and know when the API call is complete.
  const res = await userStore.downloadUserExcelTemplate()

  if (!res.success) {
    await showModal(
      `<span class="text-sm font-semibold">${res.error.message}</span>`,
      '',
      'error',
      false,
      2000
    )
  }
}

const parseErrors = (errorList = []) => {
  return errorList.map((err) => {
    // Ensure err is a string before calling match()
    const errorString = typeof err === 'string' ? err : String(err)
    const match = errorString.match(/^Row\s+(\d+):\s*(.*)$/)
    return match
      ? { row: match[1], message: match[2] }
      : { row: '-', message: errorString }
  })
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
      class="bg-white dark:bg-gray-800 rounded-lg shadow-lg w-[640px] mx-4 my-8 overflow-hidden"
    >
      <!-- Header -->
      <div class="mt-4 p-5 border-gray-200 flex justify-between items-center">
        <h2 class="text-sm font-semibold">Import users from XLSX</h2>
        <button
          @click="close"
          class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 18L18 6M6 6L18 18"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <!-- Body -->
      <div class="px-5 space-y-4">
        <p class="text-sm text-black font-medium">
          Get Your XLSX File Ready for Upload
        </p>
        <ul class="text-sm text-black space-y-1 mt-1">
          <li>
            <span class="font-semibold">Step 1</span>: Select a spreadsheet in
            XLSX/Excel format.
          </li>
          <li class="mt-2">
            <span class="font-semibold">Step 2</span>: Make sure your file
            contains the following columns in this exact order:
            <br />
            <div class="font-medium mt-1 ml-12">
              Employee Number, IPin, Last Name, First Name, Middle Name,
              Birthdate, Gender, Civil Status, Company Email, Job Position /
              Title, Employee Status, Job Grade, Basic Income, Coverage Type,
              Cost Center, Active Flexben User (Y/N), Flexible Benefits
              Reference, Flexible Benefits Meal Allowance (Y/N).
            </div>
          </li>
          <li class="mt-2">
            <span class="font-semibold">Step 3</span>: Before uploading,
            <span class="font-semibold"
              >remove the green-highlighted headers. Keep the row titles</span
            >
            <div class="ml-12">
              <span class="font-semibold">with underscores</span> as the
              <span class="font-semibold">first row</span> (file header).
            </div>
          </li>
          <li class="mt-2">
            <span class="font-semibold">Step 4</span>: Upload your file using
            the button below.
          </li>
        </ul>

        <!-- Upload box -->
        <div
          :class="[
            'border-2 border-dashed rounded-lg p-6 cursor-pointer hover:border-blue-500 flex gap-3',
            {
              'border-gray-300 bg-gray-200': !selectedFile,
              'border-blue-300 bg-blue-100': selectedFile,
            },
          ]"
          @click="triggerFileUpload"
        >
          <div class="pt-1">
            <svg
              class="w-[20px] h-[20px]"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M19 13V14.2C19 15.8802 19 16.7202 18.673 17.362C18.3854 17.9265 17.9265 18.3854 17.362 18.673C16.7202 19 15.8802 19 14.2 19H5.8C4.11984 19 3.27976 19 2.63803 18.673C2.07354 18.3854 1.6146 17.9265 1.32698 17.362C1 16.7202 1 15.8802 1 14.2V13M15 6L10 1M10 1L5 6M10 1V13"
                stroke="#1A1A1A"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <div>
            <p class="font-semibold text-[16px]">
              Click to upload or drag and drop
            </p>

            <p class="text-[14px] text-gray-600">
              {{
                selectedFile
                  ? selectedFile.name
                  : 'Make sure your Excel file is no larger than 10 MB.'
              }}
            </p>
          </div>
        </div>

        <!-- Hidden file input -->
        <input
          type="file"
          ref="fileInput"
          accept=".xls,.xlsx,.XLSX"
          class="hidden"
          @change="handleFileChange"
        />

        <p class="text-sm text-black">
          Not sure about the format?
          <button
            @click="handleExcelDownload"
            class="text-blue-600 underline cursor-pointer"
          >
            Download our Excel template
          </button>
          and fill it in.
        </p>
      </div>

      <!-- Footer -->
      <div class="p-4 flex justify-end gap-1">
        <AnimatedFormButton
          :bgColor="'bg-transparent'"
          :textColor="'text-gray-600'"
          :label="'Cancel'"
          @click="close"
        />
        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :label="'Upload'"
          :disabled="!selectedFile"
          @click="submitUpload"
        />
      </div>
    </div>

    <!-- Loading Overlay -->
    <div
      v-if="isLoading"
      class="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <div
        class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 max-w-md mx-4"
      >
        <div class="flex flex-col items-center justify-center gap-4">
          <!-- Spinner -->
          <div class="relative">
            <div
              class="w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin"
            ></div>
          </div>

          <!-- Loading Text -->
          <div class="text-center">
            <h3
              class="text-lg font-semibold text-gray-900 dark:text-white mb-2"
            >
              Importing Users
            </h3>
            <p class="text-sm text-gray-600 dark:text-gray-400">
              Please wait while we process your file...
            </p>
          </div>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <UserImportErrorModal
        v-if="isModalOpenUserImportErrorModal"
        :errorsData="errorPayload"
        @close="closeUserImportErrorModal"
      />
    </Teleport>
  </div>
</template>
