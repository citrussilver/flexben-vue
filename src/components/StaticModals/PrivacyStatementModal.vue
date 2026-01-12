<script setup>
import { ref, watch, nextTick } from 'vue'
import { storeToRefs } from 'pinia'

const isOpen = ref(false)
const isButtonDisabled = ref(true)
const scrollContainer = ref(null)

// Refs to control the visibility of the fade overlays
const showTopFade = ref(false)
const showBottomFade = ref(true)

import { useProfileStore } from '@/stores/profileStore'
const profileStore = useProfileStore()

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()
const { oLogin } = storeToRefs(authStore)

const PRIVACY_STATEMENT_SEEN_KEY = 'privacy_statement_seen'

const open = () => {
  isOpen.value = true
}
const close = () => {
  isOpen.value = false
}
// NOTE: this should always COME AFTER the open and close declaration
defineExpose({ open, close })

const handleScroll = () => {
  const el = scrollContainer.value
  if (!el) return

  // Check scroll position to toggle fades
  showTopFade.value = el.scrollTop > 0

  // Enable the button if the user has scrolled to the bottom (with a 5px buffer for precision)
  const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 5
  showBottomFade.value = !atBottom

  if (atBottom) {
    isButtonDisabled.value = false
  }
}

// Watch for the modal opening
watch(isOpen, async (isNowOpen) => {
  if (isNowOpen) {
    // Prevent background scrolling
    document.body.style.overflow = 'hidden'

    // Reset button and fade states
    isButtonDisabled.value = true
    showTopFade.value = false

    // Wait for the DOM to be ready
    await nextTick()

    // Enable button immediately if content is not scrollable
    // Set initial state for button and bottom fade
    const el = scrollContainer.value
    if (el) {
      if (el.scrollHeight <= el.clientHeight) {
        // Content is not scrollable
        isButtonDisabled.value = false
        showBottomFade.value = false
      } else {
        // Content is scrollable
        showBottomFade.value = true
      }
    }
  } else {
    // Restore background scrolling when modal closes
    document.body.style.overflow = ''
  }
})

