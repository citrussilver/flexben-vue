<!-- Example of how to use ModalWrapper -->
<template>
  <ModalWrapper
    :isVisible="isVisible"
    size="2xl"
    :closeOnBackdrop="true"
    @close="handleClose"
    @update:isVisible="handleVisibilityChange"
  >
    <div class="p-5">
      <h2 class="text-lg font-semibold">
        {{ isEdit ? 'Edit user role' : 'Add new user role' }}
      </h2>
      <p class="text-sm text-gray-500 mb-4">
        Grant system privileges based on responsibilities.
      </p>

      <form @submit.prevent="submitRoleForm" class="space-y-4">
        <div class="flex items-center gap-3 mb-4">
          <label class="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              class="sr-only peer"
              v-model.number="form.is_active"
              :true-value="1"
              :false-value="0"
            />
            <div
              class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"
            ></div>
          </label>
          <span class="text-sm text-gray-700 dark:text-gray-300">
            Toggle to activate this role
          </span>
        </div>

        <div class="relative mb-4">
          <input
            ref="roleNameInputRef"
            id="roleName"
            type="text"
            v-model="form.name"
            required
            placeholder="Role Name"
            :class="[
              'peer border rounded p-2 w-full dark:bg-gray-700 dark:text-white placeholder-transparent focus:outline-none focus:ring-1',
              isRoleNameDuplicate
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500',
            ]"
          />
          <label
            for="roleName"
            class="absolute text-gray-500 transition-all bg-white dark:bg-gray-800 px-1 peer-placeholder-shown:top-2 peer-placeholder-shown:text-gray-400 peer-placeholder-shown:text-base peer-focus:-top-2 peer-focus:left-2 peer-focus:text-xs peer-focus:text-blue-500 -top-2 left-2 text-xs"
            :class="{ 'text-blue-500': form.name }"
          >
            Role Name
          </label>

          <p v-if="isRoleNameDuplicate" class="text-red-500 text-sm mt-1">
            Role name already exists. Please choose another.
          </p>
        </div>

        <div class="relative mb-4">
          <textarea
            id="roleDesc"
            v-model="form.description"
            required
            rows="3"
            placeholder="Role description"
            class="peer border rounded p-2 w-full dark:bg-gray-700 dark:text-white placeholder-transparent focus:outline-none focus:ring-1 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
          ></textarea>
          <label
            for="roleDesc"
            class="absolute text-gray-500 transition-all bg-white dark:bg-gray-800 px-1 peer-placeholder-shown:top-2 peer-placeholder-shown:text-gray-400 peer-placeholder-shown:text-base peer-focus:-top-2 peer-focus:left-2 peer-focus:text-xs peer-focus:text-blue-500 -top-2 left-2 text-xs"
            :class="{ 'text-blue-500': form.description }"
          >
            Role Description
          </label>
        </div>

        <div class="overflow-x-auto mb-6">
          <div class="max-h-64 overflow-y-auto rounded-md">
            <table class="w-full text-sm border-collapse">
              <thead
                class="sticky border-b border-gray-700 top-0 bg-white dark:bg-gray-800 z-10"
              >
                <tr>
                  <th class="px-4 py-2">System Functionalities</th>
                  <th class="px-4 py-2 text-center">View</th>
                  <th class="px-4 py-2 text-center">Add</th>
                  <th class="px-4 py-2 text-center">Modify</th>
                  <th class="px-4 py-2 text-center">Full Control</th>
                </tr>
              </thead>
              <tbody>
                <template
                  v-for="module in userStore.userSysModules"
                  :key="module.module_category_id"
                >
                  <tr class="font-semibold">
                    <td colspan="5" class="px-4 py-2">{{ module.module }}</td>
                  </tr>
                  <tr
                    v-for="sub in module.sub_modules"
                    :key="sub.module_sub_category_id"
                    class="bg-white"
                  >
                    <td class="px-4 py-2 pl-8">{{ sub.sub_module }}</td>
                    <td
                      v-for="perm in [1, 2, 3, 4]"
                      :key="sub.module_sub_category_id + '-' + perm"
                      class="px-4 py-2 text-center"
                    >
                      <input
                        type="checkbox"
                        class="w-5 h-5 text-blue-600 border-gray-300 rounded"
                        :checked="isChecked(sub.module_sub_category_id, perm)"
                        @change="
                          togglePermission(
                            sub.module_sub_category_id,
                            perm,
                            $event.target.checked
                          )
                        "
                      />
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button
            type="button"
            @click="handleClose"
            class="text-gray-700 border-1 hover:bg-gray-300 focus:ring-4 focus:outline-none focus:ring-gray-300 font-medium rounded-lg text-sm px-4 py-2 dark:bg-gray-600 dark:text-white dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="isRoleNameDuplicate"
            class="px-4 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ isEdit ? 'Update' : 'Save' }}
          </button>
        </div>
      </form>
    </div>
  </ModalWrapper>
</template>

<script setup>
import { computed, onMounted, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useUserManagementStore } from '@/stores/userManagementStore.js'
import { useModal } from '@/composables/useModal.js'
import ModalWrapper from '@/components/ModalWrapper.vue'

const userStore = useUserManagementStore()
const { userRoles } = storeToRefs(userStore)
const { showModal } = useModal()

const roleNameInputRef = ref(null)

const props = defineProps({
  form: Object,
  isEdit: Boolean,
  isVisible: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['submit', 'close', 'update:isVisible'])

const handleClose = () => {
  emit('close')
  emit('update:isVisible', false)
}

const handleVisibilityChange = (visible) => {
  emit('update:isVisible', visible)
}

onMounted(async () => {
  userStore.fetchUserRoles()
})

// Watch for when modal becomes visible to focus the input
watch(
  () => props.isVisible,
  async (isVisible) => {
    if (isVisible) {
      // Focus on role name input when modal opens
      await nextTick()
      if (roleNameInputRef.value) {
        roleNameInputRef.value.focus()
      }
    }
  }
)

const togglePermission = (moduleSubCategoryId, permissionId, checked) => {
  if (checked) {
    const existingPermission = props.form.sys_rights.find(
      (r) =>
        Number(r.module_sub_category_id) === Number(moduleSubCategoryId) &&
        Number(r.permission_id) === Number(permissionId)
    )

    if (!existingPermission) {
      props.form.sys_rights.push({
        module_sub_category_id: Number(moduleSubCategoryId),
        permission_id: Number(permissionId),
      })
    }
  } else {
    props.form.sys_rights = props.form.sys_rights.filter(
      (r) =>
        !(
          Number(r.module_sub_category_id) === Number(moduleSubCategoryId) &&
          Number(r.permission_id) === Number(permissionId)
        )
    )
  }
}

const isChecked = (subId, permId) => {
  return props.form.sys_rights.some(
    (r) =>
      Number(r.module_sub_category_id) === Number(subId) &&
      Number(r.permission_id) === Number(permId)
  )
}

const isRoleNameDuplicate = computed(() => {
  if (!props.form?.name?.trim()) return false

  if (
    props.isEdit &&
    props.form.name.trim().toLowerCase() ===
      props.form.original_name?.toLowerCase()
  ) {
    return false
  }

  return userRoles.value.some(
    (role) => role.name.toLowerCase() === props.form.name.trim().toLowerCase()
  )
})

const submitRoleForm = async () => {
  if (!props.form.name.trim() || !props.form.description.trim()) {
    return
  }

  const confirmed = await showModal(
    'Are you sure all role details and assigned functions are accurate and complete?',
    '',
    'warning',
    true
  )

  if (confirmed) {
    emit('submit')
  }
}
</script>
