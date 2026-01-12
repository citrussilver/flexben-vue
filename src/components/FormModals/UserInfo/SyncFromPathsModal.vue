<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import DataTable from '@/components/DataTable.vue'
import DataTableV2 from '@/components/DataTableV2.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import ButtonWithTooltip from '@/components/Buttons/ButtonWithTooltip.vue'
import AutoCompleteSearch from '@/components/AutoCompleteSearch.vue'

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { isBatchSyncProgressStatusLoading, isBatchSyncModalVisible } =
  storeToRefs(sysStore)

import { useUserManagementStore } from '@/stores/userManagementStore.js'
const userManageStore = useUserManagementStore()
const { userInfos } = storeToRefs(userManageStore)

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()
const { usersMappedFields } = storeToRefs(userStore)

import { useToast } from '@/composables/useToast'
const { handleShowToast } = useToast()

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useTableColumnsV2 } from '@/composables/useTableColsV2.js'
const { generateColumnsV2 } = useTableColumnsV2()

const dynamicColumns = ref([])

const isModalOpen = ref(false)

// Server-side pagination state
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)
const isLoading = ref(false)

const open = () => {
  isModalOpen.value = true

  document.body.style.overflow = 'hidden'
}
const close = () => {
  selectedRows.value = []

  isModalOpen.value = false
  document.body.style.overflow = ''
}
defineExpose({ open, close })

// This ref is bound to the search component with v-model
const selectedRows = ref([])

const selectedCount = computed(() => selectedRows.value.length)

const sortedUserInfos = computed(() => {
  // For server-side pagination, return the data as-is since sorting is handled by the server
  if (!usersMappedFields.value || !Array.isArray(usersMappedFields.value)) {
    return []
  }

  // If server-side pagination is enabled, return data without client-side sorting
  return usersMappedFields.value
})

const selectableUsers = computed(() => {
  if (!usersMappedFields.value || !Array.isArray(usersMappedFields.value)) {
    return []
  }
  return usersMappedFields.value.filter((user) => user.is_syncable)
})

const areAllSelected = computed(() => {
  // Check that there are users to select and that the counts match
  // return usersMappedFields.value.length > 0 && usersMappedFields.value.length === selectedRows.value.length;
  return (
    selectableUsers.value.length > 0 &&
    selectableUsers.value.length === selectedRows.value.length
  )
})

// Dynamic modal height based on content
const modalHeight = computed(() => {
  const rowCount = sortedUserInfos.value.length
  const currentPageSize = pageSize.value

  // Calculate approximate height needed
  const headerHeight = 80 // Header + search controls
  const tableHeaderHeight = 50
  const rowHeight = 48 // Approximate height per row
  const paginationHeight = 50
  const buttonGroupHeight = 70
  const padding = 32 // Modal padding (p-2 sm:p-3)

  if (rowCount <= 5) {
    // For small content, calculate exact height needed
    const visibleRows = Math.min(rowCount, currentPageSize)
    const contentHeight =
      headerHeight +
      tableHeaderHeight +
      visibleRows * rowHeight +
      paginationHeight +
      buttonGroupHeight +
      padding

    return {
      height: `${Math.max(contentHeight, 400)}px`,
      minHeight: '400px',
      maxHeight: '85vh',
    }
  } else {
    // For larger content, use fixed height
    return {
      height: '90vh',
      minHeight: '600px',
      maxHeight: '90vh',
    }
  }
})

// Get window height safely
const windowHeight = ref(800) // Default fallback height

// Update window height on mount and resize
onMounted(() => {
  if (typeof window !== 'undefined') {
    windowHeight.value = window.innerHeight

    const handleResize = () => {
      windowHeight.value = window.innerHeight
    }

    window.addEventListener('resize', handleResize)

    // Cleanup on unmount
    onUnmounted(() => {
      window.removeEventListener('resize', handleResize)
    })
  }
})

// Simplified - no complex height calculations needed

const toggleSelectAll = () => {
  if (areAllSelected.value) {
    // If all are already selected, deselect all
    selectedRows.value = []
  } else {
    //  Otherwise, select all by making a copy of the usersMappedFields array or *selectable* users by making a copy of the
    // selectableUsers computed property.
    selectedRows.value = [...selectableUsers.value]
  }
}

