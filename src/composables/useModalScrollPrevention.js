import { onMounted, onUnmounted } from 'vue'

/**
 * Composable to prevent background scrolling when modals are open
 * This fixes the issue where the page shifts when modals open/close
 * due to the scrollbar disappearing/appearing
 */
export function useModalScrollPrevention() {
  let scrollPosition = 0
  let preventScrollHandler = null

  onMounted(() => {
    // Store current scroll position
    scrollPosition = window.pageYOffset || document.documentElement.scrollTop

    // Prevent background scrolling when modal is open
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'

    // Fix the page at current scroll position
    document.body.style.position = 'fixed'
    document.body.style.top = `-${scrollPosition}px`
    document.body.style.width = '100%'

    // Prevent scroll with touch events (mobile)
    preventScrollHandler = (e) => {
      // Allow scrolling within the modal content
      const target = e.target
      const modal = target.closest('[data-modal-content]')

      if (!modal) {
        e.preventDefault()
      }
    }

    // Add event listeners to prevent scrolling
    document.addEventListener('touchmove', preventScrollHandler, {
      passive: false,
    })
    document.addEventListener('wheel', preventScrollHandler, { passive: false })

    // Prevent keyboard scrolling
    const preventKeyboardScroll = (e) => {
      const scrollKeys = [32, 33, 34, 35, 36, 37, 38, 39, 40] // Space, Page Up/Down, Home, End, Arrow keys

      // Allow spacebar and arrow keys when typing in input fields
      const target = e.target
      const isInputField =
        target.tagName == 'INPUT' ||
        target.tagName == 'TEXTAREA' ||
        target.contentEditable === 'true'

      if (scrollKeys.includes(e.keyCode)) {
        // Allow spacebar (32) in input fields, prevent other scroll keys
        if (e.keyCode === 32 && isInputField) {
          return // Allow spacebar in input fields
        }
        // Prevent all other scroll keys
        e.preventDefault()
      }
    }

    document.addEventListener('keydown', preventKeyboardScroll)
  })

  onUnmounted(() => {
    // Restore background scrolling when modal is closed
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''
    document.body.style.position = ''
    document.body.style.top = ''
    document.body.style.width = ''

    // Remove event listeners
    if (preventScrollHandler) {
      document.removeEventListener('touchmove', preventScrollHandler)
      document.removeEventListener('wheel', preventScrollHandler)
    }

    // Remove keyboard scroll prevention
    const preventKeyboardScroll = (e) => {
      const scrollKeys = [32, 33, 34, 35, 36, 37, 38, 39, 40]

      // Allow spacebar and arrow keys when typing in input fields
      const target = e.target
      const isInputField =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.contentEditable === 'true'

      if (scrollKeys.includes(e.keyCode)) {
        // Allow spacebar (32) in input fields, prevent other scroll keys
        if (e.keyCode === 32 && isInputField) {
          return // Allow spacebar in input fields
        }
        // Prevent all other scroll keys
        e.preventDefault()
      }
    }
    document.removeEventListener('keydown', preventKeyboardScroll)

    // Restore scroll position
    window.scrollTo(0, scrollPosition)
  })
}
