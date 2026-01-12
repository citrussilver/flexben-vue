<template>
  <div class="fixed bottom-6 right-6 z-90">
    <!-- Tour Button -->
    <button
      v-if="!guideStore.isActive"
      @click="onStartTour"
      class="group relative fab-button bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full px-4 py-3 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-blue-500/50 flex items-center gap-2"
      title="Start Dashboard Tour"
    >
      <!-- Fireworks Effect Container -->
      <div
        v-if="showFireworks"
        class="fireworks-container absolute pointer-events-none"
      >
        <!-- Layer 1: Inner layer (closest to button) -->
        <div
          v-for="i in 12"
          :key="`layer1-${i}`"
          class="firework-particle firework-layer-1"
          :style="getFireworkStyle(i, 1)"
        ></div>
        <!-- Layer 2: Middle layer -->
        <div
          v-for="i in 12"
          :key="`layer2-${i}`"
          class="firework-particle firework-layer-2"
          :style="getFireworkStyle(i, 2)"
        ></div>
        <!-- Layer 3: Outer layer (furthest from button) -->
        <div
          v-for="i in 12"
          :key="`layer3-${i}`"
          class="firework-particle firework-layer-3"
          :style="getFireworkStyle(i, 3)"
        ></div>
      </div>

      <!-- Confetti Effect Container -->
      <div
        v-if="showConfetti"
        class="confetti-container absolute pointer-events-none"
      >
        <!-- 6 Layers of Confetti -->
        <div v-for="layer in 6" :key="`confetti-layer-${layer}`">
          <div
            v-for="i in 16"
            :key="`confetti-${layer}-${i}`"
            class="confetti-particle"
            :class="[
              `confetti-layer-${layer}`,
              getConfettiStyle(i, layer).shapeClass,
            ]"
            :style="getConfettiStyle(i, layer).style"
          ></div>
        </div>
      </div>
      <!-- Tour Icon -->
      <svg
        class="w-5 h-5 relative z-10"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M13 10V3L4 14h7v7l9-11h-7z"
        />
      </svg>

      <!-- Tour Text -->
      <span class="text-sm font-medium relative z-10">Guide Me</span>

      <!-- Pulse animation -->
      <span
        v-if="showPulse"
        class="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-75 z-10"
      ></span>

      <!-- Tooltip -->
      <div
        class="absolute bottom-full right-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
      >
        <div
          class="bg-blue-600 text-white text-sm px-4 py-3 rounded-lg shadow-xl whitespace-nowrap border border-blue-500"
        >
          {{ tooltipText }}
          <div
            class="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-blue-600"
          ></div>
        </div>
      </div>
    </button>

    <!-- Minimized indicator when tour is active -->
    <button
      v-else
      @click="onStopTour"
      class="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-full p-3 shadow-lg hover:shadow-red-500/50 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-red-500/50"
      title="Exit Guide"
    >
      <svg
        class="w-5 h-5"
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
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useUserGuideStore } from '@/stores/userGuideStore'

const props = defineProps({
  tourId: {
    type: String,
    default: 'default-tour',
  },
  tooltipText: {
    type: String,
    default: 'Start Dashboard Tour',
  },
  showFireworksOnFirstVisit: {
    type: Boolean,
    default: true,
    description: 'Show fireworks animation on first visit (before pulse)',
  },
  showConfettiOnFirstVisit: {
    type: Boolean,
    default: false,
    description: 'Show confetti/party popper animation on first visit',
  },
  showPulseOnFirstVisit: {
    type: Boolean,
    default: true,
    description: 'Show pulse animation on first visit',
  },
  autoHideAfter: {
    type: Number,
    default: 0, // 0 means never auto-hide, otherwise milliseconds
  },
})

const emit = defineEmits(['start-tour', 'stop-tour'])

const guideStore = useUserGuideStore()
const showPulse = ref(false)
const showFireworks = ref(false)
const showConfetti = ref(false)
const hasBeenClicked = ref(false)
const fireworksShown = ref(false)
const confettiShown = ref(false)

