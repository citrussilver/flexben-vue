<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import Tabs from '@/flowbite/Tabs.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import LongInputWithFloatingLabel from '@/components/LongInputWithFloatingLabel.vue'
import PasswordInputWithFloatingLabel from '@/components/PasswordInputWithFloatingLabel.vue'
import DatePicker from '@/components/DatePicker.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import ErrorOnelineDiv from '@/components/NotifContainers/ErrorOnelineDiv.vue'
import LogoProcessStats from '@/components/LogoProcessStats.vue'
import ComponentsGroupSkeletonLoader from '@/components/SkeletonLoaders/ComponentsGroupSkeletonLoader.vue'
import { format } from 'date-fns'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useValidation } from '@/composables/useValidation.js'
const { validateEmail } = useValidation()

const props = defineProps({
  userId: {
    type: [Number, String],
    default: null,
  },
  isEditMode: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
  afterInsert: {
    type: Boolean,
    default: false,
  },
  hideButtons: {
    type: Boolean,
    default: false, // Default to false (show buttons)
  },
})

const emit = defineEmits(['close', 'update-successful', 'sync-success'])

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()
const { user } = storeToRefs(authStore)

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()

const { civilStatuses, employeeStatuses, jobPositions, jobGrades } =
  storeToRefs(sysStore)

import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
const flexbenCategoryStore = useFlexbenCategoryStore()
const { flexbenCategory, activeFlexbenCategories } =
  storeToRefs(flexbenCategoryStore)

import { useUserManagementStore } from '@/stores/userManagementStore'
const userMgmtStore = useUserManagementStore()
const { userGroups } = storeToRefs(userMgmtStore)

// destructure directly from userStore,
// since it is already a ref there

const { isIndividualManualSyncLoading, isBatchSyncLoading } =
  storeToRefs(userStore)
const syncProgress = ref(0)

