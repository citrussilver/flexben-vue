<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({
  email: {
    type: String,
    default: '',
  },
  password: {
    type: String,
    default: '',
  },
  hasError: { type: Boolean, default: false },
})

const showPassword = ref(false)
const usernameInput = ref(null)

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

const emit = defineEmits(['update:email', 'update:password'])

// clear both email and password when
// x button is pressed
const clearInputFields = () => {
  emit('update:email', '')
  emit('update:password', '')
}

// Focus username field on mount
onMounted(() => {
  if (usernameInput.value) {
    usernameInput.value.focus()
  }
})
</script>

<template>
  <div class="signin-fields">
    <div class="relative">
      <label
        for="email"
        :class="[
          'absolute px-1 text-sm transition-all duration-200 ease-in-out',
          email
            ? '-top-[0.45rem] left-[0.57rem] text-xs text-blue-500 bg-white rounded-full dark:bg-gray-800'
            : 'top-[0.65rem] left-[1.75rem] text-gray-400',
        ]"
      >
        Username
      </label>

      <!-- Left Icon -->
      <div class="absolute top-[0.8rem] left-[0.6rem] h-[1rem] w-[1rem]">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M3 20C5.33579 17.5226 8.50702 16 12 16C15.493 16 18.6642 17.5226 21 20M16.5 7.5C16.5 9.98528 14.4853 12 12 12C9.51472 12 7.5 9.98528 7.5 7.5C7.5 5.01472 9.51472 3 12 3C14.4853 3 16.5 5.01472 16.5 7.5Z"
            stroke="gray"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
          />
        </svg>
      </div>

      <input
        ref="usernameInput"
        id="email"
        type="text"
        :value="email"
        @input="emit('update:email', $event.target.value)"
        autocomplete="current-email"
        placeholder=" "
        tabindex="1"
        class="bg-white peer pl-8 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
        :class="
          hasError
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
            : 'border-gray-300'
        "
      />

      <div class="absolute top-[0.75rem] right-2" v-if="email">
        <button
          type="button"
          class="dark:text-white px-1 hover:opacity-75"
          @click="clearInputFields"
        >
          <svg
            class="w-[16px] h-[16px]"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 6L18 18M6 18L18 6L6 18Z"
              stroke="#3F3F46"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="sr-only">clear texts button</span>
        </button>
      </div>
    </div>

    <div class="relative mt-4 password-wrapper">
      <label
        for="password"
        :class="[
          'absolute px-1 text-sm transition-all duration-200 ease-in-out',
          password
            ? '-top-[0.45rem] left-[0.57rem] text-xs text-blue-500 bg-white rounded-full dark:bg-gray-800'
            : 'top-[0.65rem] left-[1.75rem] text-gray-400',
        ]"
      >
        Password
      </label>

      <!-- Left Icon -->
      <div class="absolute top-[0.8rem] left-[0.5rem] h-[1rem] w-[1rem]">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M7.10102 10H7V8C7 5.23858 9.23858 3 12 3C14.7614 3 17 5.23858 17 8V10H16.899M12 14V16M19 15C19 18.866 15.866 22 12 22C8.13401 22 5 18.866 5 15C5 11.134 8.13401 8 12 8C15.866 8 19 11.134 19 15Z"
            stroke="gray"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>

      <input
        id="password"
        :type="showPassword ? 'text' : 'password'"
        :value="password"
        autocomplete="current-password"
        @input="emit('update:password', $event.target.value)"
        placeholder=" "
        tabindex="2"
        class="bg-white peer pl-8 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
        :class="
          hasError
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
            : 'border-gray-300'
        "
      />

      <div class="absolute top-[0.75rem] right-3" v-if="password">
        <button
          type="button"
          class="text-vampire-black dark:text-white hover:text-black-700 dark:hover:text-white rounded-xl px-[0.5]"
          @click="togglePasswordVisibility"
        >
          <svg
            v-if="showPassword"
            class="w-[16px] h-[16px]"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10.7429 5.09232C11.1494 5.03223 11.5686 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7767C21.8518 11.9016 21.8517 12.0987 21.8231 12.2236C21.7849 12.3899 21.7164 12.4985 21.5792 12.7156C21.2793 13.1901 20.8222 13.8571 20.2165 14.5805M6.72432 6.71504C4.56225 8.1817 3.09445 10.2194 2.42111 11.2853C2.28428 11.5019 2.21587 11.6102 2.17774 11.7765C2.1491 11.9014 2.14909 12.0984 2.17771 12.2234C2.21583 12.3897 2.28393 12.4975 2.42013 12.7132C3.54554 14.4952 6.89541 19 12.0004 19C14.0588 19 15.8319 18.2676 17.2888 17.2766M3.00042 3L21.0004 21M9.8791 9.87868C9.3362 10.4216 9.00042 11.1716 9.00042 12C9.00042 13.6569 10.3436 15 12.0004 15C12.8288 15 13.5788 14.6642 14.1217 14.1213"
              stroke="black"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <svg
            v-else
            class="w-[16px] h-[16px]"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M2.42012 12.7132C2.28394 12.4975 2.21584 12.3897 2.17772 12.2234C2.14909 12.0985 2.14909 11.9015 2.17772 11.7766C2.21584 11.6103 2.28394 11.5025 2.42012 11.2868C3.54553 9.50484 6.8954 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7766C21.8517 11.9015 21.8517 12.0985 21.8231 12.2234C21.785 12.3897 21.7169 12.4975 21.5807 12.7132C20.4553 14.4952 17.1054 19 12.0004 19C6.8954 19 3.54553 14.4952 2.42012 12.7132Z"
              stroke="black"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M12.0004 15C13.6573 15 15.0004 13.6569 15.0004 12C15.0004 10.3431 13.6573 9 12.0004 9C10.3435 9 9.0004 10.3431 9.0004 12C9.0004 13.6569 10.3435 15 12.0004 15Z"
              stroke="black"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="sr-only">Toggle password visibility</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 🔽 Added compact mode for landscape iPhone screens */