// Color variations for fireworks particles
const fireworkColors = [
  '#60a5fa', // blue-400
  '#3b82f6', // blue-500
  '#2563eb', // blue-600
  '#8b5cf6', // violet-500
  '#a855f7', // violet-600
  '#06b6d4', // cyan-500
]

// Layer distances - increased for better visibility
const layerDistances = {
  1: 50, // Inner layer: 50px from center
  2: 100, // Middle layer: 100px from center
  3: 160, // Outer layer: 160px from center
}

// Confetti colors - vibrant party colors
const confettiColors = [
  '#ef4444', // red-500
  '#f59e0b', // amber-500
  '#10b981', // emerald-500
  '#3b82f6', // blue-500
  '#8b5cf6', // violet-500
  '#ec4899', // pink-500
  '#06b6d4', // cyan-500
  '#84cc16', // lime-500
  '#f97316', // orange-500
  '#6366f1', // indigo-500
]

// Confetti layer distances - 6 layers with increasing distances
const confettiLayerDistances = {
  1: 40, // Inner layer
  2: 80, // Layer 2
  3: 120, // Layer 3
  4: 160, // Layer 4
  5: 200, // Layer 5
  6: 240, // Outer layer
}

// Calculate firework particle positions in a circle
const getFireworkStyle = (index, layer) => {
  const totalParticles = 12
  const angle = (index / totalParticles) * 2 * Math.PI
  const distance = layerDistances[layer] || 60
  const x = Math.cos(angle) * distance
  const y = Math.sin(angle) * distance

  // Staggered delay for each particle within the layer
  // Also add a slight delay between layers for cascading effect
  const layerDelay = (layer - 1) * 100 // 0ms, 100ms, 200ms for layers 1, 2, 3
  const particleDelay = index * 20 // 20ms between particles in same layer
  const delay = layerDelay + particleDelay

  // Cycle through colors, but vary by layer for visual distinction
  const colorIndex = (index + (layer - 1) * 4) % fireworkColors.length
  const color = fireworkColors[colorIndex]

  return {
    '--x': `${x}px`,
    '--y': `${y}px`,
    '--delay': `${delay}ms`,
    '--particle-color': color,
  }
}

// Calculate confetti particle positions and styles
const getConfettiStyle = (index, layer) => {
  const totalParticles = 16
  const angle = (index / totalParticles) * 2 * Math.PI
  const distance = confettiLayerDistances[layer] || 60

  // Add some randomness to the angle for more natural spread
  const angleVariation = (Math.random() - 0.5) * 0.3
  const finalAngle = angle + angleVariation

  const x = Math.cos(finalAngle) * distance
  const y = Math.sin(finalAngle) * distance

  // Staggered delay for each particle within the layer
  // Also add delay between layers for cascading effect
  const layerDelay = (layer - 1) * 80 // 0ms, 80ms, 160ms, etc. for layers 1-6
  const particleDelay = index * 15 // 15ms between particles in same layer
  const delay = layerDelay + particleDelay

  // Random color selection
  const colorIndex = Math.floor(Math.random() * confettiColors.length)
  const color = confettiColors[colorIndex]

  // Random rotation for confetti pieces
  const rotation = Math.random() * 360

  // Random shape type (0 = rectangle, 1 = circle)
  const shapeType = Math.random() > 0.5 ? 'rectangle' : 'circle'
  const shapeClass = `confetti-${shapeType}`

  // Random size variation
  const sizeVariation = 0.8 + Math.random() * 0.4 // 0.8 to 1.2

  return {
    style: {
      '--x': `${x}px`,
      '--y': `${y}px`,
      '--delay': `${delay}ms`,
      '--confetti-color': color,
      '--rotation': `${rotation}deg`,
      '--size-variation': sizeVariation,
    },
    shapeClass: shapeClass,
  }
}

