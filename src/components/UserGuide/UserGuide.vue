<template>
  <!-- Backdrop overlay -->
  <Teleport to="body">
    <Transition name="guide-fade">
      <div
        v-if="isActive"
        class="fixed inset-0 z-[9998] transition-all duration-300"
      >
        <!-- Very light backdrop -->
        <div class="absolute inset-0 bg-black/5"></div>

        <!-- Highlight spotlight -->
        <div
          v-if="targetRect"
          class="absolute transition-all duration-300 ease-out pointer-events-none"
          :style="{
            top: `${targetRect.top - highlightPadding}px`,
            left: `${targetRect.left - highlightPadding}px`,
            width: `${targetRect.width + highlightPadding * 2}px`,
            height: `${targetRect.height + highlightPadding * 2}px`,
          }"
        >
          <!-- White glow effect -->
          <div
            class="absolute inset-0 bg-white/10 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.2)] animate-pulse-slow"
          ></div>

          <!-- Animated border -->
          <div
            class="absolute inset-0 rounded-lg border-3 border-blue-500 shadow-lg shadow-blue-500/50 animate-border-glow"
          ></div>

          <!-- Corner indicators -->
          <div
            class="absolute top-0 left-0 w-4 h-4 border-t-3 border-l-3 border-blue-400 rounded-tl-lg bg-blue-400/20"
          ></div>
          <div
            class="absolute top-0 right-0 w-4 h-4 border-t-3 border-r-3 border-blue-400 rounded-tr-lg bg-blue-400/20"
          ></div>
          <div
            class="absolute bottom-0 left-0 w-4 h-4 border-b-3 border-l-3 border-blue-400 rounded-bl-lg bg-blue-400/20"
          ></div>
          <div
            class="absolute bottom-0 right-0 w-4 h-4 border-b-3 border-r-3 border-blue-400 rounded-br-lg bg-blue-400/20"
          ></div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- Tooltip card -->
  <Teleport to="body">
    <Transition name="guide-tooltip">
      <div
        v-if="isActive && currentStep"
        class="fixed z-[9999] w-[320px] max-w-[90vw] transition-all duration-300"
        :style="{
          top: `${tooltipPosition.top}px`,
          left: `${tooltipPosition.left}px`,
        }"
      >
        <div
          class="bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          <!-- Compact Header -->
          <div
            class="bg-gradient-to-r from-blue-600 to-blue-700 px-3 py-2 text-white"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <svg
                  class="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span class="text-xs font-medium opacity-90">
                  {{ currentStepNumber }}/{{ totalSteps }}
                </span>
              </div>
              <button
                @click="skip"
                class="p-1 hover:bg-white/20 rounded transition-colors"
                title="Skip Tour"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <!-- Compact Progress bar -->
            <div class="mt-2 h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                class="h-full bg-white transition-all duration-500 ease-out"
                :style="{ width: `${progress}%` }"
              ></div>
            </div>
          </div>

          <!-- Compact Content -->
          <div class="p-3">
            <h3
              class="text-sm font-semibold text-gray-900 dark:text-white mb-2"
            >
              {{ currentStep.title }}
            </h3>
            <p
              class="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-3"
            >
              {{ currentStep.content }}
            </p>

            <!-- Optional image or icon -->
            <div v-if="currentStep.image" class="mb-3">
              <img
                :src="currentStep.image"
                :alt="currentStep.title"
                class="rounded w-full"
              />
            </div>
          </div>

          <!-- Compact Footer with navigation -->
          <div class="px-3 pb-3 flex items-center justify-between gap-2">
            <!-- Previous button -->
            <button
              v-if="!isFirstStep"
              @click="previous"
              class="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
            >
              Prev
            </button>

            <!-- Skip button (when not first step) -->
            <button
              v-else
              @click="skip"
              class="px-3 py-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
            >
              Skip
            </button>

            <!-- Compact Dots indicator -->
            <div class="flex items-center justify-center gap-1">
              <button
                v-for="(step, index) in totalSteps"
                :key="index"
                @click="goToStep(index)"
                class="transition-all duration-300"
                :class="[
                  index === currentStepNumber - 1
                    ? 'w-6 h-1.5 bg-blue-500 rounded-full'
                    : 'w-1.5 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full hover:bg-gray-400 dark:hover:bg-gray-500',
                ]"
                :title="`Go to step ${index + 1}`"
              ></button>
            </div>

            <!-- Compact Next/Finish button -->
            <button
              @click="next"
              :disabled="!isNextEnabled"
              class="px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1 shadow-sm hover:shadow-md relative overflow-hidden"
              :class="[
                isNextEnabled
                  ? 'text-white bg-blue-500 hover:bg-blue-600'
                  : 'text-gray-400 bg-gray-300 dark:bg-gray-600 cursor-not-allowed',
              ]"
            >
              <!-- Loading bar background -->
              <div
                v-if="!isNextEnabled"
                class="absolute inset-0 bg-gray-400 dark:bg-gray-500"
                :style="{ width: `${((3 - countdown) / 3) * 100}%` }"
              ></div>

              <template v-if="isLastStep">
                <span class="relative z-10">
                  {{ isNextEnabled ? 'Finish' : countdown }}
                </span>
              </template>
              <template v-else>
                <span class="relative z-10">
                  {{ isNextEnabled ? 'Next' : countdown }}
                </span>
              </template>
            </button>
          </div>
        </div>

        <!-- Tooltip arrow -->
        <div
          v-if="tooltipPlacement !== 'center'"
          class="absolute w-4 h-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 transform rotate-45"
          :class="{
            'top-[-8px] left-1/2 -translate-x-1/2 border-b-0 border-r-0':
              tooltipPlacement === 'bottom',
            'bottom-[-8px] left-1/2 -translate-x-1/2 border-t-0 border-l-0':
              tooltipPlacement === 'top',
            'left-[-8px] top-1/2 -translate-y-1/2 border-r-0 border-b-0':
              tooltipPlacement === 'right',
            'right-[-8px] top-1/2 -translate-y-1/2 border-l-0 border-t-0':
              tooltipPlacement === 'left',
          }"
        ></div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  isActive: {
    type: Boolean,
    default: false,
  },
  currentStep: {
    type: Object,
    default: null,
  },
  currentStepNumber: {
    type: Number,
    default: 1,
  },
  totalSteps: {
    type: Number,
    default: 0,
  },
  isFirstStep: {
    type: Boolean,
    default: true,
  },
  isLastStep: {
    type: Boolean,
    default: false,
  },
  progress: {
    type: Number,
    default: 0,
  },
  targetRect: {
    type: Object,
    default: null,
  },
  tooltipPosition: {
    type: Object,
    default: () => ({ top: 0, left: 0 }),
  },
  tooltipPlacement: {
    type: String,
    default: 'bottom',
  },
  highlightPadding: {
    type: Number,
    default: 8,
  },
})