const close = () => {
  document.documentElement.style.overflow = ''
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

const userForViewing = ref(null)

const currentModalTabName = ref('overview')

let tabMenus = [
  {
    id: 'overview',
    label: 'Overview',
  },
  {
    id: 'personal',
    label: 'Personal details',
  },
  {
    id: 'employment',
    label: 'Employment details',
  },
]

// TODO: remove after confirmed from backend
const coverageTypes = [
  { id: 1, description: 'With dependent' },
  { id: 2, description: 'Without dependent' },
]
// TODO: remove after confirmed from backend
const flexbenReferences = [
  { id: 0, description: 'None selected' },
  { id: 1, description: 'Field based' },
  { id: 2, description: 'Office based' },
  { id: 3, description: 'Field based supervisor' },
  { id: 4, description: 'Office based supervisor' },
]

// Image upload functions

const selectedFile = ref(null)
const imagePreview = ref(null)
const isUploading = ref(false)

/**
 * A helper function to process the file from either click or drop,
 * then immediately trigger the upload.
 * @param {File} file - The file to process.
 */
const processFile = (file) => {
  if (!file || !file.type.startsWith('image/')) {
    alert('Please select a valid image file.')
    return
  }

  // Set reactive state for preview
  selectedFile.value = file
  imagePreview.value = URL.createObjectURL(file)

  // The file is stored in `selectedFile` and will be uploaded
  // when the user clicks the "Update" button.
}

/**
 * Handles the file input change event (when a file is selected via the dialog).
 * @param {Event} event - The input change event.
 */
const handleFileChange = (event) => {
  const file = event.target.files[0]
  processFile(file)
}

/**
 * Handles the drop event for drag-and-drop.
 * @param {DragEvent} event - The drop event.
 */
const handleDrop = (event) => {
  if (!isCurrentlyEditing.value) {
    return
  }

  const file = event.dataTransfer.files[0]
  processFile(file)
}

const displayLastSynced = computed(() => {
  const syncDate = userForViewing.value?.last_synced

  // 1. Check for the invalid "zero date"
  if (!syncDate || syncDate === '0000-00-00 00:00:00') {
    return 'Not yet synced'
  }

  // 2. For valid dates, format them nicely
  try {
    // new Date() can parse "YYYY-MM-DD HH:MM:SS" format directly
    const dateObject = new Date(syncDate)
    // Example format: "Aug 22, 2025, 11:32 AM"
    return `Last synced: ${format(dateObject, 'MMM d, yyyy, h:mm a')}`
  } catch (error) {
    // Fallback
    return 'Invalid date'
  }
})

// Function to re-parse user data after sync to ensure reactivity
const parseUserDataAfterSync = async (userData) => {
  // Process the new data and update the parsedUserData ref
  parsedUserData.value = Object.fromEntries(
    Object.entries(userData).map(([key, value]) => {
      // For most keys, default null/undefined to 'Not set'.
      // CRITICAL: Do NOT do this for user_group_id, as we need its raw value (null or a number)
      // for the findElement lookup later.
      let newValue = key === 'user_group_id' ? value : (value ?? '')

      if (key == 'gender') {
        let genderObject = {}

        // catch null or undefined so that the form will not stuck on error
        if (value && value.trim().length > 1) {
          genderObject = findByDescription(genders, value)
        } else {
          genderObject = findElement({
            arrayRef: genders,
            paramId: value,
          })
        }

        return [key, genderObject ?? { id: value, description: 'Not set' }]
      }

      if (key == 'civil_status') {
        const id = userData.civil_status_id

        let civilStatusObject = {}

        // show active civil status only
        civilStatuses.value = civilStatuses.value.filter(
          (status) => status.is_active == '1'
        )

        // explicitly pass all specific fields
        civilStatusObject = findElement({
          arrayRef: civilStatuses.value,
          paramId: id,
          targetId: 'id',
          targetDesc: 'civil_status',
        })

        return [key, civilStatusObject ?? { id: id, description: 'Not set' }]
      }

      // parse the specific fields that don't have string description yet
      if (key == 'employee_status') {
        const id = userData.employee_status

        let employeeStatusObject = {}

        if (value && value.trim().length > 1) {
          employeeStatusObject = findByDescription(
            employeeStatuses.value,
            value
          )
        } else {
          employeeStatusObject = findElement({
            arrayRef: employeeStatuses.value,
            paramId: id,
            targetId: 'id',
            targetDesc: 'description',
          })
        }

        return [key, employeeStatusObject ?? { id: id, description: 'Not set' }]
      }

      if (key == 'coverage_type') {
        const coverageTypeObject = findByDescription(coverageTypes, value)

        return [
          key,
          coverageTypeObject ?? { id: value, description: 'Not set' },
        ]
      }

      if (key == 'flexible_benefits_reference') {
        const flexibleBenefitsReferenceObject = findElement({
          arrayRef: flexbenReferences,
          paramId: value,
          targetId: 'id',
          targetDesc: 'description',
        })

        return [
          key,
          flexibleBenefitsReferenceObject ?? {
            id: value,
            description: 'Not set',
          },
        ]
      }

      if (booleanKeys.includes(key)) {
        // true, "true", 1, "1" as TRUE
        // false, "false", 0, "0", null, undefined as FALSE
        const booleanValue = [true, 'true', 1, '1'].includes(value)
        return [key, booleanValue]
      }

      // when adding a new field, follow this pattern,
      // get the key that represents the new field,
      // then create an object for it, needed for the DropdownSelect
      if (key === 'flexben_category_id') {
        let jobCategoryObject = {}

        jobCategoryObject = findElement({
          arrayRef: activeFlexbenCategories.value,
          paramId: value,
          targetId: 'flexben_category_id',
          targetDesc: 'description',
        })

        // Return a new key 'flexben_category' with the object as its value
        return ['flexben_category', jobCategoryObject]
      }

      if (key === 'user_group_ids') {
        const groupNames = value
          .map((element) => {
            const newObject = findElement({
              arrayRef: userGroups.value,
              paramId: element,
              targetId: 'user_group_id',
              targetDesc: 'group_name',
            })
            return newObject.description
          })
          .filter(Boolean) // Removes any falsy values if a group isn't found
        return ['user_groups', groupNames.join(', ')]
      }

      return [key, newValue]
    })
  )

  // Handle job position
  if (parsedUserData.value.position_id || parsedUserData.value.position_title) {
    parsedUserData.value.job_position = {
      id: parsedUserData.value.position_id,
      description: parsedUserData.value.position_title,
    }
  }

  // Remove the old, separate keys for a clean final object
  delete parsedUserData.value.position_id
  delete parsedUserData.value.position_title

  // After the main parsing, explicitly create the user_group object.
  const userGroupId = userData.user_group_id
  parsedUserData.value.user_group = findElement({
    arrayRef: userGroups.value,
    paramId: userGroupId,
    targetId: 'user_group_id',
    targetDesc: 'group_name',
  })

  // Handle job grade
  if (
    parsedUserData.value.job_grade_id ||
    parsedUserData.value.job_grade_description
  ) {
    parsedUserData.value.job_grade = {
      id: parsedUserData.value.job_grade_id,
      description: parsedUserData.value.job_grade_description,
    }
  }

  delete parsedUserData.value.job_grade_id
  delete parsedUserData.value.job_grade_description

  // Update profile image
  const profileImageSrc = parsedUserData.value.profile_photo
  if (profileImageSrc) {
    imagePreview.value = `${import.meta.env.VITE_API_URL}/writable/uploads/${profileImageSrc}`
  } else {
    imagePreview.value = null
  }

  // Update derived state like the name initial
  if (parsedUserData.value.first_name) {
    updateNameInitial(parsedUserData.value.first_name)
  }

  // Ensure all required object fields have defaults
  const requiredObjectFields = [
    'gender',
    'civil_status',
    'employee_status',
    'job_position',
    'job_grade',
    'user_group',
    'coverage_type',
    'flexible_benefits_reference',
    'flexben_category',
  ]

  requiredObjectFields.forEach((field) => {
    if (!parsedUserData.value[field]) {
      parsedUserData.value[field] = { id: null, description: 'Not set' }
    }
  })
}

const nameInitial = ref('')

const updateNameInitial = (name) => {
  // Check if 'name' is a non-empty string after trimming whitespace
  if (name && name.trim().length > 0) {
    nameInitial.value = name.trim().charAt(0).toUpperCase()
  } else {
    // Set a default or empty value if the name is cleared
    nameInitial.value = ''
  }
}

const genders = [
  { id: 1, description: 'Male' },
  { id: 2, description: 'Female' },
]

const isParsedUserDataLoading = ref(false)
const parsedUserData = ref(null)

// To track unsaved changes
const initialFormState = ref(null)

// Computed property will handle all 19 of the form fields
const formModel = computed(() => {
  // Return a new Proxy to intercept get/set operations
  return new Proxy(
    {},
    {
      /**
       * GET handler: Called when the template tries to READ a value.
       * e.g., v-model="formModel.first_name"
       */
      get(target, key) {
        // Edit mode, get the value from our temporary 'editableUser' copy
        if (isCurrentlyEditing.value && editableUser.value) {
          // Always coerce undefined/null to empty string for input components expecting strings
          const value = editableUser.value[key]
          return value ?? ''
        }
        // View mode, get the value from the original 'parsedUserData'
        if (parsedUserData.value) {
          const value = parsedUserData.value[key]
          return value ?? ''
        }

        // Fallback to an empty string to prevent undefined prop errors
        return ''
      },

      /**
       * SET handler: Called when v-model tries to WRITE a value.
       * e.g., the user types into the input
       */
      set(target, key, value) {
        // IMPORTANT: Only allow writing to the 'editableUser' copy,
        // and only when in edit mode.
        if (isCurrentlyEditing.value && editableUser.value) {
          editableUser.value[key] = value
          return true // Indicate success
        }
        // In view mode, we do nothing to protect the original data.
        return false // Indicate failure
      },
    }
  )
})

const handleSync = async () => {
  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you like to sync the details of this user?</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    syncProgress.value = 0

    // Set loading state to show progress overlay
    userStore.isBatchSyncLoading = true

    const progressInterval = setInterval(() => {
      if (syncProgress.value < 90) {
        syncProgress.value += 15
      } else {
        clearInterval(progressInterval)
      }
    }, 100)

    try {
      const payload = parsedUserData.value.employee_num

      const res = await userStore.batchSync({ employee_nums: [payload] })

      // const res = await userStore.individualManualSyncByEmployeeId(payload)

      if (res.success) {
        // Add a small delay to ensure database transaction is committed
        await new Promise((resolve) => setTimeout(resolve, 500))

        // Try to fetch updated user data with retry mechanism
        let res2 = null
        let retryCount = 0
        const maxRetries = 3

        while (retryCount < maxRetries) {
          res2 = await userStore.fetchUserById(props.userId)

          // Check if we got meaningful data (not all nulls)
          const userData = res2.data.user
          if (
            userData &&
            (userData.last_name || userData.first_name || userData.email)
          ) {
            break // We got valid data
          }

          retryCount++
          if (retryCount < maxRetries) {
            await new Promise((resolve) => setTimeout(resolve, 300))
          }
        }

        // Check if we successfully got updated data
        if (!res2 || !res2.data || !res2.data.user) {
          return
        }

        // Update userForViewing first
        userForViewing.value.last_synced = res2.data.user.last_synced
        userForViewing.value.last_name = res2.data.user.last_name
        userForViewing.value.first_name = res2.data.user.first_name
        userForViewing.value.middle_name = res2.data.user.middle_name
        userForViewing.value.birthdate = res2.data.user.birthdate
        userForViewing.value.gender = res2.data.user.gender
        userForViewing.value.civil_status = res2.data.user.civil_status
        userForViewing.value.email = res2.data.user.email
        userForViewing.value.employee_status = res2.data.user.employee_status
        userForViewing.value.job_grade_id = res2.data.user.job_grade_id
        userForViewing.value.salary = res2.data.user.salary
        userForViewing.value.cost_center = res2.data.user.cost_center
        userForViewing.value.username = res2.data.user.username

        // Trigger a complete re-parse of the data to ensure reactivity
        await parseUserDataAfterSync(res2.data.user)

        emit('sync-success')
      } else {
        // Reset loading state when sync fails
        userStore.isBatchSyncLoading = false
        syncProgress.value = 0

        if (res.error) {
          errorNotifMessage.value = errorMsgArray[1].detail
          await showModal(
            `<span class="text-sm font-semibold">${res.error.message}</span>`,
            '',
            'error',
            false,
            2000
          )
        }
      }
    } catch (error) {
      // Optional: catch any unexpected errors from the action
      isApiValidated.value = false

      // Reset loading state on error
      userStore.isBatchSyncLoading = false
      syncProgress.value = 0
    } finally {
      // This block runs whether the API call succeeded or failed
      clearInterval(progressInterval) // Ensure interval is cleared
      syncProgress.value = 100 // Jump to 100%

      await showModal(
        '<span class="font-semibold text-sm">Successfully Synced!</span>',
        "The selected user's details have been synced.",
        'success',
        false,
        2000
      )

      // Hide the overlay after a short delay to show completion
      setTimeout(() => {
        // Reset loading state to hide progress overlay
        userStore.isBatchSyncLoading = false
        syncProgress.value = 0
      }, 500)
    }
  }
}