// Function to trigger animations
const triggerAnimations = () => {
  // Reset animation states first
  showPulse.value = false
  showFireworks.value = false
  showConfetti.value = false

  const isFirstVisit = !guideStore.isTourCompleted(props.tourId)

  if (!isFirstVisit || hasBeenClicked.value) {
    return
  }

  // Determine which animations to show and in what order
  const hasFireworks = props.showFireworksOnFirstVisit
  const hasConfetti = props.showConfettiOnFirstVisit
  const hasPulse = props.showPulseOnFirstVisit

  // Calculate total animation time
  let totalAnimationTime = 0

  // Handle confetti animation (can run alongside fireworks or alone)
  if (hasConfetti) {
    showConfetti.value = true
    confettiShown.value = true

    // Confetti: Layer 6 starts at 400ms delay, animation is 2.5s, so total is ~2.9s
    setTimeout(() => {
      showConfetti.value = false
    }, 2900)

    totalAnimationTime = Math.max(totalAnimationTime, 2900)
  }

  // Handle fireworks animation
  if (hasFireworks) {
    showFireworks.value = true
    fireworksShown.value = true

    // Hide fireworks after animation completes
    // Layer 3 starts at 200ms delay, animation is 1.8s, so total is ~2s
    setTimeout(() => {
      showFireworks.value = false
    }, 2000)

    totalAnimationTime = Math.max(totalAnimationTime, 2000)
  }

  // Show pulse after all other animations finish
  if (hasPulse) {
    const pulseDelay = totalAnimationTime > 0 ? totalAnimationTime + 200 : 0
    setTimeout(() => {
      showPulse.value = true
    }, pulseDelay)
  } else if (!hasFireworks && !hasConfetti && hasPulse) {
    // If only pulse is enabled, show it immediately
    showPulse.value = true
  }

  // Auto-hide pulse after some time (if pulse is enabled)
  if (hasPulse && props.autoHideAfter > 0) {
    const pulseDelay = totalAnimationTime > 0 ? totalAnimationTime + 200 : 0
    setTimeout(() => {
      showPulse.value = false
    }, pulseDelay + props.autoHideAfter)
  }
}

onMounted(() => {
  triggerAnimations()
})

// Watch for tourId changes (when switching tabs)
watch(
  () => props.tourId,
  () => {
    // Reset click state when tour changes
    hasBeenClicked.value = false
    // Re-trigger animations for the new tour
    triggerAnimations()
  }
)

// Watch for animation prop changes (when switching tabs with different animation settings)
watch(
  [
    () => props.showFireworksOnFirstVisit,
    () => props.showConfettiOnFirstVisit,
    () => props.showPulseOnFirstVisit,
  ],
  () => {
    // Only re-trigger if tour hasn't been completed and button hasn't been clicked
    if (!hasBeenClicked.value && !guideStore.isTourCompleted(props.tourId)) {
      triggerAnimations()
    }
  }
)

const onStartTour = () => {
  hasBeenClicked.value = true
  showPulse.value = false
  showFireworks.value = false
  showConfetti.value = false
  emit('start-tour')
}

const onStopTour = () => {
  emit('stop-tour')
}
</script>

<style scoped>
/* Custom primary colors - adjust these to match your theme */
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

/* Ensure icons are visible */
svg {
  display: block;
  flex-shrink: 0;
}

/* Make FAB more visible */
.fab-button {
  box-shadow:
    0 10px 25px rgba(37, 99, 235, 0.4),
    0 4px 12px rgba(0, 0, 0, 0.15);
  border: 2px solid rgba(255, 255, 255, 0.2);
}

.fab-button:hover {
  box-shadow:
    0 15px 35px rgba(37, 99, 235, 0.6),
    0 6px 16px rgba(0, 0, 0, 0.2);
  transform: scale(1.1) translateY(-2px);
}

/* Fireworks Container - Increased size for 3 layers */
.fireworks-container {
  position: absolute;
  width: 360px;
  height: 360px;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 0;
  overflow: visible;
}

/* Firework Particles Base */
.firework-particle {
  position: absolute;
  left: 50%;
  top: 50%;
  border-radius: 50%;
  background: var(--particle-color);
  animation: firework-burst 1.8s ease-out forwards;
  animation-delay: var(--delay);
  transform: translate(-50%, -50%);
}

/* Layer 1: Inner layer - smaller particles */
.firework-layer-1 {
  width: 6px;
  height: 6px;
  box-shadow:
    0 0 8px var(--particle-color),
    0 0 16px var(--particle-color),
    0 0 24px var(--particle-color);
}

