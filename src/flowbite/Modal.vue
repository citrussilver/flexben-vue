<!-- 
 * Modal.vue - Modal UI reusable component
 * Made stoic by Lan Nachor 😹  
 * July. 23, 2025 
 * Nov. 21, 2025 - Add allowing of custom button labels
 * Nov. 24, 2025 - Add allowing of disabling of close button
 -->
<script setup>
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

import { useModal, confirm, cancel } from '@/composables/useModal.js'

const { raModal } = useModal()
</script>

<template>
  <Teleport to="body">
    <div
      id="popup-modal"
      v-if="raModal.show"
      class="flex overflow-y-auto overflow-x-hidden fixed top-0 right-0 left-0 z-90 justify-center items-center w-full md:inset-0 h-[calc(100%-1rem)] max-h-full bg-black/50 backdrop-blur"
    >
      <div class="relative w-full max-w-md max-h-full">
        <div class="relative bg-white rounded-lg shadow-sm dark:bg-gray-700">
          <!-- Close button -->
          <div v-if="!raModal.disableCloseButton" class="flex justify-end">
            <button
              class="mt-4 mr-4 text-gray-600 transition-colors transition-transform duration-200 ease-in-out active:translate-y-1"
              @click="cancel"
            >
              <svg
                class="w-[24px] h-[24px]"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M17 7L7 17M7 7L17 17"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
          </div>

          <!-- Modal content -->
          <div class="p-4 md:p-5 text-center">
            <!-- Icon block -->
            <div class="flex justify-center">
              <!-- Warning -->
              <div
                v-if="raModal.type === 'warning'"
                class="mx-auto mt-3 flex items-center justify-center w-16 h-16 rounded-full bg-orange-400"
              >
                <svg
                  width="14"
                  height="22"
                  viewBox="0 0 14 22"
                  class="w-8 h-8"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M0.565928 5.81094C0.56272 5.88663 0.575028 5.96217 0.602095 6.03293C0.629163 6.10369 0.670418 6.16816 0.723323 6.22238C0.776229 6.2766 0.839667 6.31943 0.909737 6.34823C0.979807 6.37703 1.05503 6.39119 1.13077 6.38984H3.06437C3.3878 6.38984 3.64562 6.125 3.6878 5.80391C3.89874 4.26641 4.95343 3.14609 6.83312 3.14609C8.44093 3.14609 9.9128 3.95 9.9128 5.88359C9.9128 7.37187 9.03624 8.05625 7.65108 9.09688C6.07374 10.243 4.82452 11.5813 4.91358 13.7539L4.92062 14.2625C4.92308 14.4163 4.98589 14.5629 5.09551 14.6708C5.20513 14.7786 5.35276 14.8391 5.50655 14.8391H7.40733C7.56273 14.8391 7.71177 14.7773 7.82165 14.6674C7.93154 14.5576 7.99327 14.4085 7.99327 14.2531V14.007C7.99327 12.3242 8.63312 11.8344 10.3605 10.5242C11.7878 9.43906 13.2761 8.23438 13.2761 5.70547C13.2761 2.16406 10.2855 0.453125 7.01124 0.453125C4.04171 0.453125 0.788584 1.83594 0.565928 5.81094ZM4.21515 19.318C4.21515 20.5672 5.21124 21.4906 6.58233 21.4906C8.00968 21.4906 8.99171 20.5672 8.99171 19.318C8.99171 18.0242 8.00733 17.1148 6.57999 17.1148C5.21124 17.1148 4.21515 18.0242 4.21515 19.318Z"
                    fill="white"
                  />
                </svg>
              </div>

              <!-- Success -->
              <svg
                v-else-if="raModal.type === 'success'"
                class="h-[50px]"
                viewBox="0 0 50 50"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="25" cy="25" r="25" fill="#047857" />
                <path
                  d="M37.5 15.625L20.3125 32.8125L12.5 25"
                  stroke="white"
                  stroke-width="4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>

              <!-- Error -->
              <div
                v-else-if="raModal.type === 'error'"
                class="mx-auto mt-3 flex items-center justify-center w-16 h-16 rounded-full bg-red-600"
              >
                <svg
                  class="w-8 h-8 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>

              <!-- Default info -->
              <svg
                v-else
                class="mx-auto mt-3 text-gray-400 w-12 h-12 dark:text-gray-200"
                viewBox="0 0 50 50"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="25" cy="25" r="25" fill="#F59E0B" />
                <path
                  d="M25 15.625V28.125M25.0781 34.375V34.5313H24.9219V34.375H25.0781Z"
                  stroke="white"
                  stroke-width="4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>

            <!-- Title -->
            <h3
              class="mt-6 text-md font-normal text-gray-800 dark:text-white"
              v-html="raModal.modalText"
            ></h3>

            <!-- Misc text -->
            <p
              class="mt-3 text-gray-600 text-sm dark:text-white"
              v-if="raModal.modalMiscText"
              v-html="raModal.modalMiscText"
            ></p>

            <!-- Confirmation buttons -->
            <div
              class="mt-4 flex justify-center gap-3"
              v-if="raModal.confirmation"
            >
              <AnimatedFormButton
                :bgColor="'bg-transparent'"
                :textColor="'text-gray-600'"
                :label="raModal.buttonLabels[0]"
                @click="cancel"
              />
              <AnimatedFormButton
                :bgColor="'bg-blue-500'"
                :textColor="'text-white'"
                :label="raModal.buttonLabels[1]"
                @click="confirm"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