const stringNotSet = ref('Not set')

const findByDescription = (arrayRef, sDescription) => {
  const foundObject = arrayRef.find((item) => item.description === sDescription)

  if (!foundObject) {
    return { id: 0, description: 'Not set' }
  }

  return foundObject
}

const findElement = (oParam) => {
  // Defensive check: If the array is not valid, return a default object immediately.
  if (!Array.isArray(oParam.arrayRef)) {
    return { id: oParam.paramId, description: 'Not set' }
  }

  // Defensive check: If paramId is undefined or null, return a default object immediately.
  if (oParam.paramId === undefined || oParam.paramId === null) {
    // This is expected behavior when user_group_id is null/undefined, so we don't need to warn
    return { id: oParam.paramId, description: 'Not set' }
  }

  const foundObject = oParam.arrayRef.find((item) => {
    // The comparison must be returned for `find` to work correctly.
    let resultTest = parseInt(item[oParam.targetId]) == parseInt(oParam.paramId)
    return resultTest
  })

  if (!foundObject) {
    // If not found, return a safe, default object.
    return { id: oParam.paramId, description: 'Not set' }
  }

  return {
    id: parseInt(foundObject[oParam.targetId]),
    description: foundObject[oParam.targetDesc],
  }
}

const editableUser = ref(null)
// ref to track if the modal is in "Edit" mode
const isCurrentlyEditing = ref(props.isEditMode)

watch(
  () => props.isEditMode,
  (newValue) => {
    isCurrentlyEditing.value = newValue
  }
)

// Basic password validation/mismatch flags used by password inputs
const passwordValid = computed(() => true)
const confirmPasswordValid = computed(() => true)
const passwordsMismatch = computed(() => {
  if (!isCurrentlyEditing.value) {
    return false
  }

  const pwd = (formModel.value && formModel.value.password) || ''
  const cpw = (formModel.value && formModel.value.confirm_password) || ''

  return pwd.length > 0 && cpw.length > 0 && pwd !== cpw
})

// Watch for changes in parsedUserData to ensure form updates
watch(
  () => parsedUserData.value,
  (newData) => {
    if (newData && newData.first_name) {
      updateNameInitial(newData.first_name)
    }
  },
  { deep: true }
)

const enableEditing = () => {
  editableUser.value = JSON.parse(JSON.stringify(parsedUserData.value))
  isCurrentlyEditing.value = true
}

// Define all keys that should be booleans
const booleanKeys = [
  'is_active',
  'isActiveFlexbenUser',
  'exemptMealAllowance',
  'flexible_benefits_meal_allowance',
  'is_locked',
]

