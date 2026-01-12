/*
 * useModal.js - composable core function of Modal UI reusable component
 * Made stoic by Lan Nachor 😹
 * July. 23, 2025
 * Nov. 21, 2025 - Add allowing of custom button labels
 * Nov. 24, 2025 - Add allowing of disabling of close button
 */
import { reactive } from 'vue'

const raModal = reactive({
  show: false,
  modalText: '',
  modalMiscText: '',
  type: 'error',
  confirmation: false,
  buttonLabels: ['Cancel', 'Yes, proceed'], // [cancelLabel, confirmLabel]
  disableCloseButton: false,
})

let resolver = null
let autoCloseTimer = null // Keep track of the timer

// Internal function to handle closing and cleanup
function closeModal(resolutionValue) {
  raModal.show = false
  document.body.style.overflow = ''

  // Clear any existing auto-close timer to prevent conflicts
  if (autoCloseTimer) {
    clearTimeout(autoCloseTimer)
    autoCloseTimer = null
  }

  resolver?.(resolutionValue)
  resolver = null
}

function showModal(
  message = '',
  miscMessage = '',
  type = '',
  confirmation = false,
  autoCloseDelay = null,
  buttonLabels = null, // [cancelLabel, confirmLabel]
  disableCloseButton = false
) {
  raModal.modalText = message
  raModal.modalMiscText = miscMessage
  raModal.type = type
  raModal.confirmation = confirmation // Set the confirmation flag
  raModal.disableCloseButton = disableCloseButton
  // Set custom button labels if provided, otherwise use defaults
  if (
    buttonLabels &&
    Array.isArray(buttonLabels) &&
    buttonLabels.length === 2
  ) {
    raModal.buttonLabels = buttonLabels
  } else {
    raModal.buttonLabels = ['Cancel', 'Yes, proceed'] // Reset to defaults
  }
  raModal.show = true

  // Disable scrolling when the modal is open
  document.body.style.overflow = 'hidden'

  // Temporarily disabled due to client doesn't want the automatic closing feature
  // 🔹 Automatically close if NOT a confirmation modal
  // if (!confirmation) {
  //   autoCloseTimer = setTimeout(
  //     () => {
  //       closeModal(true); // resolve with `true` by default
  //     },
  //     typeof autoCloseDelay === "number"
  //       ? autoCloseDelay
  //       : 0
  //   ); // default = 2000ms
  // }

  // Focus on the modal (optional for better accessibility)
  const modalElement = document.getElementById('popup-modal')
  modalElement?.focus()

  return new Promise((resolve) => {
    resolver = resolve
  })
}

function confirm() {
  closeModal(true)
}

function cancel() {
  closeModal(false) // Resolve with `false` for cancellation
}

export function useModal() {
  return {
    raModal,
    showModal,
  }
}

export { confirm, cancel }
