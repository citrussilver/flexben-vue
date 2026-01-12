<script setup>
import { ref, onMounted, onUnmounted, computed, inject, watch } from 'vue'
import { storeToRefs } from 'pinia'
import DataTableV2 from '@/components/DataTableV2.vue'
import SearchInput from '@/components/SearchInput.vue'
import AddNewUserModal from '@/components/FormModals/UserInfo/AddNewUserModal.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import UserInfoViewModal from '@/components/FormModals/UserInfo/UserInfoViewModal.vue'
import UserImportModal from '@/components/FormModals/UserInfo/UserImportModal.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()
const { usersMappedFields } = storeToRefs(userStore)

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { isBatchSyncModalVisible, syncCompleted } = storeToRefs(sysStore)

import { useTableColumnsV2 } from '@/composables/useTableColsV2.js'
const { generateColumnsV2 } = useTableColumnsV2()
const dynamicColumns = ref([])

const searchQuery = ref('')

const sortField = ref(null)
const sortOrder = ref('asc')

// Server-side pagination state
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)
const isLoading = ref(false)

const sortedUserInfos = computed(() => {
  // For server-side pagination, return the data as-is since sorting is handled by the server
  if (!usersMappedFields.value || !Array.isArray(usersMappedFields.value)) {
    return []
  }

  // If server-side pagination is enabled, return data without client-side sorting
  return usersMappedFields.value
})

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
  // For server-side pagination, we would need to refetch data with sort parameters
  // This would require updating the API call to include sort parameters
  refetchData()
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
  searchQuery.value = query
  currentPage.value = 1 // Reset to first page when searching
  refetchData()
}

const showImportModal = ref(false)

const form = ref({
  id: 0,
})

// for UserInfoViewModal
const isModalOpenUserInfoViewModal = ref(false)
const selectedUserId = ref(null)
const isEditMode = ref(false)

const handleImportUsers = () => {
  showImportModal.value = true
}

const openSyncToPaths = inject('openSyncToPaths')

const handleSyncToPaths = () => {
  openSyncToPaths()
}

const reloadUserInfosList = () => {
  userStore.fetchAllUsersMappedFields()
}

const openUserInfoModal = (row) => {
  selectedUserId.value = row.user_id
  isEditMode.value = false
  isModalOpenUserInfoViewModal.value = true
}

const handleEditRow = (row) => {
  selectedUserId.value = row.user_id
  isEditMode.value = true
  isModalOpenUserInfoViewModal.value = true
}

const isModalOpenAddNewUserModal = ref(false)

const openAddNewUserModal = () => {
  isModalOpenAddNewUserModal.value = true
}

