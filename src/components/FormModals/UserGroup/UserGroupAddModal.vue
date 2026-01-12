<!-- src\components\FormModals\GroupAddModal.vue -->

<script setup>
import { ref, toRefs, onMounted, computed, watch, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import DataTable from '@/components/DataTable.vue'
import DataTableV2 from '@/components/DataTableV2.vue'
import { useTableColumnsV2 } from '@/composables/useTableColsV2.js'
import UserGroupImportModal from '@/components/FormModals/UserGroup/UserGroupImportModal.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useUserManagementStore } from '@/stores/userManagementStore.js'
const userManagementStore = useUserManagementStore()
const { userInfos } = storeToRefs(userManagementStore)

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()
const { usersMappedFields } = storeToRefs(userStore)

const { generateColumnsV2 } = useTableColumnsV2()

const addMemberColumns = ref([])
const dynamicColumns = ref([])
const selectedRows = ref([])
const selectedCount = ref(0)
const searchQuery = ref('')
const showSuggestions = ref(false)
const searchInputRef = ref(null)

const props = defineProps({
  form: Object,
  isEdit: Boolean,
  existingMembers: {
    type: Array,
    default: () => [],
  },
})
const emit = defineEmits(['close', 'importUsers', 'added'])
const { form, existingMembers } = toRefs(props)
const showImportModal = ref(false)

// Server-side pagination state
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)
const isLoading = ref(false)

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
  } finally {
    isLoading.value = false
  }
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
      include: ['employee_num', 'username', 'full_name', 'position_title'],
      labels: {
        employee_num: 'Employee number',
        username: 'Username',
        full_name: 'Name',
        position_title: 'Position',
      },
    })
  } else {
    usersMappedFields.value = []
  }

  // Focus on search input when modal opens
  await nextTick()
  if (searchInputRef.value) {
    searchInputRef.value.focus()
  }
})

const sortedUserInfos = computed(() => {
  // For server-side pagination, return the data as-is since sorting is handled by the server
  if (!usersMappedFields.value || !Array.isArray(usersMappedFields.value)) {
    return []
  }

  // If server-side pagination is enabled, return data without client-side sorting
  return usersMappedFields.value
})

const filteredUserInfos = computed(() => {
  const existingIds = new Set(existingMembers.value.map((m) => m.user_id))

  const filtered = usersMappedFields.value.filter(
    (u) => !existingIds.has(u.user_id)
  )

  return filtered
})

const suggestions = computed(() => {
  if (!searchQuery.value.trim()) return []
  const existingIds = new Set(existingMembers.value.map((m) => m.user_id))

  return filteredUserInfos.value
    .filter(
      (u) =>
        !existingIds.has(u.user_id) &&
        u.full_name.toLowerCase().includes(searchQuery.value.toLowerCase()) &&
        !selectedRows.value.find((s) => s.user_id === u.user_id)
    )
    .slice(0, 5)
})

const selectSuggestion = (user) => {
  const row = { ...user, id: user.user_id }
  if (
    !selectedRows.value.find(
      (s) => s.id === row.id || s.user_id === user.user_id
    )
  ) {
    selectedRows.value.push(row)
  }
  searchQuery.value = ''
  showSuggestions.value = false
}

const removeSelected = (userId) => {
  selectedRows.value = selectedRows.value.filter(
    (u) => u.user_id !== userId && u.id !== userId
  )
  selectedCount.value = selectedRows.value.length
}

const handleSubmit = async () => {
  if (selectedRows.value.length === 0) {
    await showModal('Please select at least one user.', '', 'error')
    return
  }

  const existingIds = new Set(existingMembers.value.map((m) => m.user_id))
  const alreadyMembers = selectedRows.value.filter((u) =>
    existingIds.has(u.user_id)
  )

  if (alreadyMembers.length > 0) {
    const names = alreadyMembers.map((u) => u.full_name).join(', ')
    await showModal(
      `❌ The following user(s) are already in this group:<br><b>${names}</b>`,
      '',
      'error'
    )
    return
  }

  const confirmed = await showModal(
    `<b>Are you sure you want to add ${selectedRows.value.length} user${
      selectedRows.value.length > 1 ? 's' : ''
    } to this group?</b>`,
    '',
    'warning',
    true
  )
  if (!confirmed) return

  const payload = {
    user_group_id: form.value?.user_group_id,
    user_group_members: selectedRows.value.map((u) => ({
      user_id: u.user_id ?? u,
    })),
    user_role_id: form.value?.user_role_id,
  }

  try {
    const response = await userManagementStore.createMember(payload)

    if (response.success) {
      await showModal('Users added to the group successfully!', '', 'success')
      emit('added')
    }
  } catch (error) {
    await showModal('An error occurred. Please try again later.', '', 'error')
  }
}

const refreshGroup = async () => {
  if (props.group?.user_group_id) {
    await userManagementStore.fetchGroupById(props.group.user_group_id)
  }
}

const handleClose = () => emit('close')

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

// Debounced search to avoid too many API calls
let searchTimeout = null
const debouncedSearch = (query) => {
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }
  searchTimeout = setTimeout(() => {
    handleSearchChange(query)
  }, 300) // 300ms delay
}

// Handle input event for search
const handleSearchInput = () => {
  showSuggestions.value = true
  debouncedSearch(searchQuery.value)
}

