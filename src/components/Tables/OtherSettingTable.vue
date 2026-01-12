<!-- src/components/tables/OtherSettings.vue -->
<script setup>
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useModal } from '@/composables/useModal.js'
import SetPasswordModal from '@/components/FormModals/OtherSetting/SetPasswordModal.vue'
import SetupPasswordModal from '@/components/FormModals/OtherSetting/SetupPasswordModal.vue'
import ConfigureLoginModal from '@/components/FormModals/OtherSetting/ConfigureLoginModal.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import AllowDeductionRemindersModal from '@/components/FormModals/OtherSetting/AllowDeductionReminders.vue'

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { globalSysSettings, isUpdateSystemSettingsLoading } =
  storeToRefs(sysStore)

import { useUserManagementStore } from '@/stores/userManagementStore'
const userManagementStore = useUserManagementStore()

const { showModal } = useModal()
const emit = defineEmits(['close', 'updated'])

const isSaving = ref(false)

const form = ref({
  is_allow_paths_login: false,
  allow_forgot_password: false,
  is_allow_reset_forms: false,
  is_reminder_pdf_view: false,
  is_reminder_summary_view: false,
})

const passwordExpiration = ref(30)
const passwordFormat = ref('Min 8 chars, 1 uppercase, 1 number')
const loginAttempts = ref(5)

const showSetPasswordModal = ref(false)
const showSetupPasswordModal = ref(false)
const showConfigureLoginModal = ref(false)

const setupPasswordModalRef = ref(null)

const usePasswordDefaults = ref(false)

onMounted(async () => {
  try {
    const res = await sysStore.fetchSysSettings()

    if (res.success) {
      const settings = globalSysSettings.value

      form.value.is_allow_paths_login =
        settings.is_allow_paths_login == '1' ? true : false
      form.value.allow_forgot_password =
        settings.allow_forgot_password == '1' ? true : false
      form.value.is_allow_reset_forms =
        settings.is_allow_reset_forms == '1' ? true : false
      form.value.is_reminder_summary_view =
        settings.is_reminder_summary_view == '1' ? true : false
      form.value.is_reminder_pdf_view =
        settings.is_reminder_pdf_view == '1' ? true : false
      form.value.reminder_details = settings.reminder_details

      if (settings.password_expiration_days) {
        // the password_expiration_days is gone from the endpoint,
        // temporarily subsituting, renew_password_days
        // to not encounter javascript errors
        passwordExpiration.value = settings.renew_password_days
      }
      if (settings.password_format) {
        passwordFormat.value = settings.password_format
      }
      if (settings.user_lock_counter) {
        loginAttempts.value = Number(settings.user_lock_counter)
      }
    }
  } catch (err) {
    // Failed to load system settings
  }
})

const restoreDefaults = async () => {
  const confirmed = await showModal(
    '',
    '<span class="font-medium">Restore default settings? All your current settings will be reset to their original defaults.</span>',
    'warning',
    true
  )
  if (!confirmed) return

  form.value.is_allow_paths_login = true
  form.value.allow_forgot_password = true
  form.value.is_allow_reset_forms = true
  passwordExpiration.value = 30
  // passwordFormat.value = 'Min 9 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol'
  loginAttempts.value = 5

  try {
    const allDefaults = {
      is_allow_paths_login: 1,
      allow_forgot_password: 1,
      is_allow_reset_forms: 1,
      minimum_length: 9,
      uppercase_letter: 1,
      lowercase_letter: 1,
      numeric: 1,
      symbols: 1,
    }

    await userManagementStore.updateSystemSettings(allDefaults)

    usePasswordDefaults.value = true
  } catch (err) {
    // Failed to update defaults
  }

  if (setupPasswordModalRef.value) {
    setupPasswordModalRef.value.resetToDefaults()
  }

  await showModal('', '<b>Default settings have been restored!</b>', 'success')
}

const handleSubmit = async () => {
  const confirmed = await showModal(
    '<span class="text-md font-semibold">Apply updates? Your changes will now take effect.</span>',
    '',
    'warning',
    true
  )
  if (!confirmed) return

  // isUpdateSystemSettingsLoading is already available
  // from sysStore
  // using the useCrudWrapper already handles the loading variable
  // that's why it's should be used on store
  // and is readily available for component to use for future additions

  const payload = {
    is_allow_paths_login: form.value.is_allow_paths_login,
    allow_forgot_password: form.value.allow_forgot_password,
    is_allow_reset_forms: form.value.is_allow_reset_forms,
    is_reminder_summary_view: form.value.is_reminder_summary_view,
    is_reminder_pdf_view: form.value.is_reminder_pdf_view,
    reminder_details: form.value.reminder_details,
  }

  const res = await userManagementStore.updateSystemSettings(payload)

  if (res.success) {
    await showModal(
      '',
      '<b> Changes to user authentication are now effective! </b>',
      'success'
    )
  } else {
    await showModal(
      '<b>Update Failed</b>',
      err.message || 'Something went wrong.',
      'error'
    )
  }
}

