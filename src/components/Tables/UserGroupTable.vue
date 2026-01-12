<!-- src\components\Tables\UserGroupTable.vue -->

<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useUserManagementStore } from '@/stores/userManagementStore.js'
import { useTableColumns } from '@/composables/useTableCols'
import UserGroupFormModal from '@/components/FormModals/UserGroup/UserGroup.vue'
import UserGroupEditModal from '@/components/FormModals/UserGroup/UserGroupEditModal.vue'
import UserGroupAddModal from '@/components/FormModals/UserGroup/UserGroupAddModal.vue'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import UserGroupImportModal from '@/components/FormModals/UserGroup/UserGroupImportModal.vue'
import { useModal } from '@/composables/useModal.js'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import { initFlowbite } from 'flowbite'

const { showModal } = useModal()
const userStore = useUserManagementStore()
const { generateColumns } = useTableColumns()
const { fetchUserGroups, userGroups } = storeToRefs(userStore)

const dynamicColumns = ref([])
const searchQuery = ref('')

const isGroupEditMode = ref(false)
const showGroupFormModal = ref(false)
const showAddModal = ref(false)
const showImportModal = ref(false)
const addForm = ref({})

const sortField = ref(null)
const sortOrder = ref('asc')

const sortedGroups = computed(() => {
  const groups = !sortField.value
    ? userGroups.value
    : [...userGroups.value].sort((a, b) => {
        const fieldA = String(a[sortField.value] ?? '').toLowerCase()
        const fieldB = String(b[sortField.value] ?? '').toLowerCase()
        return sortOrder.value === 'asc'
          ? fieldA.localeCompare(fieldB)
          : fieldB.localeCompare(fieldA)
      })

  return groups.map((g) => ({
    ...g,
    is_default_group: g.is_default == 1,
  }))
})

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
}

const openUploadGroupModal = () => {
  addForm.value = { user_group_id: groupForm.value.user_group_id }
  showImportModal.value = true
}

const openEditGroupModal = (row) => {
  isGroupEditMode.value = true
  showGroupFormModal.value = true
  groupForm.value = {
    user_group_id: row.user_group_id,
    group_name: row.group_name,
    user_role_id: Number(row.user_role_id),
    is_active: Number(row.is_active) == 1,
    is_default: Number(row.is_default) == 1,
  }
}

// ===== Group Form State =====
const groupForm = ref({
  user_group_id: 0,
  group_name: '',
  user_role_id: null,
  is_active: false,
  is_default: false,
})

const closeGroupModal = () => (showGroupFormModal.value = false)

const getExistingDefaultGroup = (excludeId = null) => {
  return userGroups.value.find(
    (group) => group.is_default == 1 && group.user_group_id != excludeId
  )
}

const openCreateGroupModal = () => {
  groupForm.value = {
    user_group_id: 0,
    group_name: '',
    user_role_id: null,
    is_active: false,
    is_default: false,
  }
  isGroupEditMode.value = false
  showGroupFormModal.value = true
}

const handleSubmit = async (form) => {
  if (!form.group_name.trim() || !Number(form.user_role_id)) {
    await showModal(
      '<b>Validation Error</b>',
      'All fields are required.',
      'error'
    )
    return
  }

  // Check if trying to set as default when another group is already default
  if (form.is_default) {
    const existingDefaultGroup = getExistingDefaultGroup(
      isGroupEditMode.value ? form.user_group_id : null
    )

    if (existingDefaultGroup) {
      const action = isGroupEditMode.value
        ? 'set this group as default'
        : 'create a new default group'
      await showModal(
        '<b>Default Group Already Exists</b>',
        `Cannot ${action}. The group <b>"${existingDefaultGroup.group_name}"</b> is already set as the default group. Please unset the existing default group first.`,
        'error'
      )
      return
    }
  }

  let confirmTitle, confirmMsg
  if (isGroupEditMode.value) {
    confirmTitle = '<b>Confirm Update</b>'
    confirmMsg = `Are you sure you want to update the group <b>${form.group_name.trim()}</b>?`
  } else {
    confirmTitle = '<b>Confirm Creation</b>'
    confirmMsg = `Are you sure you want to create the group <b>${form.group_name.trim()}</b>?`
  }

  const confirmed = await showModal(confirmTitle, confirmMsg, 'warning', true)
  if (!confirmed) return

  const payload = {
    group_name: form.group_name.trim(),
    user_role_id: Number(form.user_role_id),
    is_active: form.is_active ? 1 : 0,
    is_default: form.is_default ? 1 : 0,
  }

  try {
    let res
    if (isGroupEditMode.value) {
      res = await userStore.updateGroup(form.user_group_id, payload)
      if (res.success) {
        await showModal(
          '<b>Group Updated</b>',
          'Group updated successfully!',
          'success'
        )
      } else {
        const msg =
          res?.error?.message?.error ||
          res?.error?.response?.data?.messages?.error ||
          res?.error?.response?.data?.messages?.message ||
          res?.error?.message ||
          'Failed to update group.'
        await showModal('<b>Update Failed</b>', msg, 'error')
      }
    } else {
      res = await userStore.createGroup(payload)
      if (res.success) {
        await showModal(
          '<b>Group Created</b>',
          'Group created successfully!',
          'success'
        )
      } else {
        const msg =
          res?.error?.message?.error ||
          res?.error?.response?.data?.messages?.error ||
          res?.error?.response?.data?.messages?.message ||
          res?.error?.message ||
          'Failed to create group.'
        await showModal('<b>Create Failed</b>', msg, 'error')
      }
    }

    if (res.success) {
      closeGroupModal()
      await userStore.fetchUserGroups()
    }
  } catch (err) {
    const errorMessage =
      err?.response?.data?.messages?.error ||
      err?.response?.data?.messages?.message ||
      err?.message ||
      'Something went wrong. Please try again.'

    let title = '<b>Unexpected Error</b>'
    if (errorMessage == 'A default user group already exists') {
      title = '<b>Default Group Exists</b>'
    }

    await showModal(title, errorMessage, 'error')
  }
}

