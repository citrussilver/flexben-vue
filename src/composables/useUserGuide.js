import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useUserGuideStore } from '@/stores/userGuideStore'

/**
 * Composable for managing user guide tours
 *
 * @param {Object} options - Configuration options
 * @param {string} options.tourId - Unique identifier for this tour
 * @param {Array} options.steps - Array of tour steps
 * @param {boolean} options.autoStart - Whether to start the tour automatically
 * @param {boolean} options.showOnlyOnce - Whether to show the tour only once
 *
 * Step structure:
 * {
 *   target: '#element-id' or '.element-class', // CSS selector for the element to highlight
 *   title: 'Step Title',
 *   content: 'Description of what this element does',
 *   placement: 'top' | 'bottom' | 'left' | 'right', // Tooltip position
 *   beforeShow: () => {}, // Optional callback before showing this step
 *   afterShow: () => {}, // Optional callback after showing this step
 * }
 */
export function useUserGuide(options = {}) {
  const {
    tourId = 'default-tour',
    steps = [],
    autoStart = false,
    showOnlyOnce = true,
  } = options

  const guideStore = useUserGuideStore()

  // Local state
  const targetElement = ref(null)
  const targetRect = ref(null)
  const tooltipPosition = ref({ top: 0, left: 0 })
  const tooltipPlacement = ref('bottom')

  // Computed
  const isActive = computed(
    () => guideStore.isActive && guideStore.currentTourId === tourId
  )

  const currentStep = computed(() => steps[guideStore.currentStepIndex])

  const currentStepNumber = computed(() => guideStore.currentStepIndex + 1)

  const totalSteps = computed(() => steps.length)

  const isFirstStep = computed(() => guideStore.currentStepIndex === 0)

  const isLastStep = computed(
    () => guideStore.currentStepIndex === steps.length - 1
  )

  const progress = computed(
    () => (currentStepNumber.value / totalSteps.value) * 100
  )

  // Methods
  const updateTargetElement = async () => {
    await nextTick()

    if (!currentStep.value) {
      targetElement.value = null
      targetRect.value = null
      return
    }

    // Handle center placement (no specific target)
    if (!currentStep.value.target || currentStep.value.placement === 'center') {
      targetElement.value = null
      targetRect.value = null
      tooltipPlacement.value = 'center'
      calculateCenterPosition()
      return
    }

    const element = document.querySelector(currentStep.value.target)

    if (element) {
      targetElement.value = element
      targetRect.value = element.getBoundingClientRect()
      tooltipPlacement.value = currentStep.value.placement || 'bottom'
      calculateTooltipPosition()

      // Scroll element into view
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      })

      // Wait for scroll to complete, then recalculate position
      setTimeout(() => {
        // Recalculate element position after scroll
        targetRect.value = element.getBoundingClientRect()
        calculateTooltipPosition()
      }, 800) // Wait for smooth scroll to complete

      // Auto-click functionality for card steps
      if (currentStep.value.autoClick) {
        setTimeout(() => {
          // Add visual feedback before clicking
          element.style.transform = 'scale(0.95)'
          element.style.transition = 'transform 0.1s ease'

          setTimeout(() => {
            element.style.transform = 'scale(1)'
            // Trigger click event
            element.click()

            // Recalculate position after click (in case content changes)
            setTimeout(() => {
              targetRect.value = element.getBoundingClientRect()
              calculateTooltipPosition()
            }, 200)
          }, 100)
        }, 3000) // Wait 3s after scroll completes
      }

      // Auto-advance functionality for table detail steps
      if (currentStep.value.autoAdvance) {
        setTimeout(() => {
          // Auto advance to next step after countdown completes
          next()
        }, 4000) // Wait 4 seconds (3s countdown + 1s buffer) to show the table details
      }
    } else {
      targetElement.value = null
      targetRect.value = null

      // Default to center position when target not found
      calculateCenterPosition()
    }
  }

  const calculateCenterPosition = () => {
    const tooltipWidth = 320 // Smaller tooltip width
    const tooltipHeight = 150 // Smaller tooltip height

    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    // Center the tooltip in the viewport
    const centerX = (viewportWidth - tooltipWidth) / 2
    const centerY = (viewportHeight - tooltipHeight) / 2

    tooltipPosition.value = {
      top: Math.max(20, centerY), // Ensure it's not too close to top
      left: Math.max(20, centerX), // Ensure it's not too close to left
    }
  }

  const calculateTooltipPosition = () => {
    if (!targetRect.value) return

    const rect = targetRect.value
    const tooltipWidth = 320 // Smaller tooltip width
    const tooltipHeight = 150 // Smaller tooltip height
    const offset = 15 // Smaller gap between target and tooltip
    const margin = 15 // Smaller margin from screen edges

    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    // Calculate all possible positions
    const positions = {
      top: {
        top: rect.top - tooltipHeight - offset,
        left: rect.left + rect.width / 2 - tooltipWidth / 2,
        placement: 'top',
      },
      bottom: {
        top: rect.bottom + offset,
        left: rect.left + rect.width / 2 - tooltipWidth / 2,
        placement: 'bottom',
      },
      left: {
        top: rect.top + rect.height / 2 - tooltipHeight / 2,
        left: rect.left - tooltipWidth - offset,
        placement: 'left',
      },
      right: {
        top: rect.top + rect.height / 2 - tooltipHeight / 2,
        left: rect.right + offset,
        placement: 'right',
      },
    }

    // Check if position would cover target element
    const wouldCoverTarget = (pos) => {
      const tooltipTop = pos.top
      const tooltipBottom = pos.top + tooltipHeight
      const tooltipLeft = pos.left
      const tooltipRight = pos.left + tooltipWidth

      // Check if tooltip overlaps with target element
      return !(
        tooltipBottom < rect.top ||
        tooltipTop > rect.bottom ||
        tooltipRight < rect.left ||
        tooltipLeft > rect.right
      )
    }

    // Check if position is within viewport with margin
    const isWithinViewport = (pos) => {
      return (
        pos.left >= margin &&
        pos.left + tooltipWidth <= viewportWidth - margin &&
        pos.top >= margin &&
        pos.top + tooltipHeight <= viewportHeight - margin
      )
    }

    // Score each position (higher is better)
    const scorePosition = (pos, placement) => {
      let score = 0

      // Prefer original placement
      if (placement === (currentStep.value?.placement || 'bottom')) {
        score += 100
      }

      // Penalty for covering target
      if (wouldCoverTarget(pos)) {
        score -= 1000
      }

      // Penalty for being outside viewport
      if (!isWithinViewport(pos)) {
        score -= 500
      }

      // Bonus for being centered
      const centerDistance = Math.abs(
        pos.left + tooltipWidth / 2 - viewportWidth / 2
      )
      score += Math.max(0, 50 - centerDistance / 10)

      return score
    }

    // Find best position
    let bestPosition = positions.bottom
    let bestScore = -Infinity

    for (const [placement, pos] of Object.entries(positions)) {
      const score = scorePosition(pos, placement)
      if (score > bestScore) {
        bestScore = score
        bestPosition = pos
      }
    }

    // If best position still covers target, try to adjust it
    if (wouldCoverTarget(bestPosition)) {
      // Try to move tooltip away from target
      if (bestPosition.placement === 'bottom') {
        bestPosition.top = rect.bottom + offset + 50 // Extra space
      } else if (bestPosition.placement === 'top') {
        bestPosition.top = rect.top - tooltipHeight - offset - 50 // Extra space
      } else if (bestPosition.placement === 'left') {
        bestPosition.left = rect.left - tooltipWidth - offset - 50 // Extra space
      } else if (bestPosition.placement === 'right') {
        bestPosition.left = rect.right + offset + 50 // Extra space
      }
    }

    // Ensure tooltip stays within viewport
    bestPosition.left = Math.max(
      margin,
      Math.min(bestPosition.left, viewportWidth - tooltipWidth - margin)
    )
    bestPosition.top = Math.max(
      margin,
      Math.min(bestPosition.top, viewportHeight - tooltipHeight - margin)
    )

    // Final check: if tooltip is still too close to edges, force it to opposite side
    const isTooCloseToEdge = (pos) => {
      return (
        pos.left < margin + 50 ||
        pos.left + tooltipWidth > viewportWidth - margin - 50 ||
        pos.top < margin + 50 ||
        pos.top + tooltipHeight > viewportHeight - margin - 50
      )
    }

    if (isTooCloseToEdge(bestPosition)) {
      // Force to opposite side
      const oppositePlacement =
        {
          top: 'bottom',
          bottom: 'top',
          left: 'right',
          right: 'left',
        }[bestPosition.placement] || 'bottom'

      const oppositePos = positions[oppositePlacement]
      if (
        oppositePos &&
        !wouldCoverTarget(oppositePos) &&
        isWithinViewport(oppositePos)
      ) {
        bestPosition = oppositePos
      }
    }

    // Update tooltip placement and position
    tooltipPlacement.value = bestPosition.placement
    tooltipPosition.value = { top: bestPosition.top, left: bestPosition.left }
  }

  const start = () => {
    if (showOnlyOnce && guideStore.isTourCompleted(tourId)) {
      return
    }

    guideStore.startTour(tourId)
  }

  const next = async () => {
    if (currentStep.value?.afterShow) {
      await currentStep.value.afterShow()
    }

    if (isLastStep.value) {
      complete()
    } else {
      guideStore.nextStep()
    }
  }

  const previous = async () => {
    guideStore.previousStep()
  }

  const skip = () => {
    // Reset card selection when skipping tour
    resetCardSelection()
    guideStore.skipTour()
  }

  const complete = () => {
    // Reset card selection when completing tour
    resetCardSelection()
    guideStore.completeTour(tourId)
  }

  const resetCardSelection = () => {
    // Find and click the first card to reset selection
    const firstCard = document.querySelector('.stats-card-enrolled')
    if (firstCard) {
      firstCard.click()
    }
  }

  const reset = () => {
    guideStore.resetTour(tourId)
  }

  // Handle window resize
  const handleResize = () => {
    if (isActive.value && targetRect.value) {
      calculateTooltipPosition()
    }
  }

  // Handle scroll
  const handleScroll = () => {
    if (isActive.value && targetRect.value) {
      calculateTooltipPosition()
    }
  }

  // Watch for step changes
  watch(
    () => guideStore.currentStepIndex,
    async () => {
      if (isActive.value) {
        if (currentStep.value?.beforeShow) {
          await currentStep.value.beforeShow()
        }
        await updateTargetElement()
      }
    },
    { immediate: true }
  )

  // Watch for tour activation
  watch(isActive, async (active) => {
    if (active) {
      await updateTargetElement()
    }
  })

  // Lifecycle
  onMounted(() => {
    window.addEventListener('resize', handleResize)
    window.addEventListener('scroll', handleScroll, true)

    if (autoStart) {
      start()
    }
  })

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('scroll', handleScroll, true)
  })

  return {
    // State
    isActive,
    currentStep,
    currentStepNumber,
    totalSteps,
    isFirstStep,
    isLastStep,
    progress,
    targetRect,
    tooltipPosition,
    tooltipPlacement,

    // Methods
    start,
    next,
    previous,
    skip,
    complete,
    reset,
  }
}