const handleUpdateAllowDeductionReminders = async (data) => {
  isModalOpenAllowDeductionReminders.value = false

  form.value.is_reminder_summary_view = data.is_reminder_summary_view
  form.value.is_reminder_pdf_view = data.is_reminder_pdf_view
  form.value.reminder_details = data.reminder_details

  handleSubmit()
}

const openSetPasswordModal = () => (showSetPasswordModal.value = true)
const closeSetPasswordModal = () => (showSetPasswordModal.value = false)

const openSetupPasswordModal = () => (showSetupPasswordModal.value = true)
const closeSetupPasswordModal = () => {
  showSetupPasswordModal.value = false
  usePasswordDefaults.value = false
}

const openConfigureLoginModal = () => (showConfigureLoginModal.value = true)
const closeConfigureLoginModal = () => (showConfigureLoginModal.value = false)

const isModalOpenAllowDeductionReminders = ref(false)
const isEditModeAllowDeductionReminders = ref(false)

const openAllowDeductionRemindersModal = () => {
  isEditModeAllowDeductionReminders.value = false
  isModalOpenAllowDeductionReminders.value = true
}
</script>

<template>
  <div class="bg-white rounded-lg shadow p-4 sm:p-6 space-y-4 sm:space-y-6">
    <!-- PATHS Sign-In -->
    <div
      class="flex items-center sm:flex-row sm:items-start sm:justify-between setting-reset-forms space-y-3 sm:space-y-0"
    >
      <div class="flex-1">
        <h3 class="font-semibold text-sm sm:text-base">
          Allow Sign-In With PATHS
        </h3>
        <p class="text-gray-500 text-xs sm:text-sm">
          Enable users to log in using their PATHS account.
        </p>
      </div>
      <label class="inline-flex items-center cursor-pointer flex-shrink-0">
        <input
          type="checkbox"
          v-model="form.is_allow_paths_login"
          class="sr-only peer"
        />
        <div
          class="relative w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600 dark:peer-checked:bg-blue-600"
        ></div>
      </label>
    </div>

    <!-- Divider -->
    <hr class="border-gray-200" />

    <!-- Manage Passwords -->
    <div class="pb-4 setting-password-management">
      <h3 class="text-sm sm:text-base font-semibold">Manage Passwords</h3>
      <p class="text-gray-600 text-xs">
        Set guidelines to ensure strong and secure passwords.
      </p>
      <div
        class="mt-6 flex flex-col sm:flex-row sm:justify-between text-xs sm:text-sm setting-password-expiration space-y-2 sm:space-y-0"
      >
        <div class="flex-1">
          <span class="text-sm sm:text-base text-gray-800 font-medium">
            Password Expiration</span
          >
          <p class="text-gray-600 text-xs sm:text-sm">
            To ensure account protection, a password update is required every
            <b>{{ passwordExpiration }}</b> days.
          </p>
        </div>
        <a
          href="#"
          @click="openSetPasswordModal"
          class="text-blue-600 hover:underline text-xs sm:text-sm flex-shrink-0 mt-1 sm:mt-0"
        >
          Set Password Expiration Period
        </a>
      </div>
      <div
        class="mt-3 flex flex-col sm:flex-row sm:justify-between text-xs sm:text-sm setting-password-format space-y-2 sm:space-y-0"
      >
        <div class="flex-1">
          <span class="text-sm sm:text-base text-gray-800 font-medium"
            >Password Format</span
          >
          <p class="text-gray-600 text-xs sm:text-sm">
            Set rules for password length, complexity, and required characters.
          </p>
        </div>
        <a
          href="#"
          @click="openSetupPasswordModal"
          class="text-blue-600 hover:underline text-xs sm:text-sm flex-shrink-0 mt-1 sm:mt-0"
        >
          Setup Password Format
        </a>
      </div>
    </div>

    <!-- Divider -->
    <hr class="border-gray-200" />

    <!-- Login Attempts -->
    <div
      class="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 setting-login-attempts space-y-3 sm:space-y-0"
    >
      <div class="flex-1">
        <h3 class="font-semibold text-sm sm:text-base">Limit Login Attempts</h3>
        <p class="text-gray-500 text-xs sm:text-sm">
          Configure how many failed login attempts are allowed before lock.
        </p>
      </div>
      <a
        href="#"
        @click="openConfigureLoginModal"
        class="text-blue-600 hover:underline text-xs sm:text-sm flex-shrink-0"
      >
        Configure Login Security
      </a>
    </div>

    <!-- Divider -->
    <hr class="border-gray-200" />

    <!-- Forgot Password -->
    <div
      class="flex items-center sm:flex-row sm:items-start sm:justify-between setting-reset-forms space-y-3 sm:space-y-0"
    >
      <div class="flex-1">
        <h3 class="font-semibold text-sm sm:text-base">
          Allow Forgot Password
        </h3>
        <p class="text-gray-500 text-xs sm:text-sm">
          Let users recover access through password reset.
        </p>
      </div>
      <label class="inline-flex items-center cursor-pointer flex-shrink-0">
        <input
          type="checkbox"
          v-model="form.allow_forgot_password"
          class="sr-only peer"
        />
        <div
          class="relative w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600 dark:peer-checked:bg-blue-600"
        ></div>
      </label>
    </div>

    <!-- Divider -->
    <hr class="border-gray-200" />

    <!-- Reset Forms -->
    <div
      class="flex items-center sm:flex-row sm:items-start sm:justify-between setting-reset-forms space-y-3 sm:space-y-0"
    >
      <div class="flex-1">
        <h3 class="font-semibold text-sm sm:text-base">Allow Reset Forms</h3>
        <p class="text-gray-500 text-xs sm:text-sm">
          Enable employees to send reset request forms for FlexBen enrollment.
        </p>
      </div>
      <label class="inline-flex items-center cursor-pointer flex-shrink-0">
        <input
          type="checkbox"
          v-model="form.is_allow_reset_forms"
          class="sr-only peer"
        />
        <div
          class="relative w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600 dark:peer-checked:bg-blue-600"
        ></div>
      </label>
    </div>

    <!-- Divider -->
    <hr class="border-gray-200" />

    <div
      class="flex !items-center sm:flex-row sm:items-start sm:justify-between setting-reset-forms space-y-3 sm:space-y-0"
    >
      <div class="flex-1">
        <h3 class="font-semibold text-sm sm:text-base">
          Allow Deduction Reminders
        </h3>
        <p class="text-gray-500 text-xs sm:text-sm">
          Enable reminders in Enrollment Summary or PDF.
        </p>
        <!-- <InputWithFloatingLabel
          class="mt-4 w-full sm:w-100 lg:w-130"
          v-if="form.is_reminder_summary_view || form.is_reminder_pdf_view"
          v-model="form.reminder_details"
          :fieldLabel="'Reminder Text'"
          :showClearButton="true"
        /> -->
      </div>
      <div class="flex flex-col gap-4 w-full sm:w-auto">
        <a
          href="#"
          @click="openAllowDeductionRemindersModal"
          class="text-blue-600 hover:underline text-xs sm:text-sm flex-shrink-0"
        >
          Configure Deduction Reminders
        </a>
      </div>
    </div>

    <!-- Buttons -->
    <div
      class="flex flex-col sm:flex-row sm:justify-end gap-2 sm:gap-2 mt-4 sm:mt-6 setting-buttons"
    >
      <AnimatedFormButton
        :bgColor="'bg-gray-200'"
        :label="'Restore Default Settings'"
        :textColor="'text-gray-600'"
        @click="restoreDefaults"
      />
      <AnimatedFormButton
        :bgColor="'bg-blue-600'"
        :textColor="'text-white'"
        :label="'Apply Changes'"
        @click="handleSubmit"
      />
    </div>
  </div>

  <!-- Modals -->
  <SetPasswordModal
    v-if="showSetPasswordModal"
    :currentRate="passwordExpiration"
    @close="closeSetPasswordModal"
  />
  <SetupPasswordModal
    v-if="showSetupPasswordModal"
    ref="setupPasswordModalRef"
    :useDefaults="usePasswordDefaults"
    :defaultValues="{
      minimum_length: 9,
      uppercase_letter: 1,
      lowercase_letter: 1,
      numeric: 1,
      symbols: 1,
    }"
    @close="closeSetupPasswordModal"
  />
  <ConfigureLoginModal
    v-if="showConfigureLoginModal"
    @close="closeConfigureLoginModal"
  />
  <Teleport to="body">
    <AllowDeductionRemindersModal
      v-if="isModalOpenAllowDeductionReminders"
      :allowDeductionRemindersData="form"
      @close="isModalOpenAllowDeductionReminders = false"
      @update-successful="handleUpdateAllowDeductionReminders"
    />
  </Teleport>
</template>