watch(
  () => props.userId,
  async (newId) => {
    // remove the vertical scrollbar on right
    if (newId) {
      document.documentElement.style.overflow = 'hidden'
    } else {
      document.documentElement.style.overflow = ''
    }

    initialFormState.value = null // Reset dirty check state

    // Guard clause: Don't do anything if there's no ID
    if (!newId) {
      parsedUserData.value = null
      editableUser.value = null
      isCurrentlyEditing.value = false
      userForViewing.value = null // Clear old data if the id is null
      return
    }

    await Promise.all([
      flexbenCategoryStore.fetchActiveFlexbenCategory(),
      userMgmtStore.fetchUserGroups(),
      sysStore.fetchEmployeeStatuses(),
      sysStore.fetchJobPositions(),
      sysStore.fetchJobGrades(),
      sysStore.fetchCivilStatuses(),
    ])

    isParsedUserDataLoading.value = true

    try {
      const res = await userStore.fetchUserById(newId)

      if (res.success) {
        // ALWAYS update a ref using its .value property
        userForViewing.value = res.data.user

        // Process the new data and update the parsedUserData ref
        parsedUserData.value = Object.fromEntries(
          Object.entries(userForViewing.value).map(([key, value]) => {
            // For most keys, default null/undefined to 'Not set'.
            // CRITICAL: Do NOT do this for user_group_id, as we need its raw value (null or a number)
            // for the findElement lookup later.
            let newValue = key === 'user_group_id' ? value : (value ?? '')

            if (key == 'gender') {
              let genderObject = {}

              // catch null or undefined so that the form will not stuck on error
              if (value && value.trim().length > 1) {
                genderObject = findByDescription(genders, value)
              } else {
                genderObject = findElement({
                  arrayRef: genders,
                  paramId: value,
                })
              }

              return [
                key,
                genderObject ?? { id: value, description: 'Not set' },
              ]
            }

            if (key == 'civil_status') {
              const id = userForViewing.value.civil_status_id

              let civilStatusObject = {}

              // show active civil status only
              civilStatuses.value = civilStatuses.value.filter(
                (status) => status.is_active == '1'
              )

              // explicitly pass all specific fields
              civilStatusObject = findElement({
                arrayRef: civilStatuses.value,
                paramId: id,
                targetId: 'id',
                targetDesc: 'civil_status',
              })

              return [
                key,
                civilStatusObject ?? { id: id, description: 'Not set' },
              ]
            }

            // parse the specific fields that don't have string description yet
            if (key == 'employee_status') {
              // newValue = findDescription(employeeStatuses.value, value)

              const id = userForViewing.value.employee_status

              let employeeStatusObject = {}

              if (value && value.trim().length > 1) {
                employeeStatusObject = findByDescription(
                  employeeStatuses.value,
                  value
                )
              } else {
                employeeStatusObject = findElement({
                  arrayRef: employeeStatuses.value,
                  paramId: id,
                  targetId: 'id',
                  targetDesc: 'description',
                })
              }

              return [
                key,
                employeeStatusObject ?? { id: id, description: 'Not set' },
              ]
            }

            if (key == 'coverage_type') {
              const coverageTypeObject = findByDescription(coverageTypes, value)

              return [
                key,
                coverageTypeObject ?? { id: value, description: 'Not set' },
              ]
            }

            if (key == 'flexible_benefits_reference') {
              // Handle undefined/null values gracefully
              if (value === undefined || value === null) {
                return [
                  key,
                  {
                    id: value,
                    description: 'Not set',
                  },
                ]
              }

              const flexibleBenefitsReferenceObject = findElement({
                arrayRef: flexbenReferences,
                paramId: value,
                targetId: 'id',
                targetDesc: 'description',
              })

              return [
                key,
                flexibleBenefitsReferenceObject ?? {
                  id: value,
                  description: 'Not set',
                },
              ]
            }

            if (booleanKeys.includes(key)) {
              // true, "true", 1, "1" as TRUE
              // false, "false", 0, "0", null, undefined as FALSE
              const booleanValue = [true, 'true', 1, '1'].includes(value)
              return [key, booleanValue]
            }

            // when adding a new field, follow this pattern,
            // get the key that represents the new field,
            // then create an object for it, needed for the DropdownSelect
            if (key === 'flexben_category_id') {
              let jobCategoryObject = {}

              // Handle undefined/null values gracefully
              if (value === undefined || value === null) {
                jobCategoryObject = {
                  id: value,
                  description: 'Not set',
                }
              } else {
                jobCategoryObject = findElement({
                  arrayRef: activeFlexbenCategories.value,
                  paramId: value,
                  targetId: 'flexben_category_id',
                  targetDesc: 'description',
                })
              }

              // if in the future, flexben_category_id is not an id, then use below
              // if (value && value.trim().length > 3) {
              //   jobCategoryObject = findByDescription(
              //     flexbenCategory.value,
              //     value
              //   )
              // }

              // Return a new key 'flexben_category' with the object as its value
              return ['flexben_category', jobCategoryObject]
            }

            if (key === 'user_group_ids') {
              const groupNames = value
                .map((element) => {
                  const newObject = findElement({
                    arrayRef: userGroups.value,
                    paramId: element,
                    targetId: 'user_group_id',
                    targetDesc: 'group_name',
                  })
                  return newObject.description
                })
                .filter(Boolean) // Removes any falsy values if a group isn't found
              return ['user_groups', groupNames.join(', ')]

              // return ['user_group', {
              //   id: value.user_group_id,
              //   description: value.user_group_name
              // }];
            }

            return [key, newValue]
          })
        )

        if (
          parsedUserData.value.position_id ||
          parsedUserData.value.position_title
        ) {
          parsedUserData.value.job_position = {
            id: parsedUserData.value.position_id,
            description: parsedUserData.value.position_title,
          }
        }

        // Remove the old, separate keys for a clean final object
        delete parsedUserData.value.position_id
        delete parsedUserData.value.position_title

        // *** THE FIX ***
        // After the main parsing, explicitly create the user_group object.
        // This handles cases where user_group_id might be null or missing from the API response.
        const userGroupId = userForViewing.value.user_group_id
        parsedUserData.value.user_group = findElement({
          arrayRef: userGroups.value,
          paramId: userGroupId, // This will be null or undefined if missing, which is handled by findElement
          targetId: 'user_group_id',
          targetDesc: 'group_name',
        })

        if (
          parsedUserData.value.job_grade_id ||
          parsedUserData.value.job_grade_description
        ) {
          parsedUserData.value.job_grade = {
            id: parsedUserData.value.job_grade_id,
            description: parsedUserData.value.job_grade_description,
          }
        }

        // When adding a new field, get the source field from original dataset,
        //
        // if (parsedUserData.value.flexben_category_id) {
        //   parsedUserData.value.flexben_category = {
        //     id: parsedUserData.value.flexben_category_id,
        //     description: parsedUserData.value.flexben_category_id
        //   }
        // }

        delete parsedUserData.value.job_grade_id
        delete parsedUserData.value.job_grade_description

        const profileImageSrc = parsedUserData.value.profile_photo

        if (profileImageSrc) {
          imagePreview.value = `${import.meta.env.VITE_API_URL}/writable/uploads/${profileImageSrc}`
        } else {
          // If it doesn't, set imagePreview to null so the v-else will show
          imagePreview.value = null
        }

        // Update derived state like the name initial
        if (parsedUserData.value.first_name) {
          updateNameInitial(parsedUserData.value.first_name)
        }

        const requiredObjectFields = [
          'gender',
          'civil_status',
          'employee_status',
          'job_position',
          'job_grade',
          'user_group',
          'coverage_type',
          'flexible_benefits_reference',
          'flexben_category',
        ]

        requiredObjectFields.forEach((field) => {
          if (!parsedUserData.value[field]) {
            parsedUserData.value[field] = { id: null, description: 'Not set' }
          }
        })

        if (isCurrentlyEditing.value) {
          enableEditing()
        }
      } else {
        // Handle the case where the user fetch fails
        userForViewing.value = null
        parsedUserData.value = {}
      }
    } catch (error) {
      // An exception occurred while fetching user data
    } finally {
      isParsedUserDataLoading.value = false

      // Store a deep copy of the initial state for dirty checking AFTER data is loaded
      initialFormState.value = {
        parsedData: JSON.parse(JSON.stringify(parsedUserData.value)),
      }
    }
  },
  {
    // This option runs the watcher immediately when the component is created
    // with the initial prop value.
    immediate: true,
  }
)

// watch(editableUser.value, (newValue, oldValue) => {
//   // To see which specific key changed, you would need to compare the properties
//   // manually if required, or watch a specific key instead.
// });

const coreUpdateLogic = async () => {
  const formData = new FormData()

  formData.append('profile_photo', selectedFile.value)
  formData.append('employee_num', editableUser.value.employee_num)
  formData.append('ipin', editableUser.value.ipin)
  formData.append('last_name', editableUser.value.last_name)
  formData.append('first_name', editableUser.value.first_name)
  formData.append('middle_name', editableUser.value.middle_name)
  formData.append('birthdate', editableUser.value.birthdate)
  formData.append('gender', editableUser.value.gender.description)
  formData.append('civil_status_id', editableUser.value.civil_status.id)
  formData.append('email', editableUser.value.email)
  formData.append('username', editableUser.value.username)
  formData.append('position_id', editableUser.value.job_position.id ?? '')
  formData.append(
    'employee_status',
    editableUser.value.employee_status.description
  )
  formData.append('job_grade_id', editableUser.value.job_grade.id)
  formData.append('salary', editableUser.value.salary)
  formData.append(
    'flexben_category_id',
    editableUser.value.flexben_category.id ?? ''
  )
  formData.append('cost_center', editableUser.value.cost_center)
  formData.append('is_active', editableUser.value.is_active == true ? '1' : '0')
  formData.append(
    'flexible_benefits_meal_allowance',
    editableUser.value.flexible_benefits_meal_allowance
  )
  formData.append('coverage_type', editableUser.value.coverage_type.description)
  // Safely access the ID, providing an empty string as a fallback if it doesn't exist.
  // This prevents the "Cannot read properties of undefined" error.
  const flexRefId = editableUser.value.flexible_benefits_reference?.id ?? ''
  formData.append('flexible_benefits_reference', flexRefId)
  formData.append('user_group_id', editableUser.value.user_group?.id ?? '')

  formData.append('is_locked', editableUser.value.is_locked)

  // these should be optional, if nothing is provided, don't append them to the form data
  if (editableUser.value.password) {
    formData.append('password', editableUser.value.password)
    formData.append('confirm_password', editableUser.value.confirm_password)
  }

  const res = await userStore.updateUser(props.userId, formData)

  if (res.success) {
    emit('update-successful')
    await showModal(
      '<span class="font-semibold text-sm">Successfully Updated!</span>',
      '<span class="text-xs">Changes have been applied successfully.</span>',
      'success',
      false,
      2000
    )
  } else {
    // "There was a problem saving the changes.<br>Check your connection or try again shortly.",
    await showModal(
      `<span class="text-sm font-semibold">${res.error.message}</span>`,
      '',
      'error',
      false,
      2000
    )
    // show again the modal to give user another chance to correct his/her Update goal
    isTemporarilyHidden.value = false
  }
}