const handleDeleteRow = async (row) => {
  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to delete this User?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const res = await userStore.deleteUser(row.user_id)

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">User Sucessfully Removed</span>',
        '<span class="text-xs font-semibold">User list is now updated</span>',
        'success',
        false,
        2000
      )
      reloadUserInfosList()
    } else {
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

const handleUpdateSuccess = async () => {
  // repopulate the `usersMappedFields` ref that the DataTableV2 is bound to.
  refetchData()
  isModalOpenUserInfoViewModal.value = false // Close the modal
}

onMounted(async () => {
  // Initialize with default pagination values
  currentPage.value = 1
  pageSize.value = 10

  // Fetch initial data
  await refetchData()

  // Generate columns after data is loaded
  if (usersMappedFields.value.length > 0) {
    dynamicColumns.value = generateColumnsV2(usersMappedFields.value, {
      include: ['employee_num', 'username', 'full_name', 'is_active'],
      labels: {
        employee_num: 'Employee number',
        username: 'Username',
        full_name: 'Name',
        is_active: 'Active',
      },
    })
  } else {
    usersMappedFields.value = []
  }
})

const refetchData = async () => {
  isLoading.value = true

  const payload = {
    page: currentPage.value,
    limit: pageSize.value,
    search: searchQuery.value,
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

const handleUserAdded = async (newUserId) => {
  refetchData()

  // Now, set the state to open the 'View User Info' modal
  selectedUserId.value = newUserId
  isModalOpenUserInfoViewModal.value = true
}

// Watch for sync completion and refresh data
watch(syncCompleted, (isCompleted) => {
  if (isCompleted) {
    refetchData()
    // Reset the sync completed flag
    sysStore.resetSyncCompleted()
  }
})

// Alternative: Listen for custom sync completion event
const handleSyncCompleted = () => {
  refetchData()
}

onMounted(() => {
  // Add event listener for sync completion
  if (typeof window !== 'undefined') {
    window.addEventListener('syncCompleted', handleSyncCompleted)
  }
})

onUnmounted(() => {
  // Clean up event listener
  if (typeof window !== 'undefined') {
    window.removeEventListener('syncCompleted', handleSyncCompleted)
  }
})
</script>

<template>
  <div class="mt-2">
    <div
      class="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3 mb-4"
    >
      <SearchInput
        v-model="searchQuery"
        placeholder="Search"
        :debounce="300"
        class="w-full lg:w-80 user-info-search"
        @update:modelValue="handleSearchChange"
      />
      <div
        class="w-full lg:w-auto flex flex-wrap items-center justify-center lg:justify-start gap-2 lg:ml-2"
      >
        <SortDropdown
          :columns="dynamicColumns"
          @sort="handleSort"
          class="user-info-sort-dropdown"
        />

        <AnimatedFormButton
          :bgColor="'bg-gray-200'"
          :textColor="'text-black'"
          :hoverBgColor="'hover:bg-flexben-skyblue'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add user'"
          class="user-info-add-button"
          @click="openAddNewUserModal"
        />
        <AnimatedFormButton
          :bgColor="'bg-gray-200'"
          :textColor="'text-black'"
          :hoverBgColor="'hover:bg-flexben-skyblue'"
          :hoverTextColor="'hover:text-white'"
          :label="'Import users'"
          :disabled="isBatchSyncModalVisible"
          class="user-info-import-button"
          @click="handleImportUsers"
        />
        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Sync with PATHS'"
          class="user-info-sync-button"
          @click="handleSyncToPaths"
        />
      </div>
    </div>

    <!-- Debug info -->
    <!-- <div class="mb-4 p-2 bg-gray-100 text-xs">
      <div>sortedUserInfos length: {{ sortedUserInfos.length }}</div>
      <div>usersMappedFields length: {{ usersMappedFields.length }}</div>
      <div>totalRecords: {{ totalRecords }}</div>
      <div>currentPage: {{ currentPage }}</div>
      <div>pageSize: {{ pageSize }}</div>
      <div>isLoading: {{ isLoading }}</div>
      <div>Calculated total pages: {{ Math.ceil(totalRecords / pageSize) }}</div>
      <div>API Response total: {{ userStore.usersMappedFields?.length || 'N/A' }}</div>
    </div> -->

    <DataTableV2
      :rows="sortedUserInfos"
      :cols="dynamicColumns"
      :loading="isLoading || userStore.isFetchAllUsersLoading"
      :search="searchQuery"
      :hasActions="true"
      :actions="['view', 'edit', 'delete']"
      :serverSidePagination="true"
      :totalRecords="totalRecords"
      :currentPage="currentPage"
      :pageSize="pageSize"
      class="user-info-table user-info-actions user-info-pagination"
      @view-row="openUserInfoModal"
      @edit-row="handleEditRow"
      @delete-row="handleDeleteRow"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @search-change="handleSearchChange"
    />

    <Teleport to="body">
      <AddNewUserModal
        v-if="isModalOpenAddNewUserModal"
        @close="isModalOpenAddNewUserModal = false"
        @create-success="handleUserAdded"
      />
      <UserImportModal
        v-if="showImportModal"
        @close="showImportModal = false"
        @imported="refetchData"
      />
      <UserInfoViewModal
        v-if="isModalOpenUserInfoViewModal"
        :userId="selectedUserId"
        :isEditMode="isEditMode"
        @close="isModalOpenUserInfoViewModal = false"
        @sync-success="refetchData"
        @update-successful="handleUpdateSuccess"
      />
    </Teleport>
  </div>
</template>
