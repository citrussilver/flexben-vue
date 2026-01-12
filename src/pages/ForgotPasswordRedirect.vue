<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
// receives the token
// TODO verify parameter name from backend
const forgotPassToken = route.query.token

const handleReceiveToken = async () => {
  // await storeName.handleGetTokenForgotPass(forgotPassToken)
  // setTimeout(() => {
  //     router.push({ name: 'forgot-password' })
  // }, "2000");
}

// pass token to endpoint
// 93967941fab92a114ab1ebe6fbe9a0fe069857fb452f508cd072ac4a6bda169a

onMounted(() => {
  handleReceiveToken()
})
</script>
<template>
  <div>This is forgot password redirect page</div>
</template>

<style></style>
