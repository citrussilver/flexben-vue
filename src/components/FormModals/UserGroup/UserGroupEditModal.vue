<!-- src\components\FormModals\GroupEditModal.vue -->

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useUserManagementStore } from '@/stores/userManagementStore.js'
import DataTable from '@/components/DataTable.vue'
import { useTableColumns } from '@/composables/useTableCols'
import UserGroupAddModal from '@/components/FormModals/UserGroup/UserGroupAddModal.vue'
import SearchInput from '@/components/SearchInput.vue'
import { useModal } from '@/composables/useModal.js'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
const { showModal } = useModal()

const { generateColumns } = useTableColumns()
const userStore = useUserManagementStore()
const { userRoles, isRoleLoading, groupMembers, isGroupLoading } =
  storeToRefs(userStore)

const searchInputRef = ref(null)

onMounted(async () => {
  userStore.fetchUserRoles()

  // Focus on search input when modal opens
  await nextTick()
  if (searchInputRef.value?.focus) {
    searchInputRef.value.focus()
  }
})

const props = defineProps({ form: Object, isEdit: Boolean })
const emit = defineEmits(['submit', 'close', 'addMembers'])

const memberColumns = ref([])
const showAddModal = ref(false)
const searchQuery = ref('')

watch(
  groupMembers,
  (members) => {
    memberColumns.value = generateColumns(
      members || [],
      ['user_id', 'user_role_id'],
      {
        username: 'Username',
        full_name: 'Name',
        position_title: 'Position',
      }
    )
  },
  { immediate: true }
)

watch(
  () => props.form.user_group_id,
  (newId) => {
    if (newId) userStore.fetchGroupById(newId)
  },
  { immediate: true }
)

const handleSubmit = () => emit('submit', props.form)
const handleClose = () => emit('close')

const handleMembersAdded = async () => {
  showAddModal.value = false
  if (props.form.user_group_id) {
    await userStore.fetchGroupById(props.form.user_group_id)
  }
}

const handleDeleteMember = async (row) => {
  if (!props.form.user_group_id) return

  const confirmed = await showModal(
    '<b>Remove Member</b>',
    `<b>Are you certain you want to remove this employee from the group? This action cannot be undone.</b>`,
    'warning',
    true
  )

  if (!confirmed) return

  try {
    await userStore.removeGroupMember(
      props.form.user_group_id,
      row.user_id,
      props.form.user_role_id
    )

    await showModal(
      'Member Removed',
      `${row.full_name} has been successfully removed from this group.`,
      'success',
      false
    )

    await userStore.fetchGroupById(props.form.user_group_id)
  } catch (error) {
    await showModal(
      '<b>Error</b>',
      'Failed to remove this member. Please try again.',
      'error'
    )
  }
}

const isFormValid = computed(() => Number(props.form.user_role_id) > 0)
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-white/30 backdrop-blur-sm p-4"
  >
    <div
      class="dark:bg-gray-800 flex flex-col bg-white rounded-lg shadow-lg max-w-5xl w-full max-h-[90vh] overflow-hidden"
    >
      <div
        class="p-5 border-b border-gray-200 flex justify-between items-center flex-shrink-0"
      >
        <div>
          <h2 class="text-lg font-semibold">User group information</h2>
          <p class="text-sm text-gray-500">
            Complete the group information by adding your group members
          </p>
        </div>
        <button
          @click="handleClose"
          class="text-gray-400 hover:text-gray-600 text-xl font-bold"
        >
          ×
        </button>
      </div>

      <div class="flex-1 overflow-y-auto min-h-0">
        <div class="p-5 space-y-4">
          <div
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center"
          >
            <label class="flex items-center gap-2">
              <div
                class="flex w-full items-center ps-4 border border-gray-200 rounded-sm dark:border-gray-700"
              >
                <input
                  id="bordered-checkbox-2"
                  type="checkbox"
                  v-model="form.is_active"
                  :true-value="true"
                  :false-value="false"
                  class="peer w-6 h-6 text-blue-600 border-gray-400 rounded-sm focus:ring-blue-500"
                />
                <label
                  for="bordered-checkbox-2"
                  class="w-full py-4 ms-2 text-sm font-normal text-gray-500 peer-checked:text-black dark:peer-checked:text-white"
                >
                  Check if an active group
                </label>
              </div>
            </label>

            <div class="relative">
              <InputWithFloatingLabel
                v-model="form.group_name"
                :fieldLabel="'Group Name'"
              />
            </div>

            <div>
              <select
                v-model.number="form.user_role_id"
                :class="[
                  'border rounded p-2 w-full dark:bg-gray-700 dark:text-white',
                  form.user_role_id ? 'border-blue-500' : 'border-gray-300',
                ]"
              >
                <option :value="null" disabled>User Role</option>
                <option v-if="isRoleLoading" disabled>Loading roles...</option>
                <option v-else-if="userRoles.length === 0" disabled>
                  No roles found
                </option>
                <option
                  v-else
                  v-for="role in userRoles"
                  :key="role.role_id"
                  :value="role.role_id"
                >
                  {{ role.name }}
                </option>
              </select>
            </div>

            <div class="flex items-center">
              <CheckToggleAndLabel
                v-model="form.is_default"
                :toggle="true"
                :labelDetail="'Set as default group'"
              />
            </div>
          </div>

          <div
            class="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-2"
          >
            <SearchInput
              ref="searchInputRef"
              v-model="searchQuery"
              placeholder="Search"
              :debounce="300"
              :full-width="true"
              class="flex-1 w-full sm:w-auto"
            />
            <button
              type="button"
              @click="showAddModal = true"
              class="p-2 text-sm text-white bg-blue-600 rounded-lg cursor-pointer hover:bg-blue-700 w-full sm:w-auto whitespace-nowrap"
            >
              Add members
            </button>
          </div>

          <div class="border border-gray-200 rounded mt-3 overflow-hidden">
            <div class="max-h-96 overflow-y-auto">
              <DataTable
                :rows="groupMembers"
                :search="searchQuery"
                :cols="memberColumns"
                :loading="isGroupLoading"
                :hasActions="true"
                :actions="['delete']"
                @delete-row="handleDeleteMember"
                :full-width="true"
              />
            </div>
          </div>
        </div>
      </div>

      <div
        class="p-4 flex flex-col sm:flex-row justify-end gap-2 flex-shrink-0"
      >
        <button
          type="button"
          @click="handleClose"
          class="px-4 py-2 rounded border text-sm order-2 sm:order-1"
        >
          Cancel
        </button>
        <button
          @click="handleSubmit"
          :disabled="!isFormValid"
          :class="[
            !isFormValid
              ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700',
            'px-4 py-2 rounded font-medium text-sm order-1 sm:order-2',
          ]"
        >
          Update
        </button>
      </div>
    </div>
  </div>

  <UserGroupAddModal
    v-if="showAddModal"
    :form="form"
    @close="showAddModal = false"
    :existingMembers="groupMembers"
    @added="handleMembersAdded"
  />
</template>
