<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WavesLayout from '@/layouts/BottomOnlyWaveLayout.vue'
import LogoProcessStats from '@/components/LogoProcessStats.vue'
import { useProfileStore } from '@/stores/profileStore'

const route = useRoute()
const router = useRouter()
// receives the token
// TODO verify parameter name from backend
const { subdomain, token } = route.query

const profileStore = useProfileStore()

const handleReceiveToken = async () => {
  // 1. Check if the required query params exist
  if (subdomain && token) {
    let payload = {
      subdomain: subdomain,
      token: token,
    }

    const res = await profileStore.verifyResetLink(payload)

    if (res.success) {
      // 2. Set the "permission slip" in session storage
      sessionStorage.setItem('canAccessChangePassword', 'true')

      // 3. Redirect to the change password page with the query params
      router.push({
        name: 'change-password',
        params: {
          subdomain: subdomain,
          token: token,
        },
      })
      // setTimeout(() => {
      // }, "2000");
    } else {
      sessionStorage.setItem('resetLinkUsername', res.data.username)
      router.push({ name: 'reset-link-expired' })
    }
  } else {
    // If params are missing, redirect to a safe page like sign-in
    router.push({ name: 'sign-in' })
  }
}

onMounted(() => {
  handleReceiveToken()
})
</script>
<template>
  <WavesLayout>
    <LogoProcessStats
      :processText="'Processing forgot password link'"
      :screenReaderText="'Forgot pass redirect'"
    />
  </WavesLayout>
</template>

<style></style>