const handleUpdateUser = async () => {
  // Validate required fields before proceeding
  if (!flexbenCategoryValid.value) {
    await showModal(
      '<span class="font-semibold text-sm">Validation Error</span>',
      '<span class="text-xs">Job Position Category is required. Please select a category before updating.</span>',
      'error',
      false,
      3000
    )
    return
  }

  // close() - at this point, I should hide the main modal
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Updating this user will overwrite existing data. <br>This change cannot be undone. Do you wish to proceed?</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    coreUpdateLogic()
  } else {
    const confirmed = await showModal(
      '<span class="font-semibold text-sm">Are you sure you want to stop editing this user?<br>Your information will not be saved.</span>',
      '',
      'warning',
      true,
      2000
    )
    if (confirmed) {
      // show again the modal
      isTemporarilyHidden.value = false
    } else {
      isTemporarilyHidden.value = false
    }
  }
}

const errorNotif = ref(false)
const errorNotifMessage = ref('')

const lastNameValid = computed(
  () => (parsedUserData.value.last_name?.trim() ?? '') !== ''
)
const firstNameValid = computed(
  () => parsedUserData.value.first_name?.trim() !== ''
)
const middleNameValid = computed(
  () => parsedUserData.value.middle_name?.trim() !== ''
)

// Validation for flexben_category.id requirement
const flexbenCategoryValid = computed(() => {
  if (!editableUser.value || !editableUser.value.flexben_category) {
    return false
  }
  return (
    editableUser.value.flexben_category.id !== null &&
    editableUser.value.flexben_category.id !== undefined &&
    editableUser.value.flexben_category.id !== ''
  )
})

// const failedCriteria = computed(() => {
//   let failed = "Please input";
//   field

//   if (!lastNameValid.value) failed += " last name "
//   if (!firstNameValid.value) failed += " first name "

//   return failed;
// });

// const fieldsAreValid = computed(() => {
//   lastNameValid.value &&
//   firstNameValid.value &&
//   middleNameValid.value
// })

const handleDropdownChange = (
  arrayRef,
  newId,
  subkey,
  optionValue = 'id',
  optionLabel = 'description'
) => {
  const selectedObject = findElement({
    arrayRef: arrayRef,
    paramId: newId,
    targetId: optionValue,
    targetDesc: optionLabel,
  })

  // Check that the object we want to modify actually exists
  if (editableUser.value && editableUser.value[subkey]) {
    // The v-model has already updated the ID.
    // We only need to sync the description.
    editableUser.value[subkey].description = selectedObject.description
  } else if (editableUser.value) {
    // If the sub-object doesn't exist at all, create it.
    editableUser.value[subkey] = { ...selectedObject }
  }
}

const isFormDirty = computed(() => {
  if (!initialFormState.value) {
    return false // Form hasn't loaded yet
  }

  // When in edit mode, compare against the editable copy.
  // Otherwise, compare against the main data object.
  const currentData = isCurrentlyEditing.value
    ? editableUser.value
    : parsedUserData.value

  const dataHasChanged =
    JSON.stringify(currentData) !==
    JSON.stringify(initialFormState.value.parsedData)
  return dataHasChanged
})

const cancel = async () => {
  // If the form has no changes, just close it.
  if (!isFormDirty.value) {
    close()
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to stop editing this user?<br>Your information will not be saved.</span>',
    '',
    'warning',
    true,
    2000
  )
  if (confirmed) {
    isTemporarilyHidden.value = true
    close()
  } else {
    isTemporarilyHidden.value = false
  }
}

const testOutPermission = async () => {
  try {
    // Show confirmation modal
    const confirmed = await showModal(
      `<span class="font-semibold text-sm">Switch to ${parsedUserData.value?.first_name} ${parsedUserData.value?.last_name}'s session?</span>`,
      '<span class="text-xs">You will be able to test their permissions and experience. You can switch back to your original session anytime.</span>',
      'warning',
      true,
      3000
    )

    if (confirmed) {
      // authStore already declared above, ready to use anywhere in the form
      // new declaration of authStore is not necessary for session switching
      // so its safe to use the existing declaration

      // Switch to the user's session using the parsed user data
      const result = await authStore.switchToUserSession(parsedUserData.value)

      if (result.success) {
        // Show success message
        await showModal(
          '<span class="font-semibold text-sm">Session Switched Successfully!</span>',
          `<span class="text-xs">You are now viewing as ${result.message.split("'s session")[0]}. You can switch back anytime.</span>`,
          'success',
          false,
          3000
        )

        // Close the modal and trigger a component refresh instead of full page reload
        close()
      } else {
        // Show error message
        await showModal(
          '<span class="font-semibold text-sm">Failed to Switch Session</span>',
          `<span class="text-xs">${result.message}</span>`,
          'error',
          false,
          3000
        )
      }
    }
  } catch (error) {
    await showModal(
      '<span class="font-semibold text-sm">Error</span>',
      '<span class="text-xs">An unexpected error occurred while switching sessions.</span>',
      'error',
      false,
      3000
    )
  }
}

const isUserAdmin = ref(false)

