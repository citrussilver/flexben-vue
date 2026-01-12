<!-- src/components/tables/UserRoleTable.vue -->

<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useTableColumns } from '@/composables/useTableCols'
import { useUserManagementStore } from '@/stores/userManagementStore.js'
import UserRoleModal from '@/components/FormModals/UserRole/UserRole.vue'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import { useModal } from '@/composables/useModal.js'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

const { showModal } = useModal()
const userStore = useUserManagementStore()
const { generateColumns } = useTableColumns()
const searchQuery = ref('')

const { userRoles } = storeToRefs(userStore)
const { fetchUserRoles, fetchRoleById, fetchSysModules } = userStore

const dynamicColumns = ref([])

const sortField = ref(null)
const sortOrder = ref('asc')

const sortedRoles = computed(() => {
  if (!sortField.value) return userRoles.value

  return [...userRoles.value].sort((a, b) => {
    const fieldA = String(a[sortField.value] ?? '').toLowerCase()
    const fieldB = String(b[sortField.value] ?? '').toLowerCase()

    if (sortOrder.value === 'asc') {
      return fieldA.localeCompare(fieldB)
    } else {
      return fieldB.localeCompare(fieldA)
    }
  })
})

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
}

const roleForm = ref({
  role_id: 0,
  name: '',
  description: '',
  is_active: 0,
  sys_rights: [],
})
const isRoleEditMode = ref(false)
const showRoleFormModal = ref(false)

const closeRoleModal = () => {
  showRoleFormModal.value = false
}

const openEditRoleModal = async (row) => {
  const roleRow = row
  isRoleEditMode.value = true
  showRoleFormModal.value = true

  const roleDetails = await fetchRoleById(roleRow.role_id)
  const role = roleDetails?.data ?? roleDetails
  if (!role) return

  roleForm.value = {
    role_id: role.role_id ?? role.id,
    name: role.name,
    original_name: role.name,
    description: role.description || '',
    is_active: Number(role.is_active),
    sys_rights: (role.sys_rights || []).map((r) => ({
      module_sub_category_id: Number(r.module_sub_category_id),
      permission_id: Number(r.permission_id),
    })),
  }
}

const handleSubmit = async () => {
  if (!roleForm.value.name.trim() || !roleForm.value.description.trim()) {
    await showModal('All fields are required.', '', 'error')
    return
  }

  const duplicate = userRoles.value.find(
    (role) =>
      role.name.toLowerCase() === roleForm.value.name.trim().toLowerCase() &&
      (!isRoleEditMode.value || role.role_id !== roleForm.value.role_id)
  )

  if (duplicate) {
    await showModal(
      `Role name "${roleForm.value.name}" already exists.`,
      '',
      'error'
    )
    return
  }

  const payload = {
    name: roleForm.value.name,
    description: roleForm.value.description,
    is_active: String(roleForm.value.is_active ?? 0),
    sys_rights: roleForm.value.sys_rights.map((r) => ({
      module_sub_category_id: Number(r.module_sub_category_id),
      permission_id: Number(r.permission_id),
    })),
  }

  try {
    let res
    if (isRoleEditMode.value) {
      res = await userStore.updateRole(roleForm.value.role_id, payload)
      if (res?.success) {
        await showModal(
          'Role updated successfully!',
          ' All Changes to the role and its permissions are now in effect',
          'success'
        )
      } else {
        await showModal(res?.error?.message || 'Update failed.', '', 'error')
      }
    } else {
      res = await userStore.createRole(payload)
      if (res?.success) {
        await showModal('Role created successfully!', '', 'success')
      } else {
        await showModal(
          res?.error?.message || 'Failed to create role.',
          '',
          'error'
        )
      }
    }

    closeRoleModal()
    await fetchUserRoles()
  } catch (err) {
    // Submit Error
    await showModal('Something went wrong while saving the role.', '', 'error')
  }
}

const deleteRoleWithConfirm = async (row) => {
  const role = row
  const confirmed = await showModal(
    `<b>Deleting this role will also remove all its configurations. Are you sure you want to continue?</b>`,
    '',
    'warning',
    true
  )
  if (!confirmed) return

  const res = await userStore.deleteRole(role.role_id)
  if (res?.success) {
    await showModal(
      `<b>Deleted Successfully!</b>`,
      'The user role has been permanently deleted',
      'success'
    )
    await fetchUserRoles()
  } else {
    await showModal(res?.error?.message || 'Delete failed.', '', 'error')
  }
}

const openCreateRoleModal = async () => {
  roleForm.value = {
    role_id: 0,
    name: '',
    description: '',
    is_active: 0,
    sys_rights: [],
  }
  isRoleEditMode.value = false
  await fetchSysModules()
  showRoleFormModal.value = true
}

onMounted(async () => {
  await fetchUserRoles()
  await fetchSysModules()
  userRoles.value = userRoles.value.filter((r) => r.is_deleted !== 1)

  dynamicColumns.value = generateColumns(
    userRoles.value,
    ['role_id', 'role_level', 'is_deleted', 'sys_rights'],
    {
      is_active: 'Status',
    }
  )
})
</script>

<template>
  <div>
    <div
      class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4"
    >
      <SearchInput
        v-model="searchQuery"
        placeholder="Search"
        :debounce="300"
        class="w-full sm:w-80 user-roles-search"
      />

      <!-- Sorter Dropdown -->

      <div
        class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown
          :columns="dynamicColumns"
          @sort="handleSort"
          class="user-roles-sort-dropdown"
        />

        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add new user role'"
          class="user-roles-add-button"
          @click="openCreateRoleModal"
        />
      </div>
    </div>

    <UserRoleModal
      v-if="showRoleFormModal"
      :form="roleForm"
      :isEdit="isRoleEditMode"
      @submit="handleSubmit"
      @close="closeRoleModal"
    />

    <DataTable
      :rows="sortedRoles"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="userStore.isRoleLoading"
      :hasActions="true"
      :actions="['edit', 'delete']"
      class="user-roles-table user-roles-actions"
      @edit-row="openEditRoleModal"
      @delete-row="deleteRoleWithConfirm"
    />
  </div>
</template>
