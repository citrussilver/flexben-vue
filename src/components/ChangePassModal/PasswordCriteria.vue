<script setup></script>
<template>
  <div class="bg-gray-50 p-4 rounded-lg">
    <div class="">
      <p class="text-gray-800 text-md">Your password must include</p>
      <ul class="ml-7">
        <li class="list-disc">
          <div class="flex items-center justify-between">
            <div>At least 8 characters</div>
            <div>
              <svg
                width="19"
                height="18"
                viewBox="0 0 19 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M13.25 5.25L5.75 12.75M5.75 5.25L13.25 12.75"
                  stroke="#B91C1C"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </div>
        </li>
        <li class="list-disc">
          <div class="flex items-center justify-between">
            <div>Contains at least 1 uppercase</div>
            <div>
              <svg
                width="19"
                height="18"
                viewBox="0 0 19 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.5 4.5L7.25 12.75L3.5 9"
                  stroke="#047857"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </div>
        </li>
        <li class="list-disc">
          <div class="flex items-center justify-between">
            <div>Contains at least 1 lowercase</div>
            <div>
              <svg
                width="19"
                height="18"
                viewBox="0 0 19 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.5 4.5L7.25 12.75L3.5 9"
                  stroke="#047857"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </div>
        </li>
        <li class="list-disc">
          <div class="flex items-center justify-between">
            <div>Contains at least 1 special character</div>
            <div>
              <svg
                width="19"
                height="18"
                viewBox="0 0 19 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.5 4.5L7.25 12.75L3.5 9"
                  stroke="#047857"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </div>
        </li>
      </ul>
    </div>
    <!-- <span class="mt-1 text-[0.85rem] leading-4.5" v-html="errorMsgArray[2].detail"></span> -->
  </div>
</template>