/* Layer 2: Middle layer - medium particles */
.firework-layer-2 {
  width: 8px;
  height: 8px;
  box-shadow:
    0 0 12px var(--particle-color),
    0 0 24px var(--particle-color),
    0 0 36px var(--particle-color);
}

/* Layer 3: Outer layer - larger particles for visibility */
.firework-layer-3 {
  width: 10px;
  height: 10px;
  box-shadow:
    0 0 16px var(--particle-color),
    0 0 32px var(--particle-color),
    0 0 48px var(--particle-color);
}

/* Fireworks Animation */
@keyframes firework-burst {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%) translate(0, 0) scale(0.8);
  }
  30% {
    opacity: 1;
    transform: translate(-50%, -50%) translate(var(--x), var(--y)) scale(1.8);
  }
  60% {
    opacity: 0.8;
    transform: translate(-50%, -50%) translate(var(--x), var(--y)) scale(1.2);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) translate(var(--x), var(--y)) scale(0);
  }
}

/* Confetti Container - Large size for 6 layers */
.confetti-container {
  position: absolute;
  width: 520px;
  height: 520px;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 0;
  overflow: visible;
}

/* Confetti Particles Base */
.confetti-particle {
  position: absolute;
  left: 50%;
  top: 50%;
  background: var(--confetti-color);
  animation: confetti-burst 2.5s ease-out forwards;
  animation-delay: var(--delay);
  transform: translate(-50%, -50%) rotate(var(--rotation))
    scale(var(--size-variation));
}

/* Confetti shapes - rectangles and circles */
.confetti-rectangle {
  border-radius: 2px;
}

.confetti-circle {
  border-radius: 50%;
}

/* Confetti layers with varying sizes */
.confetti-layer-1.confetti-rectangle {
  width: 6px;
  height: 9px;
}

.confetti-layer-1.confetti-circle {
  width: 7px;
  height: 7px;
}

.confetti-layer-2.confetti-rectangle {
  width: 7px;
  height: 10px;
}

.confetti-layer-2.confetti-circle {
  width: 8px;
  height: 8px;
}

.confetti-layer-3.confetti-rectangle {
  width: 8px;
  height: 12px;
}

.confetti-layer-3.confetti-circle {
  width: 9px;
  height: 9px;
}

.confetti-layer-4.confetti-rectangle {
  width: 9px;
  height: 13px;
}

.confetti-layer-4.confetti-circle {
  width: 10px;
  height: 10px;
}

.confetti-layer-5.confetti-rectangle {
  width: 10px;
  height: 14px;
}

.confetti-layer-5.confetti-circle {
  width: 11px;
  height: 11px;
}

.confetti-layer-6.confetti-rectangle {
  width: 11px;
  height: 15px;
}

.confetti-layer-6.confetti-circle {
  width: 12px;
  height: 12px;
}

/* Confetti Animation - particles burst outward and fall */
@keyframes confetti-burst {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%) translate(0, 0) rotate(var(--rotation))
      scale(var(--size-variation));
  }
  20% {
    opacity: 1;
    transform: translate(-50%, -50%) translate(var(--x), var(--y))
      rotate(calc(var(--rotation) + 180deg))
      scale(calc(var(--size-variation) * 1.2));
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%)
      translate(calc(var(--x) * 1.3), calc(var(--y) * 1.3 + 30px))
      rotate(calc(var(--rotation) + 360deg)) scale(var(--size-variation));
  }
  80% {
    opacity: 0.6;
    transform: translate(-50%, -50%)
      translate(calc(var(--x) * 1.5), calc(var(--y) * 1.5 + 60px))
      rotate(calc(var(--rotation) + 540deg))
      scale(calc(var(--size-variation) * 0.8));
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%)
      translate(calc(var(--x) * 1.7), calc(var(--y) * 1.7 + 100px))
      rotate(calc(var(--rotation) + 720deg)) scale(0);
  }
}

/* Ensure smooth animations */
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }

  .firework-particle,
  .confetti-particle {
    display: none;
  }
}
</style>
