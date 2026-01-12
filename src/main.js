import '@/style.css'
import { createApp } from 'vue'
import router from './router'
import { createPinia } from 'pinia'
import App from './App.vue'
import { useAuthStore } from '@/stores/authStore'

const pinia = createPinia()

const app = createApp(App)
app.use(router).use(pinia).mount('#app')

// Initialize session monitoring after app is mounted
const authStore = useAuthStore()
authStore.initializeSessionMonitoring()
