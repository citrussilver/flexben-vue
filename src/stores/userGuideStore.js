import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useUserGuideStore = defineStore('userGuide', () => {
  // State
  const isActive = ref(false)
  const currentStepIndex = ref(0)
  const currentTourId = ref(null)
  const completedTours = ref(new Set())

  // Load completed tours from localStorage
  const loadCompletedTours = () => {
    try {
      const stored = localStorage.getItem('flexben_completed_tours')
      if (stored) {
        completedTours.value = new Set(JSON.parse(stored))
      }
    } catch (error) {
      // Error loading completed tours
    }
  }

  // Save completed tours to localStorage
  const saveCompletedTours = () => {
    try {
      localStorage.setItem(
        'flexben_completed_tours',
        JSON.stringify([...completedTours.value])
      )
    } catch (error) {
      // Error saving completed tours
    }
  }

  // Initialize on store creation
  loadCompletedTours()

  // Computed
  const isTourCompleted = computed(() => {
    return (tourId) => completedTours.value.has(tourId)
  })

  // Actions
  const startTour = (tourId) => {
    currentTourId.value = tourId
    currentStepIndex.value = 0
    isActive.value = true
  }

  const stopTour = () => {
    isActive.value = false
    currentStepIndex.value = 0
    currentTourId.value = null
  }

  const nextStep = () => {
    currentStepIndex.value++
  }

  const previousStep = () => {
    if (currentStepIndex.value > 0) {
      currentStepIndex.value--
    }
  }

  const goToStep = (stepIndex) => {
    currentStepIndex.value = stepIndex
  }

  const completeTour = (tourId) => {
    completedTours.value.add(tourId || currentTourId.value)
    saveCompletedTours()
    stopTour()
  }

  const resetTour = (tourId) => {
    if (tourId) {
      completedTours.value.delete(tourId)
    } else {
      completedTours.value.clear()
    }
    saveCompletedTours()
  }

  const skipTour = () => {
    stopTour()
  }

  return {
    // State
    isActive,
    currentStepIndex,
    currentTourId,
    completedTours,

    // Computed
    isTourCompleted,

    // Actions
    startTour,
    stopTour,
    nextStep,
    previousStep,
    goToStep,
    completeTour,
    resetTour,
    skipTour,
  }
})