@media (max-height: 430px) {
  /* Move icon closer to edge */
  .signin-fields .absolute.left-\[0\.6rem\],
  .signin-fields .absolute.left-\[0\.5rem\] {
    left: 0.4rem !important; /* was ~0.5-0.6rem */
    top: 0.5rem !important;
  }

  /* 🔽 Adjust label position for compact screens */
  .signin-fields label {
    /* Inactive position (placeholder state) */
    top: 0.45rem !important; /* was 0.6rem */

    /* Floating position (active state) */
  }
  .signin-fields label.-top-\[0\.65rem\] {
    top: -0.5rem !important; /* was -0.65rem */
  }

  .signin-fields label[class*='-top-[0.45rem]'] {
    top: -0.5rem !important;
    left: 0.35rem !important;
  }

  /* Adjust input padding so text aligns after icon */
  .signin-fields input {
    padding-left: 2rem !important; /* was pl-8 (~2rem), now slightly less to match new icon position */
  }

  .signin-fields {
    gap: 0.5rem; /* ⬅ Reduce vertical gap between inputs */
  }
  .signin-fields input {
    padding: 0.3rem 0.5rem; /* ⬅ Shorter inputs to save height */
    font-size: 0.85rem; /* ⬅ Slightly smaller text inside */
  }
  .signin-fields label {
    font-size: 0.75rem; /* ⬅ Smaller floating labels */
    left: 1.5rem; /* ⬅ Pull labels closer to input */
  }
  .password-wrapper {
    margin-top: 0.5rem; /* ⬅ Reduce space before password field */
  }

  /* 🔽 Shift right-side action buttons slightly up */
  .signin-fields .absolute.top-\[0\.75rem\].right-2,
  .signin-fields .absolute.top-\[0\.75rem\].right-3 {
    top: 0.45rem !important; /* was 0.75rem */
  }
}
</style>