const emit = defineEmits(['next', 'previous', 'skip', 'goToStep'])

// Countdown functionality
const countdown = ref(3)
const isNextEnabled = ref(false)
let countdownTimer = null

const startCountdown = () => {
  // Clear any existing timer
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }

  countdown.value = 3
  isNextEnabled.value = false

  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      clearInterval(countdownTimer)
      countdownTimer = null
      isNextEnabled.value = true
    }
  }, 1000)
}

const next = () => {
  if (isNextEnabled.value) {
    emit('next')
  }
}

const previous = () => emit('previous')
const skip = () => emit('skip')
const goToStep = (index) => emit('goToStep', index)

// Watch for step changes to start countdown
watch(
  () => props.currentStepNumber,
  () => {
    if (props.isActive) {
      startCountdown()
    }
  },
  { immediate: true }
)

// Watch for tour activation to start countdown
watch(
  () => props.isActive,
  (active) => {
    if (active) {
      startCountdown()
    } else {
      // Clear countdown when tour is not active
      if (countdownTimer) {
        clearInterval(countdownTimer)
        countdownTimer = null
      }
    }
  },
  { immediate: true }
)

// Cleanup on unmount
onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }
})
</script>

<style scoped>
/* Fade transitions */
.guide-fade-enter-active,
.guide-fade-leave-active {
  transition: opacity 300ms ease;
}

.guide-fade-enter-from,
.guide-fade-leave-to {
  opacity: 0;
}

/* Tooltip transitions */
.guide-tooltip-enter-active,
.guide-tooltip-leave-active {
  transition: all 300ms ease;
}

.guide-tooltip-enter-from {
  opacity: 0;
  transform: scale(0.9) translateY(-10px);
}

.guide-tooltip-leave-to {
  opacity: 0;
  transform: scale(0.9) translateY(10px);
}

/* Custom animations */
@keyframes pulse-slow {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

@keyframes border-glow {
  0%,
  100% {
    box-shadow: 0 0 15px rgba(59, 130, 246, 0.6);
  }
  50% {
    box-shadow: 0 0 25px rgba(59, 130, 246, 0.8);
  }
}

.animate-pulse-slow {
  animation: pulse-slow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

.animate-border-glow {
  animation: border-glow 3s ease-in-out infinite;
}

/* Custom border width */
.border-3 {
  border-width: 3px;
}

/* Ensure primary colors are available */
:root {
  --primary-400: #60a5fa;
  --primary-500: #3b82f6;
  --primary-600: #2563eb;
  --primary-700: #1d4ed8;
  --blue-400: #60a5fa;
  --blue-500: #3b82f6;
  --blue-600: #2563eb;
  --blue-700: #1d4ed8;
  --blue-800: #1e40af;
}

/* Ensure transparency effects work properly */
.backdrop-blur {
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

/* Ensure icons are visible */
svg {
  display: block;
  flex-shrink: 0;
}

/* Ensure proper z-index stacking */
.z-\[9998\] {
  z-index: 9998;
}

.z-\[9999\] {
  z-index: 9999;
}
</style>