const handleAgree = async () => {
  // Check if oLogin has user_id before proceeding
  if (!oLogin.value?.user_id) {
    return
  }

  const payload = {
    user_id: oLogin.value.user_id,
  }

  const res = await profileStore.updateIsNewUser(payload)

  if (res.success) {
    // Mark privacy statement as seen in sessionStorage
    sessionStorage.setItem(PRIVACY_STATEMENT_SEEN_KEY, 'true')
    // Also set a flag to indicate it is already handled in this session
    // Prevents the modal from showing again when navigating back to the enrollment form
    sessionStorage.setItem('privacy_statement_handled_in_session', 'true')
    close()
  }
}
</script>
<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-80 flex items-center justify-center bg-black/60 backdrop-blur"
  >
    <div
      class="flex flex-col bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[85vh] mx-4"
    >
      <div class="flex-shrink-0 p-6 dark:border-gray-700">
        <div class="flex justify-between items-center">
          <div class="flex flex-col">
            <h2 class="text-sm font-semibold text-gray-900 dark:text-white">
              Privacy Statement
            </h2>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Last updated: December 12, 2023
            </p>
          </div>
          <!-- <button
            @click="close"
            type="button"
            class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6 18L18 6M6 6L18 18"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button> -->
        </div>
      </div>

      <div
        ref="scrollContainer"
        @scroll="handleScroll"
        class="relative flex-grow overflow-y-auto overscroll-contain"
      >
        <div class="px-6 py-4">
          <div
            class="prose prose-sm dark:prose-invert max-w-none text-gray-600 dark:text-gray-300 space-y-4"
          >
            <p class="text-sm">
              Thank you for visiting FlexBen. We value your privacy and are
              dedicated to securing your personal information. The purpose of
              this Privacy Statement is to describe our methods for collecting,
              using, and disclosing information about you.
            </p>

            <ol
              class="space-y-4 list-decimal list-inside marker:text-gray-800 marker:dark:text-gray-100 marker:font-semibold"
            >
              <li class="text-sm">
                <strong
                  class="text-sm font-semibold text-gray-800 dark:text-gray-100"
                  >Information We Collect</strong
                >
                <p class="text-sm mt-1">
                  We may collect various types of information, including:
                </p>
                <ul class="text-sm list-disc list-inside mt-2 space-y-1 pl-4">
                  <li>
                    Personal Information: Name, email address, contact
                    information, etc.
                  </li>
                  <li>
                    Usage Information: Browsing history, device information, IP
                    address, etc.
                  </li>
                  <li>
                    Cookies and Tracking Technologies: We use cookies and
                    similar technologies to enhance your experience.
                  </li>
                </ul>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm font-semibold text-gray-800 dark:text-gray-100"
                  >How We Use Your Information</strong
                >
                <p class="text-sm mt-1">
                  We use the collected information for the following purposes:
                </p>
                <ul class="text-sm list-disc list-inside mt-2 space-y-1 pl-4">
                  <li class="text-sm">Provide and improve our services</li>
                  <li class="text-sm">
                    Customize and personalize your experience
                  </li>
                  <li class="text-sm">
                    Communicate with you about our products and services
                  </li>
                  <li class="text-sm">Analyze and monitor usage patterns</li>
                </ul>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm font-semibold text-gray-800 dark:text-gray-100"
                  >Information Sharing</strong
                >
                <p class="text-sm mt-1">
                  Your information is never sold, traded, or transferred to
                  third parties without your consent. However, we may share
                  information with trusted service providers who assist us in
                  operating our website, conducting our business, or servicing
                  you.
                </p>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm ffont-semibold text-gray-800 dark:text-gray-100"
                  >Security</strong
                >
                <p class="text-sm fmt-1">
                  Our goal is to protect your information by implementing
                  security measures. However, no data transmission or storage
                  system is guaranteed to be 100% secure.
                </p>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm ffont-semibold text-gray-800 dark:text-gray-100"
                  >Your Choices</strong
                >
                <p class="text-sm mt-1">You have the right to:</p>
                <ul class="list-disc list-inside mt-2 space-y-1 pl-4">
                  <li class="text-sm">Opt-out of promotional communications</li>
                  <li class="text-sm">
                    Access, correct, or delete your personal information
                  </li>
                  <li class="text-sm">
                    Disable cookies in your browser settings
                  </li>
                </ul>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm font-semibold text-gray-800 dark:text-gray-100"
                  >Third-Party Links</strong
                >
                <p class="text-sm mt-1">
                  Our website may contain links to third-party websites. We are
                  not responsible for the privacy practices of these websites.
                  Before providing any personal information, it is important to
                  review the privacy policies of third- party sites.
                </p>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm font-semibold text-gray-800 dark:text-gray-100"
                  >Children's Privacy</strong
                >
                <p class="text-sm mt-1">
                  Our services are not intended for individuals under the age of
                  13. We do not knowingly collect personal information from
                  children.
                </p>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm font-semibold text-gray-800 dark:text-gray-100"
                  >Changes to this Privacy Statement</strong
                >
                <p class="text-sm mt-1">
                  We reserve the right to update this Privacy Statement at any
                  time. We will notify you of any changes by posting the new
                  Privacy Statement on this page.
                </p>
              </li>

              <li class="text-sm">
                <strong
                  class="text-sm font-semibold text-gray-800 dark:text-gray-100"
                  >Contact Us</strong
                >
                <p class="text-sm mt-1">
                  If you have any questions about this Privacy Statement or our
                  practices, please contact us at
                  <a
                    href="mailto:prople.quality@propleinc.com"
                    class="text-blue-600 hover:underline"
                    >prople.quality@propleinc.com</a
                  >.
                </p>
              </li>
            </ol>

            <p class="!text-sm !mt-6">
              By using our website, you acknowledge and agree to the terms of
              this Privacy Statement.
            </p>
          </div>
        </div>

        <div
          :class="[
            'sticky inset-x-0 top-0 h-16 bg-gradient-to-b from-white dark:from-gray-800 pointer-events-none transition-opacity duration-300 -mb-16',
            showTopFade ? 'opacity-100' : 'opacity-0',
          ]"
        ></div>

        <div
          :class="[
            'sticky inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white dark:from-gray-800 pointer-events-none transition-opacity duration-300',
            showBottomFade ? 'opacity-100' : 'opacity-0',
          ]"
        ></div>
      </div>

      <div
        class="flex-shrink-0 flex justify-end p-6 border-t border-gray-200 dark:border-gray-700"
      >
        <button
          @click="handleAgree"
          :disabled="isButtonDisabled"
          :class="[
            'py-3 px-4 rounded-lg font-semibold text-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-800',
            {
              'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500':
                !isButtonDisabled,
              'bg-gray-300 dark:bg-gray-600 cursor-not-allowed':
                isButtonDisabled,
            },
          ]"
        >
          Agree and Continue
        </button>
      </div>
    </div>
  </div>
</template>