// Watch for changes in selectedRows to update the count
watch(
  selectedRows,
  (newSelectedRows) => {
    selectedCount.value = newSelectedRows.length
  },
  { deep: true }
)

// Helper function to check if a row is selected (for debugging)
const isRowSelected = (row) => {
  return selectedRows.value.some(
    (r) => r.id === row.id || r.user_id === row.user_id
  )
}
</script>

<template>
  <div
    class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4"
  >
    <div
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden"
    >
      <!-- Header -->
      <div
        class="p-5 border-b border-gray-200 flex justify-between items-center"
      >
        <div>
          <h2 class="text-lg font-semibold">Add group members</h2>
          <p class="text-sm text-gray-500">
            Choose employees to include in the group
          </p>
        </div>
        <div class="flex items-center gap-4">
          <p class="text-xs text-gray-400">Last synced on August 8, 2025</p>
          <button
            @click="handleClose"
            class="text-gray-400 hover:text-gray-600 text-xl font-bold"
          >
            ×
          </button>
        </div>
      </div>

      <!-- Form -->
      <div class="p-5 space-y-4 flex-1 overflow-y-auto min-h-0">
        <!-- Search input + Import users in same row -->
        <div class="flex items-start gap-2">
          <!-- Input with chips + clear selection inside -->
          <div class="relative flex-1">
            <div
              class="flex items-center flex-wrap gap-2 border border-gray-300 rounded-md px-2 py-1.5 focus-within:ring-1 focus-within:ring-blue-500"
            >
              <!-- Selected members as chips -->
              <span
                v-for="user in selectedRows"
                :key="user.user_id"
                class="flex items-center bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md text-xs"
              >
                {{ user.full_name }}
                <button
                  @click="removeSelected(user.user_id)"
                  class="ml-1 text-blue-600 hover:text-red-600"
                >
                  ×
                </button>
              </span>

              <!-- The input -->
              <input
                ref="searchInputRef"
                v-model="searchQuery"
                @input="handleSearchInput"
                type="text"
                placeholder="Search employees..."
                class="dark:bg-gray-700 flex-1 min-w-[120px] border-0 focus:ring-0 outline-none text-sm"
              />

              <!-- Clear selection (inside field, right side) -->
              <button
                v-if="selectedRows.length"
                type="button"
                @click="((selectedRows = []), (selectedCount = 0))"
                class="ml-auto px-3 py-1 text-xs bg-red-500 text-white rounded-md hover:bg-red-600"
              >
                Clear selection
              </button>
            </div>

            <!-- autocomplete suggestions -->
            <ul
              v-if="showSuggestions && suggestions.length"
              class="absolute mt-1 w-full bg-white border border-gray-200 rounded-lg shadow z-10 max-h-40 overflow-y-auto"
            >
              <li
                v-for="s in suggestions"
                :key="s.user_id"
                @click="selectSuggestion(s)"
                class="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer"
              >
                {{ s.full_name }}
              </li>
            </ul>
          </div>

          <!-- Import users button (aligned to right of input) -->
          <button
            type="button"
            @click="showImportModal = true"
            class="px-3 py-2 bg-gray-100 dark:bg-gray-700 border border-gray-300 text-sm rounded-md hover:bg-gray-200 whitespace-nowrap"
          >
            Import users
          </button>
        </div>

        <!-- Debug info -->
        <!-- <div class="mb-4 p-2 bg-gray-100 text-xs">
          <div>sortedUserInfos length: {{ sortedUserInfos.length }}</div>
          <div>selectedRows length: {{ selectedRows.length }}</div>
          <div>selectedCount: {{ selectedCount }}</div>
          <div>selectedRows: {{ selectedRows.map(r => r.full_name || r.username).join(', ') }}</div>
          <div>selectedRows IDs: {{ selectedRows.map(r => r.id || r.user_id).join(', ') }}</div>
        </div> -->

        <!-- Members Table -->
        <div class="border border-gray-200 rounded mt-3 flex-1 min-h-0">
          <div class="h-full overflow-y-auto">
            <!-- <DataTable
              :rows="filteredUserInfos.map((u) => ({ ...u, id: u.user_id }))"
              :cols="addMemberColumns"
              :loading="userManagementStore.isInfoLoading"
              :checkbox-enabled="true"
              v-model:checkedRows="selectedRows"
            /> -->
            <DataTableV2
              :rows="sortedUserInfos.map((u) => ({ ...u, id: u.user_id }))"
              :cols="dynamicColumns"
              :loading="isLoading || userManagementStore.isFetchAllUsersLoading"
              :checkbox-enabled="true"
              :rowKey="'id'"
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
      </div>

      <!-- Footer -->
      <div
        class="p-4 flex justify-end gap-2 border-t border-gray-200 flex-shrink-0"
      >
        <button
          type="button"
          @click="handleClose"
          class="px-4 py-2 rounded border text-sm"
        >
          Cancel
        </button>

        <button
          @click="handleSubmit"
          :class="[
            'px-4 py-2 rounded font-medium text-sm transition',
            selectedRows.length === 0
              ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700',
          ]"
          :disabled="selectedRows.length === 0"
        >
          Add {{ selectedRows.length }} User<span
            v-if="selectedRows.length !== 1"
            >s</span
          >
        </button>
      </div>
    </div>
  </div>

  <UserGroupImportModal
    v-if="showImportModal"
    @close="showImportModal = false"
    :groupId="Number(form.user_group_id)"
    @imported="refreshGroup"
  />
</template>