onMounted(async () => {
  document.documentElement.style.overflow = 'hidden'
  // Fetch system-wide data once
  await sysStore.fetchEmployeeStatuses()
  await sysStore.fetchJobPositions()
  await sysStore.fetchJobGrades()
  await sysStore.fetchCivilStatuses()
  // This will populate the `flexbenCategory` ref with all categories.
  await flexbenCategoryStore.fetchFlexbenCategory()

  // Note: Refresh prevention is handled globally in App.vue

  // for identifying if user is admin
  try {
    // Check if user has user_id before proceeding
    if (!user.value?.user_id) {
      // Wait a bit for the user data to be loaded
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    const userStoreRes = await userStore.fetchUserById(user.value?.user_id)

    // Check if the response has the expected structure
    if (userStoreRes && userStoreRes.data) {
      isUserAdmin.value = userStoreRes.data.user.is_admin == '1' ? true : false
    } else {
      isUserAdmin.value = false
    }
  } catch (error) {
    isUserAdmin.value = false
    // If we get a 401 error and we're switching back to admin session,
    // use the auth store's user data instead
    if (error.response?.status === 401 && authStore.isLoggedIn) {
      isUserAdmin.value = authStore.isAdmin
    } else {
      isUserAdmin.value = false
    }
  }
})

onUnmounted(() => {
  // Restore body scrolling when the component is unmounted
  document.documentElement.style.overflow = ''
  // Note: Refresh prevention cleanup is handled globally in App.vue
})
</script>
<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 w-[864px] my-auto flex flex-col max-h-[90vh]"
    >
      <div class="flex-shrink-0">
        <div class="flex justify-between items-center mb-2">
          <div
            v-if="!isParsedUserDataLoading && parsedUserData"
            class="flex items-center"
          >
            <div id="profileImg">
              <div>
                <label
                  for="dropzone-file"
                  class="flex flex-col items-center justify-center relative"
                  :class="{
                    'cursor-pointer hover:opacity-80': isCurrentlyEditing,
                    'cursor-default pointer-events-none': !isCurrentlyEditing,
                  }"
                  @dragover.prevent
                  @dragleave.prevent
                  @drop.prevent="handleDrop"
                >
                  <div>
                    <img
                      class="w-[80px] h-[80px] object-cover border-2 border-gray-50 rounded-full dark:border-gray-50"
                      v-if="imagePreview && imagePreview.trim().length > 0"
                      :src="imagePreview"
                      alt="Image preview"
                    />
                    <!-- Name Initial -->
                    <div v-else class="relative">
                      <!-- If there's no profile pic -->
                      <div
                        class="flex items-center justify-center w-18 h-18 rounded-full bg-blue-100 text-3xl font-semibold"
                      >
                        {{ nameInitial }}
                      </div>
                    </div>
                    <svg
                      v-if="displayLastSynced === 'Not yet synced'"
                      class="absolute -bottom-0 -right-1 w-[27px] h-[27px]"
                      viewBox="0 0 27 27"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <circle cx="13.5" cy="13.5" r="13.5" fill="#F59E0B" />
                      <path
                        d="M19.125 13.5H7.875"
                        stroke="white"
                        stroke-width="2.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                    <svg
                      v-else
                      class="absolute -bottom-0 -right-1 w-[27px] h-[27px]"
                      viewBox="0 0 27 27"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <circle cx="13.5" cy="13.5" r="13.5" fill="#047857" />
                      <path
                        d="M6.93945 14.4355L10.6895 18.1855L20.0645 8.81055"
                        stroke="white"
                        stroke-width="2.25"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </div>
                </label>
                <input
                  id="dropzone-file"
                  type="file"
                  class="hidden"
                  accept="image/png, image/jpeg, image/gif"
                  @change="handleFileChange"
                />
              </div>
            </div>
            <div class="ml-4 flex flex-col">
              <h2 class="text-md font-semibold text-gray-900 dark:text-white">
                {{ parsedUserData.first_name }} {{ parsedUserData.last_name }}
              </h2>
              <p class="text-sm text-gray-500 dark:text-gray-400">
                {{ parsedUserData.email }}
              </p>
              <p class="text-sm text-gray-500 dark:text-gray-400">
                {{ displayLastSynced }}
              </p>
            </div>
          </div>
          <div v-else class="flex items-center mt-4">
            <svg
              class="w-10 h-10 me-3 text-gray-200 dark:text-gray-700"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                d="M10 0a10 10 0 1 0 10 10A10.011 10.011 0 0 0 10 0Zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 13a8.949 8.949 0 0 1-4.951-1.488A3.987 3.987 0 0 1 9 13h2a3.987 3.987 0 0 1 3.951 3.512A8.949 8.949 0 0 1 10 18Z"
              />
            </svg>
            <div>
              <div
                class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-32 mb-2"
              ></div>
              <div
                class="w-48 h-2 bg-gray-200 rounded-full dark:bg-gray-700"
              ></div>
            </div>
          </div>
          <span class="sr-only">Skeleton Loading...</span>

          <div
            v-if="!isParsedUserDataLoading && parsedUserData && !hideButtons"
            class="flex gap-2"
          >
            <AnimatedFormButton
              v-if="!isCurrentlyEditing && !hideButtons"
              :bgColor="'bg-gray-200'"
              :textColor="'text-black'"
              :hoverBgColor="'hover:bg-flexben-skyblue'"
              :hoverTextColor="'hover:text-white'"
              :label="'Edit User Details'"
              @click="enableEditing"
            />

            <AnimatedFormButton
              v-if="!isCurrentlyEditing && !hideButtons && isUserAdmin"
              :bgColor="'bg-green-700'"
              :textColor="'text-white'"
              :hoverBgColor="'hover:bg-green-600'"
              :hoverTextColor="'hover:text-white'"
              :label="'Test Out Permission'"
              @click="testOutPermission"
            />

            <AnimatedFormButton
              v-else-if="isCurrentlyEditing && !hideButtons"
              :bgColor="'bg-blue-50'"
              :textColor="'text-blue-500'"
              :hoverBgColor="'hover:bg-flexben-skyblue'"
              :hoverTextColor="'hover:text-white'"
              :label="'Edit User Details'"
              @click="enableEditing"
            />
          </div>
          <div v-else-if="!hideButtons" class="flex items-center mt-4">
            <div class="flex items-center">
              <div
                class="h-8 w-32 ms-2 bg-gray-300 rounded-full dark:bg-gray-600"
              ></div>
            </div>
          </div>
          <!-- <button @click="close" type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M6 18L18 6M6 6L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </button> -->
        </div>
      </div>
      <div
        v-if="!isParsedUserDataLoading && parsedUserData"
        class="flex-1 overflow-y-auto pr-4 pb-4"
      >
        <Tabs
          :tabItems="tabMenus"
          v-model="currentModalTabName"
          :generalTab="false"
        >
          <template #overview>
            <div>
              <div>
                <p class="text-gray-600 text-sm">Personal details</p>
                <!-- <ErrorOnelineDiv 
                      v-if="!fieldsAreValid" 
                      class="mt-4"
                      :content="failedCriteria"
                    /> -->
              </div>
              <div class="mt-3">
                <div class="flex gap-2">
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.last_name"
                    :fieldLabel="'Last name'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.first_name"
                    :fieldLabel="'First name'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    @blur="updateNameInitial(formModel.first_name)"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.middle_name"
                    :fieldLabel="'Middle name'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                </div>
                <div class="mt-3 flex items-center gap-2">
                  <DatePicker
                    class="flex-1"
                    v-model="formModel.birthdate"
                    label="Birthdate"
                    :disabled="!isCurrentlyEditing"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.gender.description"
                    :fieldLabel="'Gender'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Gender"
                    v-model="formModel.gender.id"
                    :isRequired="false"
                    @change="
                      (newId) => handleDropdownChange(genders, newId, 'gender')
                    "
                    :options="genders"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.civil_status.description"
                    :fieldLabel="'Civil Status'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <!-- the result of findElement uses id for it's object, so no need to specify optionValue='id' -->
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Civil Status"
                    v-model="formModel.civil_status.id"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          civilStatuses,
                          newId,
                          'civil_status'
                        )
                    "
                    :options="civilStatuses"
                    :optionLabel="'civil_status'"
                  />
                </div>
                <div class="mt-2 flex items-center gap-2">
                  <div class="flex w-[270px] gap-2">
                    <InputWithFloatingLabel
                      class="mt-2 flex-1"
                      v-model="formModel.employee_num"
                      :fieldLabel="'Employee number'"
                      :disabled="!isCurrentlyEditing"
                      autofocus
                    />
                    <InputWithFloatingLabel
                      class="mt-2 flex-1"
                      v-model="formModel.ipin"
                      :fieldLabel="'IPIN'"
                      :disabled="!isCurrentlyEditing"
                      autofocus
                    />
                  </div>
                  <InputWithFloatingLabel
                    class="mt-2 flex-1"
                    v-model="formModel.email"
                    :fieldLabel="'Company email'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="mt-2 flex-1"
                    v-model="formModel.username"
                    :fieldLabel="'Username'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                </div>
                <div
                  class="mt-2 flex items-center justify-center gap-2"
                  v-if="isUserAdmin"
                >
                  <CheckToggleAndLabel
                    class="flex-1"
                    v-model="formModel.is_locked"
                    :checkBox="true"
                    :labelDetail="'Lock Account'"
                    :disabled="!isCurrentlyEditing"
                  />
                  <PasswordInputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.password"
                    :fieldLabel="'Password'"
                    :fieldValidation="passwordValid"
                    :passwordsMismatch="passwordsMismatch"
                    :autocompleteString="'current-password'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <PasswordInputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.confirm_password"
                    :fieldLabel="'Confirm Password'"
                    :fieldValidation="confirmPasswordValid"
                    :passwordsMismatch="passwordsMismatch"
                    :autocompleteString="'current-confirm-password'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                </div>
              </div>
            </div>

            <div class="mt-3">
              <div>
                <p class="text-gray-600 text-sm">Employment details</p>
              </div>
              <div class="mt-4">
                <div class="flex gap-2">
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.job_position.description"
                    :fieldLabel="'Job title / position'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="mt-2 flex-1"
                    label="Job title / position"
                    v-model="formModel.job_position.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          jobPositions,
                          newId,
                          'job_position'
                        )
                    "
                    :options="jobPositions"
                    :optionLabel="'title'"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.flexben_category.description"
                    :fieldLabel="'Job Position Category'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1 mt-2"
                    label="Job Position Category"
                    v-model="formModel.flexben_category.id"
                    :isRequired="true"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          activeFlexbenCategories,
                          newId,
                          'flexben_category',
                          'flexben_category_id'
                        )
                    "
                    :options="activeFlexbenCategories"
                    :optionValue="'flexben_category_id'"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.employee_status.description"
                    :fieldLabel="'Employee Status'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="mt-2 flex-1"
                    label="Employee Status"
                    v-model="formModel.employee_status.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          employeeStatuses,
                          newId,
                          'employee_status'
                        )
                    "
                    :options="employeeStatuses"
                  />
                </div>
                <div class="mt-2 flex items-center gap-2">
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.job_grade.description"
                    :fieldLabel="'Job Grade'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="mt-2 flex-1"
                    label="Job Grade"
                    v-model="formModel.job_grade.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(jobGrades, newId, 'job_grade')
                    "
                    :options="jobGrades"
                  />
                  <InputWithFloatingLabel
                    class="mt-2 flex-1"
                    v-model="formModel.salary"
                    :fieldLabel="'Basic income'"
                    :isCurrency="true"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="mt-2 flex-1"
                    v-model="formModel.cost_center"
                    :fieldLabel="'Cost center'"
                    :disabled="!isCurrentlyEditing"
                    :isRequired="false"
                    autofocus
                  />
                </div>
                <div class="mt-2 flex items-center gap-2">
                  <CheckToggleAndLabel
                    class="w-full"
                    v-model="formModel.is_active"
                    :checkBox="true"
                    :labelDetail="'Active FlexBen user'"
                    :disabled="!isCurrentlyEditing"
                  />
                  <CheckToggleAndLabel
                    class="w-full"
                    v-model="formModel.flexible_benefits_meal_allowance"
                    :toggle="true"
                    :labelDetail="'Flexible Benefits Exempt Meal Allowance'"
                    :disabled="!isCurrentlyEditing"
                  />
                </div>
                <div class="flex items-center gap-2 mt-3">
                  <LongInputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.user_groups"
                    :fieldLabel="'User group'"
                    :disabled="true"
                    autofocus
                  />
                  <!-- <DropdownSelect 
                        v-if="isCurrentlyEditing"  
                        class="flex-1" 
                        label="User group"
                        v-model="formModel.user_group.id" 
                        @change="(newId) => handleDropdownChange(userGroups, newId, 'user_group', 'user_group_id', 'group_name')" 
                        :options="userGroups" 
                        :optionValue="'user_group_id'" 
                        :optionLabel="'group_name'"
                      /> -->
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.coverage_type.description"
                    :fieldLabel="'Coverage type'"
                    :disabled="!isCurrentlyEditing"
                    :isRequired="false"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Coverage type"
                    :isRequired="false"
                    v-model="formModel.coverage_type.id"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          coverageTypes,
                          newId,
                          'coverage_type'
                        )
                    "
                    :options="coverageTypes"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.flexible_benefits_reference.description"
                    :fieldLabel="'Flex benefits reference'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Flex benefits reference"
                    v-model="formModel.flexible_benefits_reference.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          flexbenReferences,
                          newId,
                          'flexible_benefits_reference'
                        )
                    "
                    :options="flexbenReferences"
                  />
                </div>
              </div>
            </div>
          </template>

          <template #personal>
            <div>
              <div>
                <p class="text-gray-600 text-sm">Personal details</p>
              </div>
              <div class="mt-5">
                <div class="flex gap-2">
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.last_name"
                    :fieldLabel="'Last name'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.first_name"
                    :fieldLabel="'First name'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.middle_name"
                    :fieldLabel="'Middle name'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                </div>
                <div class="mt-3 flex items-center gap-2">
                  <DatePicker
                    class="flex-1"
                    v-model="formModel.birthdate"
                    label="Birthdate"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.gender.description"
                    :fieldLabel="'Gender'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Gender"
                    v-model="formModel.gender.id"
                    :isRequired="false"
                    @change="
                      (newId) => handleDropdownChange(genders, newId, 'gender')
                    "
                    :options="genders"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.civil_status.description"
                    :fieldLabel="'Civil Status'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <!-- the result of findElement uses id for it's object, so no need to specify optionValue='id' -->
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Civil Status"
                    v-model="formModel.civil_status.id"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          civilStatuses,
                          newId,
                          'civil_status'
                        )
                    "
                    :options="civilStatuses"
                    :optionLabel="'civil_status'"
                  />
                </div>
                <div class="mt-3 flex items-center gap-2">
                  <div class="flex w-[265px] gap-2">
                    <InputWithFloatingLabel
                      class="flex-1"
                      v-model="formModel.employee_num"
                      :fieldLabel="'Employee number'"
                      :disabled="!isCurrentlyEditing"
                      autofocus
                    />
                    <InputWithFloatingLabel
                      class="flex-1"
                      v-model="formModel.ipin"
                      :fieldLabel="'IPIN'"
                      :disabled="!isCurrentlyEditing"
                      autofocus
                    />
                  </div>
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.email"
                    :fieldLabel="'Company email'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.username"
                    :fieldLabel="'Username'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                </div>
              </div>
            </div>
          </template>

          <template #employment>
            <div class="mt-3">
              <div>
                <p class="text-gray-600 text-sm">Employment details</p>
              </div>
              <div class="mt-4">
                <div class="flex gap-2">
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.job_position.description"
                    :fieldLabel="'Job title / position'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="mt-2 flex-1"
                    label="Job title / position"
                    v-model="formModel.job_position.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          jobPositions,
                          newId,
                          'job_position'
                        )
                    "
                    :options="jobPositions"
                    :optionLabel="'title'"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.flexben_category.description"
                    :fieldLabel="'Job Position Category'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1 mt-2"
                    label="Job Position Category"
                    v-model="formModel.flexben_category.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          activeFlexbenCategories,
                          newId,
                          'flexben_category'
                        )
                    "
                    :options="activeFlexbenCategories"
                    :optionValue="'flexben_category_id'"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.employee_status.description"
                    :fieldLabel="'Employee Status'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="mt-2 flex-1"
                    label="Employee Status"
                    v-model="formModel.employee_status.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          employeeStatuses,
                          newId,
                          'employee_status'
                        )
                    "
                    :options="employeeStatuses"
                  />
                </div>
                <div class="mt-2 flex items-center gap-2">
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="mt-2 flex-1"
                    v-model="formModel.job_grade.description"
                    :fieldLabel="'Job Grade'"
                    :isRequired="false"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="mt-2 flex-1"
                    label="Job Grade"
                    :isRequired="false"
                    v-model="formModel.job_grade.id"
                    @change="
                      (newId) =>
                        handleDropdownChange(jobGrades, newId, 'job_grade')
                    "
                    :options="jobGrades"
                  />
                  <InputWithFloatingLabel
                    class="mt-2 flex-1"
                    v-model="formModel.salary"
                    :fieldLabel="'Basic income'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <InputWithFloatingLabel
                    class="mt-2 flex-1"
                    v-model="formModel.cost_center"
                    :fieldLabel="'Cost center'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                </div>
                <div class="mt-2 flex items-center gap-2">
                  <CheckToggleAndLabel
                    class="w-full"
                    v-model="formModel.is_active"
                    :checkBox="true"
                    :labelDetail="'Active FlexBen user'"
                    :disabled="!isCurrentlyEditing"
                  />
                  <CheckToggleAndLabel
                    class="w-full"
                    v-model="formModel.flexible_benefits_meal_allowance"
                    :toggle="true"
                    :labelDetail="'Flexible Benefits Exempt Meal Allowance'"
                    :disabled="!isCurrentlyEditing"
                  />
                </div>
                <div class="flex items-center gap-2 mt-3">
                  <LongInputWithFloatingLabel
                    class="flex-1"
                    v-model="formModel.user_groups"
                    :fieldLabel="'User group'"
                    :disabled="true"
                    autofocus
                  />
                  <!-- <DropdownSelect 
                        v-if="isCurrentlyEditing" 
                        class="flex-1" 
                        label="User group" 
                        v-model="formModel.user_group.id" 
                        @change="(newId) => handleDropdownChange(userGroups, newId, 'user_group', 'user_group_id', 'group_name')"
                        :options="userGroups" 
                        :optionValue="'user_group_id'" 
                        :optionLabel="'group_name'"
                      /> -->
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.coverage_type.description"
                    :fieldLabel="'Coverage type'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Coverage type"
                    v-model="formModel.coverage_type.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          coverageTypes,
                          newId,
                          'coverage_type'
                        )
                    "
                    :options="coverageTypes"
                  />
                  <InputWithFloatingLabel
                    v-if="!isCurrentlyEditing"
                    class="flex-1"
                    v-model="formModel.flexible_benefits_reference.description"
                    :fieldLabel="'Flex benefits reference'"
                    :disabled="!isCurrentlyEditing"
                    autofocus
                  />
                  <DropdownSelect
                    v-if="isCurrentlyEditing"
                    class="flex-1"
                    label="Flex benefits reference"
                    v-model="formModel.flexible_benefits_reference.id"
                    :isRequired="false"
                    @change="
                      (newId) =>
                        handleDropdownChange(
                          flexbenReferences,
                          newId,
                          'flexible_benefits_reference'
                        )
                    "
                    :options="flexbenReferences"
                  />
                </div>
              </div>
            </div>
          </template>
        </Tabs>
      </div>

      <div v-else class="text-center p-8">
        <ComponentsGroupSkeletonLoader />
      </div>

      <div id="buttons-group" class="flex-shrink-0 pt-4 mt-auto">
        <div
          v-if="!isParsedUserDataLoading && parsedUserData"
          class="flex gap-2 justify-end"
        >
          <!-- Show all buttons when hideButtons is false -->
          <template v-if="!hideButtons">
            <AnimatedFormButton
              v-if="isCurrentlyEditing"
              :bgColor="'bg-transparent'"
              :label="'Cancel'"
              :textColor="'text-gray-600'"
              @click="cancel"
            />
            <AnimatedFormButton
              v-if="!isCurrentlyEditing"
              :bgColor="'bg-transparent'"
              :textColor="'text-gray-600'"
              @click="close"
            >
              {{ afterInsert ? 'Close' : 'Done viewing' }}
            </AnimatedFormButton>
            <AnimatedFormButton
              v-if="!isCurrentlyEditing"
              :bgColor="'bg-blue-500'"
              :textColor="'text-white'"
              :label="'Sync with PATHS'"
              :disabled="isCurrentlyEditing"
              @click="handleSync"
            />
            <AnimatedFormButton
              v-if="isCurrentlyEditing"
              class=""
              :bgColor="'bg-blue-500'"
              :textColor="'text-white'"
              :label="'Update'"
              @click="handleUpdateUser"
            />
          </template>
          <!-- Show only close button when hideButtons is true -->
          <template v-else>
            <AnimatedFormButton
              :bgColor="'bg-transparent'"
              :textColor="'text-gray-600'"
              @click="close"
            >
              Close
            </AnimatedFormButton>
          </template>
        </div>
        <div v-else class="mt-4">
          <div class="relative">
            <div class="absolute right-2 bottom-0 flex">
              <div
                class="h-8 w-32 bg-gray-200 rounded-md dark:bg-gray-600"
              ></div>
              <div
                class="h-8 w-32 ml-2 bg-gray-300 rounded-md dark:bg-gray-600"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <div
        v-if="userStore.isBatchSyncLoading"
        class="absolute inset-0 z-50 flex flex-col items-center justify-center rounded-lg bg-white/80 dark:bg-gray-700/80"
      >
        <div class="w-3/4 text-center">
          <p class="mb-2 font-semibold text-gray-700 dark:text-gray-200">
            Syncing data, please wait...
          </p>

          <div class="w-full rounded-full bg-gray-200 dark:bg-gray-600">
            <div
              class="rounded-full bg-blue-600 p-0.5 text-center text-xs font-medium leading-none text-blue-100"
              :style="{ width: syncProgress + '%' }"
            >
              {{ syncProgress }}%
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="flex items-center justify-center p-16">
      <LogoProcessStats
        :processText="'Waiting for confirmation'"
        :screenReaderText="'Pam Redirect'"
      />
    </div>
  </div>
</template>
