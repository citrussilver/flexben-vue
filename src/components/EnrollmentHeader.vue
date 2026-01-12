<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useFlexbenYearsStore } from '@/stores/flexbenYearsStore.js'
const flexbenYearsStore = useFlexbenYearsStore()
const { activeFlexBenYear, flexbenYearsMapped } = storeToRefs(flexbenYearsStore)
import { formatDate } from '@/utils/helpers.js'
import { useCurrentTimeDate } from '@/composables/useCurrentTimeDate.js'

const { now } = useCurrentTimeDate()

// Reactive data
const enrollmentStatus = ref('Open')
const enrollmentPeriod = ref('Oct 14, 2025 - N/A')
const enrollmentStartDate = ref('')
const enrollmentEndDate = ref('N/A')
const currentYear = ref('')
const currentDate = ref('')
const currentTime = ref('')

// Format enrollment period
const formattedEnrollmentPeriod = computed(() => {
  if (enrollmentEndDate.value === 'N/A' || !enrollmentEndDate.value) {
    return `${enrollmentStartDate.value}`
  }
  return `${enrollmentStartDate.value} - ${enrollmentEndDate.value}`
})

// Update date and time
const updateDateTime = () => {
  const nowDate = new Date()

  // Format date (e.g., "Sun, Oct 19")
  const dateOptions = {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }

  currentDate.value = nowDate.toLocaleDateString('en-US', dateOptions)

  // Format time (e.g., "01:25 AM")
  const timeOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }
  currentTime.value = nowDate.toLocaleTimeString('en-US', timeOptions)
  // currentTime.value = now
}

// Update time every minute
onMounted(async () => {
  // const res = await flexbenYearsStore.fetchAllFlexbenYears()
  const res = await flexbenYearsStore.fetchActiveFlexBenYear()

  if (res.success) {
    enrollmentStartDate.value = formatDate(
      activeFlexBenYear.value.filing_start_date
    )
    enrollmentEndDate.value = activeFlexBenYear.value.filing_end_date
    currentYear.value = activeFlexBenYear.value.year
  }

  updateDateTime()
  setInterval(updateDateTime, 60000) // Update every minute
})
</script>

<template>
  <div
    class="bg-white border rounded-md border-gray-200 p-1 mb-2 enrollment-status-bar"
  >
    <div
      class="flex items-center justify-between gap-0.5 sm:gap-1 flex-nowrap overflow-x-auto"
    >
      <!-- Enrollment Status -->
      <div class="flex-shrink-0 flex items-center gap-0.5">
        <div class="w-1 h-1 bg-green-500 rounded-full"></div>
        <span class="ml-1 text-gray-700 font-medium text-sm whitespace-nowrap"
          >Enrollment Open</span
        >
      </div>

      <!-- Period Info -->
      <div class="flex-shrink-0 text-gray-600 text-sm whitespace-nowrap">
        <span class="text-gray-500 hidden sm:inline"
          >{{
            enrollmentEndDate === 'N/A' || !enrollmentEndDate
              ? 'Period Start'
              : 'Period'
          }}:
        </span>
        <span class="font-semibold text-sm">{{
          formattedEnrollmentPeriod
        }}</span>
      </div>

      <!-- Year -->
      <div class="flex-shrink-0 text-center">
        <span class="text-sm text-gray-500 hidden sm:inline">Year: </span>
        <span
          class="text-sm font-bold text-blue-600 whitespace-nowrap sm:ml-0.5"
          >{{ currentYear }}</span
        >
      </div>

      <!-- Date -->
      <div class="flex-shrink-0 text-center">
        <span class="text-sm text-gray-500 hidden sm:inline">Date: </span>
        <span
          class="font-semibold text-sm text-gray-700 sm:ml-0.5 whitespace-nowrap"
          >{{ currentDate }}</span
        >
      </div>

      <!-- Time -->
      <div class="flex-shrink-0 text-center">
        <span class="text-sm text-gray-500 hidden sm:inline">Time: </span>
        <span
          class="font-semibold text-sm text-gray-700 sm:ml-0.5 whitespace-nowrap"
          >{{ currentTime }}</span
        >
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Additional styling for better visual hierarchy */
.bg-green-100 {
  background-color: #dcfce7;
}

.text-green-800 {
  color: #166534;
}

/* Auto-hide labels responsive optimizations */
@media (max-width: 640px) {
  .bg-white {
    padding: 0.25rem;
    margin-bottom: 0.375rem;
  }

  .flex {
    gap: 0.0625rem;
  }

  /* Smaller text on mobile */
  .text-sm {
    font-size: 0.75rem;
  }

  .text-xs {
    font-size: 0.625rem;
  }

  /* No margin on mobile since labels are hidden */
  .sm\:ml-0\.5 {
    margin-left: 0;
  }
}

@media (max-width: 480px) {
  .bg-white {
    padding: 0.1875rem;
    margin-bottom: 0.25rem;
  }

  .flex {
    gap: 0.03125rem;
  }

  /* Compact text */
  .text-sm {
    font-size: 0.6875rem;
  }

  .text-xs {
    font-size: 0.5625rem;
  }
}

@media (max-width: 360px) {
  .bg-white {
    padding: 0.125rem;
    margin-bottom: 0.1875rem;
  }

  .flex {
    gap: 0.015625rem;
  }

  /* Very compact text */
  .text-sm {
    font-size: 0.625rem;
  }

  .text-xs {
    font-size: 0.5rem;
  }
}

/* Desktop - show labels and add margins */
@media (min-width: 641px) {
  .sm\:ml-0\.5 {
    margin-left: 0.125rem;
  }
}

/* Ensure horizontal scrolling works smoothly */
.overflow-x-auto {
  scrollbar-width: thin;
  scrollbar-color: #cbd5e0 #f7fafc;
}

.overflow-x-auto::-webkit-scrollbar {
  height: 4px;
}

.overflow-x-auto::-webkit-scrollbar-track {
  background: #f7fafc;
  border-radius: 2px;
}

.overflow-x-auto::-webkit-scrollbar-thumb {
  background: #cbd5e0;
  border-radius: 2px;
}

.overflow-x-auto::-webkit-scrollbar-thumb:hover {
  background: #a0aec0;
}
</style>
