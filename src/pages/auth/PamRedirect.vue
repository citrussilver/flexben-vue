<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/authStore.js'
import { useRoute, useRouter } from 'vue-router'
import WavesLayout from '@/layouts/WavesLayout.vue'
import LogoProcessStats from '@/components/LogoProcessStats.vue'

const route = useRoute()
const router = useRouter()
// from ci4
const subDomain = route.query.subdomain

const employeeNumber = route.query.employee_number

const authStore = useAuthStore()

// test pam
const parsePamLogin = async () => {
  // will receive employee id - invokes getPamUser()
  // oPam - o - means object, Pam object
  const oPam = {
    subdomain: subDomain,
    employee_num: employeeNumber,
  }
  await authStore.handlePamLogin(oPam)

  // at this point, pamUser state variable will receive the value from the backend-api call

  setTimeout(() => {
    router.push({ name: 'pam-signin' })
  }, '2000')
}

onMounted(() => {
  parsePamLogin()
})
</script>

<template>
  <WavesLayout>
    <LogoProcessStats
      :processText="'Logging In'"
      :screenReaderText="'Pam Redirect'"
    />
  </WavesLayout>
</template>