const deleteGroupWithConfirm = async (row) => {
  const group = row

  const membersRes = await userStore.fetchGroupById(group.user_group_id)

  if (userStore.groupMembers?.length > 0) {
    await showModal(
      `<b>Unable to delete this group</b>`,
      `This group contains active members and cannot be deleted`,
      'error'
    )
    return
  }

  const confirmed = await showModal(
    `<b>Are you sure you want to delete the ${group.group_name} ? This action cannot be undone</b>`,
    '',
    'warning',
    true
  )
  if (!confirmed) return

  const res = await userStore.deleteGroup(group.user_group_id)
  if (res?.success) {
    await showModal(
      `<b>Group Successfully Deleted!</b>`,
      'Group successfully deleted from your list',
      'success'
    )
    await userStore.fetchUserGroups()
  } else {
    await showModal(res?.error?.message || 'Delete failed.', '', 'error')
  }
}

const addMembersToGroup = async (payload) => {
  try {
    const res = await userStore.createMember(payload)
    if (res.success) {
      await showModal(
        '<b>Members Added</b>',
        'Members added successfully!',
        'success'
      )
      showAddModal.value = false
      await userStore.fetchUserGroups()
    } else {
      await showModal('<b>Add Failed</b>', 'Failed to add members.', 'error')
    }
  } catch (err) {
    await showModal('<b>Error</b>', 'Error adding members.', 'error')
  }
}

onMounted(async () => {
  initFlowbite()
  await userStore.fetchUserGroups()
  userGroups.value = userGroups.value.filter((r) => r.is_deleted !== 1)
  dynamicColumns.value = generateColumns(
    userGroups.value,
    [
      'user_role_id',
      'user_group_id',
      'created_at',
      'updated_at',
      'is_deleted',
      'role_name',
      'sys_group_members',
      'is_default',
    ],
    {
      group_name: 'Group Name',
      is_active: 'Status',
    },
    {
      group_name: (value, row) => {
        return `
          <div class="flex items-center gap-2">
            <span>${value}</span>
            ${row.is_default_group ? '<span class="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-700">Default Group</span>' : ''}
          </div>
        `
      },
    }
  )
})
</script>

<template>
  <div
    class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4"
  >
    <SearchInput
      v-model="searchQuery"
      placeholder="Search"
      :debounce="300"
      class="w-full sm:w-80 user-groups-search"
    />

    <div
      class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
    >
      <SortDropdown
        :columns="dynamicColumns"
        @sort="handleSort"
        class="user-groups-sort-dropdown"
      />

      <AnimatedFormButton
        :bgColor="'bg-blue-500'"
        :textColor="'text-white'"
        :hoverBgColor="'hover:bg-blue-700'"
        :hoverTextColor="'hover:text-white'"
        :label="'Add new user group'"
        class="user-groups-add-button"
        @click="openCreateGroupModal"
      />
    </div>
  </div>

  <UserGroupFormModal
    v-if="showGroupFormModal && !isGroupEditMode"
    :form="groupForm"
    :isEdit="false"
    @submit="handleSubmit"
    @close="closeGroupModal"
  />

  <UserGroupEditModal
    v-if="showGroupFormModal && isGroupEditMode"
    :form="groupForm"
    :isEdit="true"
    @submit="handleSubmit"
    @close="closeGroupModal"
  />

  <UserGroupImportModal
    v-if="showImportModal"
    @close="showImportModal = false"
    @uploadMembers="openUploadGroupModal"
  />

  <UserGroupAddModal
    v-if="showAddModal"
    :form="addForm"
    :userInfo="[]"
    :isEdit="false"
    @close="showAddModal = false"
    @submit="addMembersToGroup"
  />

  <DataTable
    :rows="sortedGroups"
    :cols="dynamicColumns"
    :search="searchQuery"
    :loading="userStore.isGroupLoading"
    :hasActions="true"
    :actions="['edit', 'delete']"
    class="user-groups-table user-groups-actions"
    @edit-row="openEditGroupModal"
    @delete-row="deleteGroupWithConfirm"
  />
</template>

<style scoped>
.purple-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.125rem 0.625rem; /* 2px top/bottom, 10px left/right */
  font-size: 0.75rem; /* text-xs */
  font-weight: 600; /* font-medium */
  border-radius: 9999px; /* fully rounded */
  background-color: #ede9fe; /* light purple background */
  color: #6b21a8; /* deep purple text */
}
</style>