const syncAll = async () => {
  // utilizes Batch Sync api

  const confirmed = await showModal(
    `<span class="text-md font-semibold">Are you sure you'd like to sync details of all users?</span>`,
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      // all-sync - start the background sync process (fire and forget)
      userStore.syncAllEmployees()

      // Show success modal to confirm sync started
      await showModal(
        '<span class="text-md font-semibold">Syncing All Employees</span>',
        '<span class="text-xs">This process will run in the background. You can continue working.</span>',
        'success',
        false,
        2000
      )

      //
      // Start the systemStore polling mechanism to track progress
      // This will show the BatchSyncProgressModal and monitor progress via fetchBatchSyncProgressStatus()
      await sysStore.startPollingSyncStatus(usersMappedFields.value.length) // Pass total number of users
      close() // Close the sync selection modal
    } catch (error) {
      // This catches network errors or unhandled exceptions from the store
      await showModal(
        `<span class="text-sm font-semibold">An unexpected error occurred during sync.</span>`,
        'Please check the console for more details.',
        'error',
        false,
        4000
      )
    }
  }
}

const syncSelected = async () => {
  if (selectedRows.value.length === 0) {
    await showModal(
      '<span class="text-sm font-semibold">No users selected.</span>',
      'Please select at least one user to sync.',
      'info',
      false,
      2000
    )
    return
  }

  const confirmed = await showModal(
    `<span class="text-md font-semibold">Are you sure you'd like to sync <br>details of ${selectedCount.value} users?</span>`,
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      const selectedEmployeeNumbers = selectedRows.value.map((user) =>
        parseInt(user.employee_num)
      )

      const payload = { employee_nums: selectedEmployeeNumbers }

      const res = await userStore.batchSync(payload)

      if (res.success) {
        await showModal(
          `<span class="text-sm font-semibold">${res.data.message}</span>`,
          `<span class="text-xs">The selected user's details have been synced.</span>`,
          'success',
          false,
          2000
        )

        // Capture the selected count before clearing the rows
        const selectedCountValue = selectedCount.value

        selectedRows.value = []

        // Start polling for progress with captured selected count
        sysStore.startPollingSyncStatus(selectedCountValue)

        // Close the modal after a short delay to ensure the progress modal shows
        setTimeout(() => {
          close()
        }, 100)
      } else {
        await showModal(
          `<span class="text-sm font-semibold">${res.error.message}</span>`,
          '<span class="text-xs font-semibold">Something went wrong while syncing.<br>Try again in a bit.</span>',
          'error',
          false,
          2000
        )
      }
    } catch (error) {
      await showModal(
        `<span class="text-sm font-semibold">An unexpected error occurred during sync.</span>`,
        'Please check the console for more details.',
        'error',
        false,
        4000
      )
    }
  }
}

// Pagination event handlers
const handlePageChange = (page) => {
  currentPage.value = page
  refetchData()
}

const handlePageSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1 // Reset to first page when changing page size
  refetchData()
}

const handleSearchChange = (query) => {
  currentPage.value = 1 // Reset to first page when searching
  refetchData()
}

const refetchData = async () => {
  isLoading.value = true

  const payload = {
    page: currentPage.value,
    limit: pageSize.value,
    search: '', // You can add search functionality later if needed
    // sortField: sortField.value,
    // sortOrder: sortOrder.value
  }

  try {
    const result = await userStore.fetchAllUsersMappedFields(payload)

    // Update pagination metadata
    if (result) {
      totalRecords.value = result.total || 0
      currentPage.value = result.currentPage || 1
      pageSize.value = result.pageSize || 10
    }
  } catch (error) {
    // Error fetching data
  } finally {
    isLoading.value = false
  }
}

// Watch for the modal opening and do the fetching
watch(isModalOpen, async (isOpen) => {
  if (isOpen) {
    // Initialize with default pagination values
    currentPage.value = 1
    pageSize.value = 10

    // Fetch the latest user data from store with pagination
    await refetchData()

    // generate the columns, using the updated usersMappedFields
    if (usersMappedFields.value && usersMappedFields.value.length > 0) {
      dynamicColumns.value = generateColumnsV2(usersMappedFields.value, {
        include: ['employee_num', 'username', 'full_name', 'last_synced'],
        labels: {
          employee_num: 'Employee number',
          username: 'Username',
          full_name: 'Name',
          last_synced: 'Last Synced',
        },
      })
    } else {
      usersMappedFields.value = []
      dynamicColumns.value = []
    }
  }
})

