<script setup>
import { ref, provide, reactive, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from '@/composables/useToast.js'
import { useRoute } from 'vue-router'
import { useModal } from '@/composables/useModal.js'
import { useAuthStore } from '@/stores/authStore.js'
import { useLayoutStore } from '@/stores/layoutStore.js'
import Toast from '@/flowbite/Toast.vue'
import Modal from '@/flowbite/Modal.vue'
import ChangePasswordModal from '@/components/ChangePassModal/ChangePasswordModal.vue'
import PrivacyStatementModal from '@/components/StaticModals/PrivacyStatementModal.vue'
import FlexbenNavbar from '@/components/FlexbenNavbar.vue'
import FlexbenSidebar from '@/components/FlexbenSidebar.vue'

import SyncFromPathsModal from '@/components/FormModals/UserInfo/SyncFromPathsModal.vue'
import BatchSyncProgressModal from '@/components/Global/BatchSyncProgressModal.vue'
import SessionExpiryWarning from '@/components/SessionExpiryWarning.vue'

const { raToast, displayToast, toastWrapperClasses } = useToast()
const { raModal } = useModal()

const changePasswordModal = ref(null)

const route = useRoute()
const authStore = useAuthStore()
const { isFirstLogin } = storeToRefs(authStore)
const layoutStore = useLayoutStore()

//  logic to decide when to show the main application layout (navbar and sidebar).
const showAppShell = computed(() => {
  if (!authStore.isLoggedIn) {
    return false
  }

  // List of route names that should NOT show the navbar and sidebar
  const publicRoutes = [
    'change-password',
    'reset-link-expired',
    'forgot-password-redirect',
  ]
  return !publicRoutes.includes(route.name)
})

const contentMarginClass = computed(() => {
  if (!showAppShell.value || layoutStore.isMobile) return 'ml-0'
  return layoutStore.isSidebarCollapsed ? 'ml-[80px]' : 'ml-[160px]'
})

const openChangePasswordModal = () => {
  changePasswordModal.value.open()
}

// provide('openChangePassword', openChangePasswordModal)

const privacyStateModal = ref(null)

const PRIVACY_STATEMENT_SEEN_KEY = 'privacy_statement_seen'

const openPrivacyStatementModal = () => {
  // Check if privacy statement has already been seen in this session
  const hasSeenPrivacyStatement = sessionStorage.getItem(
    PRIVACY_STATEMENT_SEEN_KEY
  )

  // console.log('>> hasSeenPrivacyStatement:', hasSeenPrivacyStatement)

  // Check if it's already handled the privacy statement in this session
  const PRIVACY_HANDLED_FLAG = 'privacy_statement_handled_in_session'
  const alreadyHandled = sessionStorage.getItem(PRIVACY_HANDLED_FLAG) === 'true'

  // Force open on first login, or if not seen in this session
  // But don't open if it's already handled it in this session

  const shouldOpen =
    (isFirstLogin.value || !hasSeenPrivacyStatement) && !alreadyHandled

  if (shouldOpen) {
    if (privacyStateModal.value) {
      // console.log('>> Opening privacy statement modal')
      privacyStateModal.value.open()
    } else {
      console.error(
        '>> privacyStateModal.value is null! Modal ref not initialized'
      )
      // Retry after a short delay if modal ref is not ready
      setTimeout(() => {
        if (privacyStateModal.value) {
          // console.log('>> Retrying: Opening privacy statement modal')
          privacyStateModal.value.open()
        } else {
          // console.error('>> Modal ref still not initialized after retry')
        }
      }, 200)
    }
  } else {
    // console.log('>> Privacy statement already seen and not first login, skipping modal')
  }
}

provide('openPrivacyStatement', openPrivacyStatementModal)

const syncFromPathsModal = ref(null)

const openSyncFromPathsModal = () => {
  syncFromPathsModal.value.open()
}

provide('openSyncToPaths', openSyncFromPathsModal)
</script>

<template>
  <div>
    <FlexbenNavbar v-if="showAppShell" />
    <FlexbenSidebar v-if="showAppShell" />
    <!-- Backdrop for mobile -->
    <div
      v-if="layoutStore.isMobile && layoutStore.isMobileSidebarOpen"
      class="fixed inset-0 backdrop-blur-xs bg-black/30 z-30 transition-opacity duration-300 ease-in-out"
      @click="layoutStore.isMobileSidebarOpen = false"
    ></div>

    <!-- Toast mountpoint -->
    <div :class="toastWrapperClasses" v-if="displayToast" class="z-[100]">
      <Toast
        :toastMessage="raToast.toastText"
        :toastSubMessage="raToast.toastSubtext"
        :toastType="raToast.toastType"
        :toastClass="raToast.toastClass"
      />
    </div>

    <!-- Modal mountpoint here -->
    <transition name="fade">
      <div
        v-if="raModal.show"
        id="your-modal-id"
        tabindex="-1"
        class="fixed top-0 left-0 right-0 z-50 flex items-center justify-center w-full p-4 overflow-x-hidden overflow-y-auto md:inset-0 h-screen max-h-full bg-black/50"
      >
        <Modal />
      </div>
    </transition>
    <ChangePasswordModal ref="changePasswordModal" />
    <PrivacyStatementModal ref="privacyStateModal" />

    <!-- Background Waves Container -->
    <div
      v-if="showAppShell"
      :class="[
        'fixed bottom-0 left-0 right-0 -z-10 overflow-hidden',
        contentMarginClass,
      ]"
    >
      <svg
        class="w-full h-auto"
        viewBox="0 0 1440 323"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g clip-path="url(#clip0_829_534856)">
          <path
            opacity="0.05"
            fill-rule="evenodd"
            clip-rule="evenodd"
            d="M-400.207 645.152L-322.298 527.212C-244.39 409.272 -88.5744 173.391 115.258 99.3812C319.089 25.3709 570.937 113.23 815.398 176.187C1059.86 239.144 1296.93 277.197 1508.15 228.09C1719.37 178.983 1904.73 42.7146 1997.42 -25.4194L2090.1 -93.5534L2156.58 130.574L2052.82 161.354C1949.06 192.133 1741.53 253.692 1534.01 315.25C1326.48 376.809 1118.96 438.368 911.43 499.927C703.904 561.486 496.379 623.044 288.853 684.603C81.3279 746.162 -126.198 807.721 -229.96 838.5L-333.723 869.279L-400.207 645.152Z"
            fill="#1A3E5C"
          />
          <path
            opacity="0.05"
            fill-rule="evenodd"
            clip-rule="evenodd"
            d="M-434.765 707.128L-356.857 589.188C-278.949 471.248 -123.133 235.368 80.699 161.358C284.531 87.3474 536.379 175.207 780.839 238.164C1025.3 301.12 1262.37 339.174 1473.59 290.066C1684.81 240.959 1870.18 104.691 1962.86 36.5572L2055.54 -31.5768L2122.02 192.551L2018.26 223.33C1914.5 254.11 1706.97 315.668 1499.45 377.227C1291.92 438.786 1084.4 500.345 876.871 561.903C669.346 623.462 461.82 685.021 254.295 746.58C46.7693 808.138 -160.756 869.697 -264.519 900.477L-368.282 931.256L-434.765 707.128Z"
            fill="#1A3E5C"
          />
          <path
            opacity="0.05"
            fill-rule="evenodd"
            clip-rule="evenodd"
            d="M-464.722 775.707L-386.814 657.766C-308.906 539.826 -153.09 303.946 50.7419 229.936C254.574 155.926 506.422 243.785 750.882 306.742C995.343 369.698 1232.42 407.752 1443.64 358.644C1654.85 309.537 1840.22 173.269 1932.9 105.135L2025.58 37.0013L2092.07 261.129L1988.3 291.908C1884.54 322.688 1677.02 384.246 1469.49 445.805C1261.96 507.364 1054.44 568.923 846.914 630.481C639.389 692.04 431.863 753.599 224.338 815.158C16.8123 876.717 -190.713 938.275 -294.476 969.055L-398.239 999.834L-464.722 775.707Z"
            fill="#1A3E5C"
          />
        </g>
        <defs>
          <clipPath id="clip0_829_534856">
            <rect width="1440" height="323" fill="white" />
          </clipPath>
        </defs>
      </svg>
    </div>

    <!-- Main Content Area -->
    <div
      :class="[
        'relative transition-all duration-300 ease-in-out min-h-screen',
        contentMarginClass,
      ]"
      class="dark:bg-gray-900"
    >
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </div>
    <SyncFromPathsModal ref="syncFromPathsModal" />
    <BatchSyncProgressModal />
    <SessionExpiryWarning v-if="showAppShell" />
  </div>
</template>
<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 150ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
