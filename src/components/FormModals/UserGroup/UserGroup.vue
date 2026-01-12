<!-- src/components/FormModals/UserGroup/UserGroup.vue -->
<script setup>
import { computed, toRefs, onMounted, nextTick, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useUserManagementStore } from '@/stores/userManagementStore.js'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'

const userStore = useUserManagementStore()
const { userGroups, userRoles, isRoleLoading } = storeToRefs(userStore)

const props = defineProps({
  form: Object,
  isEdit: Boolean,
})

const emit = defineEmits(['submit', 'close'])
const { form } = toRefs(props)

const groupNameInput = ref(null)

onMounted(async () => {
  userStore.fetchUserRoles()
  userStore.fetchUserGroups?.()

  // Focus on Group Name input when modal opens
  await nextTick()
  if (groupNameInput.value) {
    groupNameInput.value.focus()
  }
})

const handleSubmit = () => {
  if (!isFormValid.value) return
  emit('submit', form.value)
}
const handleClose = () => emit('close')

const isGroupNameDuplicate = computed(() => {
  if (!form.value?.group_name?.trim()) return false

  if (
    props.isEdit &&
    form.value.group_name.trim().toLowerCase() ===
      form.value.original_name?.toLowerCase()
  ) {
    return false
  }

  return userGroups.value?.some(
    (g) =>
      g.group_name.toLowerCase() === form.value.group_name.trim().toLowerCase()
  )
})

const isFormValid = computed(() => {
  return (
    form.value.group_name?.trim().length > 0 &&
    Number(form.value.user_role_id) > 0 &&
    !isGroupNameDuplicate.value
  )
})
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-white/30 backdrop-blur-sm"
  >
    <div
      class="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md"
    >
      <h2 class="text-lg font-semibold mb-1">
        {{ isEdit ? 'Update group' : 'Add new user group' }}
      </h2>
      <p v-if="!isEdit" class="text-sm text-gray-500 mb-4">
        Fill out the required information to add a group
      </p>
      <p v-else class="text-sm text-gray-500 mb-4">
        Update the necessary information for this group
      </p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div
          class="flex items-center ps-4 border border-gray-200 rounded-sm dark:border-gray-700"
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

        <div class="relative">
          <input
            ref="groupNameInput"
            type="text"
            v-model="form.group_name"
            id="group_name"
            required
            :class="[
              'peer border rounded p-2 w-full dark:bg-gray-700 dark:text-white placeholder-transparent focus:outline-none focus:ring-1',
              isGroupNameDuplicate
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                : form.group_name
                  ? 'border-blue-500 focus:border-blue-500 focus:ring-blue-500'
                  : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500',
            ]"
            placeholder="Group name"
          />
          <label
            for="group_name"
            class="absolute left-2 -top-2.5 font-normal bg-white px-1 text-sm text-blue-500 transition-all peer-placeholder-shown:top-2 peer-placeholder-shown:text-gray-400 peer-placeholder-shown:text-base peer-focus:-top-2.5 peer-focus:text-sm peer-focus:text-blue-500"
          >
            Group name
          </label>

          <p v-if="isGroupNameDuplicate" class="text-red-500 text-sm mt-1">
            Group name already exists. Please choose another.
          </p>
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

          <CheckToggleAndLabel
            class="mt-3"
            v-model="form.is_default"
            :toggle="true"
            :labelDetail="'Set as default group'"
          />
        </div>

        <div class="flex justify-between gap-2">
          <button
            type="button"
            @click="handleClose"
            class="w-1/2 border-1 text-gray-700 px-4 py-2 rounded dark:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="!isFormValid"
            :class="[
              'w-1/2 px-4 py-2 rounded font-medium transition-colors',
              !isFormValid
                ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer',
            ]"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
