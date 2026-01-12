<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useProfileStore } from '@/stores/profileStore'
import WavesLayout from '@/layouts/WavesLayout.vue'
import SubmitButton from '@/components/Buttons/SubmitButton.vue'

const username = ref('')

const profileStore = useProfileStore()
const { isResetPasswordLoading } = storeToRefs(profileStore)

const isCooldownActive = ref(false)
const countdown = ref(60) // Cooldown period in seconds
const timerId = ref(null)

const startTimer = () => {
  isCooldownActive.value = true
  timerId.value = setInterval(() => {
    countdown.value -= 1
    if (countdown.value === 0) {
      clearInterval(timerId.value) // Stop the timer
      isCooldownActive.value = false // Re-enable the button
      countdown.value = 30 // Reset for the next click
    }
  }, 1000) // Run every 1 second
}

const buttonText = computed(() => {
  if (isCooldownActive.value) {
    return `RESEND IN ${countdown.value}s`
  }
  return 'RESEND PASSWORD RESET LINK'
})

const resendPassResetLink = async () => {
  let payload = {
    username: username.value,
  }
  const res = await profileStore.resetPassword(payload)

  if (res.success) {
    // successNotif.value = true
    startTimer()
  }
}

onMounted(() => {
  username.value = sessionStorage.getItem('resetLinkUsername')
})
</script>
<template>
  <WavesLayout>
    <div class="flex flex-col items-center justify-center w-[35vw]">
      <div>
        <svg
          width="64"
          height="63"
          viewBox="0 0 64 63"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="33.5239" cy="32.0004" r="30.476" fill="#CDDDEE" />
          <circle cx="30.476" cy="30.476" r="30.476" fill="white" />
          <g clip-path="url(#clip0_59_5103)">
            <path
              d="M28.7915 9.06249H32.3203C32.7213 9.06249 33.0421 8.74169 33.0421 8.34069C33.0421 7.93969 32.7213 7.61889 32.3203 7.61889H28.7915V9.06249ZM28.7915 12.4309H32.4005C32.8817 12.4309 33.2025 12.1101 33.2025 11.6289C33.2025 11.1477 32.8817 10.8269 32.4005 10.8269H28.7915V12.4309ZM34.4857 9.86449C34.9669 10.3457 35.2877 10.9873 35.2877 11.7091C35.2877 13.1527 34.1649 14.2755 32.7213 14.2755H26.8667V5.85449H32.6411C34.0045 5.85449 35.1273 6.97729 35.1273 8.34069C35.0471 8.90209 34.8065 9.46349 34.4857 9.86449ZM35.8491 24.3005H33.6837L33.0421 22.8569H28.3103L27.6687 24.3005H25.5033L29.6737 15.8795H31.5985L35.8491 24.3005ZM30.6361 18.0449L29.1925 21.0925H32.0797L30.6361 18.0449ZM33.5233 26.1451H35.9293L31.6787 31.5987V34.5661H29.6737V31.5987L25.4231 26.1451H27.8291L30.7163 29.9947L33.5233 26.1451ZM44.6711 26.1451V27.9897H39.0571V29.4333H44.5107V31.2779H39.0571V32.8819H44.6711V34.7265H37.0521V26.1451H44.6711ZM50.8465 31.3581H49.3227V34.5661H47.3177V26.1451H52.4505C53.8941 26.1451 55.0169 27.3481 55.0169 28.7917C55.0169 29.9947 54.2149 30.9571 53.1723 31.2779L55.6585 34.5661H53.2525L50.8465 31.3581ZM52.2901 27.9095H49.4029V29.5135H52.2901C52.7713 29.5135 53.0921 29.1125 53.0921 28.7115C53.0921 28.3105 52.6911 27.9095 52.2901 27.9095ZM26.3053 34.5661H24.1399L23.4983 33.1225H18.7665L18.1249 34.5661H15.9595L20.2101 26.1451H22.1349L26.3053 34.5661ZM21.0923 28.3105L19.6487 31.3581H22.6161L21.0923 28.3105ZM8.34045 29.3531H11.8693C12.2703 29.3531 12.5911 29.0323 12.5911 28.6313C12.5911 28.2303 12.2703 27.9095 11.8693 27.9095H8.34045V29.3531ZM8.34045 32.7215H11.9495C12.4307 32.7215 12.7515 32.4007 12.7515 31.9195C12.7515 31.4383 12.4307 31.1175 11.9495 31.1175H8.34045V32.7215ZM14.0347 30.1551C14.5159 30.6363 14.8367 31.2779 14.8367 31.9997C14.8367 33.4433 13.7139 34.5661 12.2703 34.5661H6.33545V26.1451H12.1099C13.4733 26.1451 14.5961 27.2679 14.5961 28.6313C14.5961 29.1927 14.3555 29.7541 14.0347 30.1551ZM34.4857 36.3305V38.1751H28.8717V39.6187H34.3253V41.4633H28.8717V43.0673H34.4857V44.9119H26.8667V36.3305H34.4857ZM33.0421 49.4031C33.0421 48.9219 32.7213 48.6011 32.2401 48.6011H28.7915V50.2051H32.2401C32.7213 50.2051 33.0421 49.8843 33.0421 49.4031ZM26.7865 55.2577V46.8367H32.4005C33.8441 46.8367 34.9669 48.0397 34.9669 49.4833C34.9669 50.6061 34.3253 51.4883 33.3629 51.8893L35.9293 55.2577H33.5233L31.1173 52.0497H28.7915V55.2577H26.7865Z"
              fill="#10384F"
            />
            <path
              d="M61.0311 28.5512C60.0687 12.6716 46.8357 0 30.6353 0C14.4349 0 1.2019 12.6716 0.239502 28.5512C0.239502 29.1928 0.319702 29.8344 0.399902 30.476C1.0415 35.7692 3.0465 40.6614 6.0941 44.7516C11.6279 52.2904 20.5301 57.1826 30.6353 57.1826C16.5201 57.1826 4.9713 46.1952 4.0089 32.4008C3.9287 31.7592 3.9287 31.1176 3.9287 30.476C3.9287 29.8344 3.9287 29.1928 4.0089 28.5512C4.9713 14.7568 16.5201 3.7694 30.6353 3.7694C40.7405 3.7694 49.6427 8.6616 55.1765 16.2004C58.2241 20.2906 60.2291 25.1828 60.8707 30.476C60.9509 31.1176 61.0311 31.7592 61.0311 32.3206C61.0311 31.679 61.1113 31.0374 61.1113 30.3958C61.1113 29.8344 61.1113 29.1928 61.0311 28.5512Z"
              fill="#89D329"
            />
            <path
              d="M0.240112 32.4009C1.20251 48.2806 14.4355 60.9522 30.6359 60.9522C46.8363 60.9522 60.0693 48.2806 61.0317 32.4009C61.0317 31.7593 60.9515 31.1177 60.8713 30.4761C60.2297 25.1829 58.2247 20.2907 55.1771 16.2005C49.6433 8.66173 40.7411 3.76953 30.6359 3.76953C44.7511 3.76953 56.2999 14.7569 57.2623 28.5513C57.3425 29.1929 57.3425 29.8345 57.3425 30.4761C57.3425 31.1177 57.3425 31.7593 57.2623 32.4009C56.2999 46.2756 44.7511 57.1828 30.6359 57.1828C20.5307 57.1828 11.6285 52.2906 6.09471 44.7517C3.04711 40.6615 1.04211 35.7693 0.400512 30.4761C0.320312 29.8345 0.240112 29.1929 0.240112 28.6315C0.240112 29.2731 0.159912 29.9147 0.159912 30.5563C0.159912 31.1177 0.159912 31.7593 0.240112 32.4009Z"
              fill="#00BCFF"
            />
          </g>
          <defs>
            <clipPath id="clip0_59_5103">
              <rect width="60.952" height="60.952" fill="white" />
            </clipPath>
          </defs>
        </svg>
      </div>
      <span
        class="mt-4 text-[1.7rem] tracking-tight font-semibold text-gray-800 dark:text-white whitespace-nowrap"
        >This link is no longer active</span
      >
      <p class="text-[0.75rem] mt-2 text-gray-500 font-medium">
        Looks like we need a fresh start. Try sending a new one by clicking the
        button below
      </p>
      <SubmitButton
        class="mt-8"
        bgColor="bg-slate-700"
        textColor="text-white"
        hoverTextColor="hover:text-white"
        :loading="isResetPasswordLoading"
        loadingText="SENDING"
        buttonSize="w-[20rem]"
        :disabled="isCooldownActive"
        @click="resendPassResetLink"
      >
        <span class="text-[1rem] short:text-[0.9rem]">{{ buttonText }}</span>
      </SubmitButton>
    </div>
  </WavesLayout>
</template>
