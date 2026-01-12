<script setup>
import { ref, reactive, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { useToast } from '@/composables/useToast'
import { useModules } from '@/composables/useModules.js'

const { handleShowToast } = useToast()
const { loadModules } = useModules()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { userPermittedMenus } = storeToRefs(sysStore)

const store = useAuthStore()
const router = useRouter()

const form = reactive({
  email: '',
  password: '',
  isPam: 0,
})

const handleProceedLogin = async () => {
  const res = await store.handleLogin(form)

  if (res.status == 200) {
    // Load modules after successful login
    await loadModules()

    handleShowToast('Sign-in from paths successful!', '', 'success', 2000, '')

    await router.push({ name: userPermittedMenus.value[0].path })
    // Force full page reload after navigation
    window.location.reload()
  } else if (res.status == 401) {
    // showError(res.messages.error)
    handleShowToast(res.messages.error, 'error')
  }
}

const parsePamLogin = () => {
  // Since pam uses 'username', treat it as the 'email' for now
  // until database column name for this changes
  form.email = store.pamUser.username ? store.pamUser.username : ''
  form.password = store.pamUser.password
  form.isPam = store.pamUser.isPam ? 1 : 0

  if (store.pamUser && Object.keys(store.pamUser).length > 0) {
    handleProceedLogin()
  }
}

onMounted(() => {
  parsePamLogin()
})
</script>
<template>
  <span class="sr-only">Pam Sign-In page</span>
</template>