// Additional safety: Watch for changes in usersMappedFields and regenerate columns
watch(
  usersMappedFields,
  (newData) => {
    if (isModalOpen.value && newData && newData.length > 0) {
      dynamicColumns.value = generateColumnsV2(newData, {
        include: ['employee_num', 'username', 'full_name', 'last_synced'],
        labels: {
          employee_num: 'Employee number',
          username: 'Username',
          full_name: 'Name',
          last_synced: 'Last Synced',
        },
      })
    }
  },
  { deep: true }
)

// Remove the empty onMounted since we have a more comprehensive one above
</script>
<template>
  <div
    v-if="isModalOpen"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur p-2 sm:p-4"
  >
    <div
      class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-2 sm:p-3 w-full max-w-7xl flex flex-col"
      :style="{
        height: modalHeight.height,
        minHeight: modalHeight.minHeight,
        maxHeight: modalHeight.maxHeight || '90vh',
      }"
    >
      <div
        id="sync-to-paths-group-header"
        class="flex-shrink-0 flex justify-between items-center"
      >
        <div>
          <div class="flex flex-col">
            <h2
              class="text-sm font-semibold text-gray-900 dark:text-white font-semibold"
            >
              Keep user details updated
            </h2>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              select users from PATHS for sync
            </p>
          </div>
        </div>

        <button
          @click="close"
          type="button"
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

      <div
        id="sync-to-paths-form-content"
        class="flex-1 overflow-hidden pt-2 sm:pt-3 flex flex-col"
      >
        <!-- Search Input Group Skeleton -->
        <div
          v-if="isLoading || userStore.isFetchAllUsersLoading"
          id="sync-to-paths-search-input-group"
          class="flex flex-col sm:flex-row gap-2 mb-2"
        >
          <!-- Search Input Skeleton -->
          <div class="flex-1">
            <div
              class="h-[45px] bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"
            ></div>
          </div>
          <!-- Sync All Button Skeleton -->
          <div
            class="h-[45px] w-full sm:w-24 bg-gray-200 dark:bg-gray-700 rounded-md animate-pulse"
          ></div>
          <!-- Select All Button Skeleton -->
          <div
            class="h-[45px] w-full sm:w-28 bg-gray-200 dark:bg-gray-700 rounded-md animate-pulse"
          ></div>
        </div>

        <!-- Actual Search Input Group -->
        <div
          v-else
          id="sync-to-paths-search-input-group"
          class="flex flex-col sm:flex-row gap-2 mb-2"
        >
          <!-- Search Input with chips + clear selection -->
          <AutoCompleteSearch
            v-model="selectedRows"
            :items="usersMappedFields"
            placeholder="Search employees by name, username, or number..."
          />
          <ButtonWithTooltip
            class="h-[45px] w-full sm:w-auto"
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :syncAllIcon="true"
            :tooltip="'Pressing this button selects all users retrieved from PATHS.'"
            :disabled="isBatchSyncModalVisible"
            @click="syncAll"
          >
            <div class="flex items-center justify-center">
              <span>Sync All</span>
              <svg
                class="ml-2 w-[20px] h-[21px]"
                viewBox="0 0 20 21"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M10.8333 13.8333H10V10.5H9.16667M10 7.16667H10.0083M17.5 10.5C17.5 11.4849 17.306 12.4602 16.9291 13.3701C16.5522 14.2801 15.9997 15.1069 15.3033 15.8033C14.6069 16.4997 13.7801 17.0522 12.8701 17.4291C11.9602 17.806 10.9849 18 10 18C9.01509 18 8.03982 17.806 7.12987 17.4291C6.21993 17.0522 5.39314 16.4997 4.6967 15.8033C4.00026 15.1069 3.44781 14.2801 3.0709 13.3701C2.69399 12.4602 2.5 11.4849 2.5 10.5C2.5 8.51088 3.29018 6.60322 4.6967 5.1967C6.10322 3.79018 8.01088 3 10 3C11.9891 3 13.8968 3.79018 15.3033 5.1967C16.7098 6.60322 17.5 8.51088 17.5 10.5Z"
                  stroke="white"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </ButtonWithTooltip>
          <AnimatedFormButton
            @click="toggleSelectAll"
            :class="[
              'h-[45px] w-full sm:w-auto px-4 py-2 text-sm font-semibold text-white rounded-md transition-colors',
              { 'bg-red-500 hover:bg-red-600': areAllSelected },
              { 'bg-blue-500 hover:bg-blue-600': !areAllSelected },
            ]"
          >
            <div class="flex items-center justify-center">
              <span>{{ areAllSelected ? 'Deselect All' : 'Select all' }}</span>
              <svg
                class="ml-2 w-[20px] h-[21px]"
                viewBox="0 0 20 21"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M10.8333 13.8333H10V10.5H9.16667M10 7.16667H10.0083M17.5 10.5C17.5 11.4849 17.306 12.4602 16.9291 13.3701C16.5522 14.2801 15.9997 15.1069 15.3033 15.8033C14.6069 16.4997 13.7801 17.0522 12.8701 17.4291C11.9602 17.806 10.9849 18 10 18C9.01509 18 8.03982 17.806 7.12987 17.4291C6.21993 17.0522 5.39314 16.4997 4.6967 15.8033C4.00026 15.1069 3.44781 14.2801 3.0709 13.3701C2.69399 12.4602 2.5 11.4849 2.5 10.5C2.5 8.51088 3.29018 6.60322 4.6967 5.1967C6.10322 3.79018 8.01088 3 10 3C11.9891 3 13.8968 3.79018 15.3033 5.1967C16.7098 6.60322 17.5 8.51088 17.5 10.5Z"
                  stroke="white"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </AnimatedFormButton>
        </div>

        <!-- Table Container with proper height management -->
        <div
          class="flex-1 flex flex-col min-h-0"
          :class="{
            'flex-none': sortedUserInfos.length <= 5,
          }"
        >
          <DataTableV2
            :rows="sortedUserInfos"
            :cols="dynamicColumns"
            :checkboxEnabled="true"
            :loading="isLoading || userStore.isFetchAllUsersLoading"
            rowKey="user_id"
            :selectAllRows="selectableUsers"
            :isRowSelectable="(user) => user.is_syncable"
            :leftsidedPagination="true"
            :serverSidePagination="true"
            :totalRecords="totalRecords"
            :currentPage="currentPage"
            :pageSize="pageSize"
            v-model:checkedRows="selectedRows"
            @page-change="handlePageChange"
            @page-size-change="handlePageSizeChange"
            @search-change="handleSearchChange"
          />
        </div>
      </div>

      <!-- Button Group Skeleton -->
      <div
        v-if="isLoading || userStore.isFetchAllUsersLoading"
        id="sync-to-paths-button-group"
        class="flex flex-col sm:flex-row ml-auto mr-0 sm:mr-4 gap-2 pt-2 border-t border-gray-200 dark:border-gray-700 flex-shrink-0"
      >
        <div
          class="w-full h-[45px] bg-gray-200 dark:bg-gray-700 rounded-md animate-pulse"
        ></div>
        <div
          class="w-full h-[45px] bg-gray-200 dark:bg-gray-700 rounded-md animate-pulse"
        ></div>
      </div>

      <!-- Actual Button Group -->
      <div
        v-else
        id="sync-to-paths-button-group"
        class="flex flex-col sm:flex-row ml-auto mr-0 sm:mr-4 gap-2 pt-2 border-t border-gray-200 dark:border-gray-700 flex-shrink-0"
      >
        <AnimatedFormButton
          class="w-full"
          :bgColor="'bg-transparent'"
          :textColor="'text-gray-600'"
          :label="'Cancel'"
          @click="close"
        />
        <AnimatedFormButton
          class="w-full"
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :disabled="isBatchSyncModalVisible"
          @click="syncSelected"
        >
          Sync {{ selectedCount > 0 ? selectedCount : '' }} user(s)
        </AnimatedFormButton>
      </div>
    </div>
  </div>
</template>
