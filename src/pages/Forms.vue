<script setup>
import {
  ref,
  watch,
  onMounted,
  onBeforeUnmount,
  computed,
  defineAsyncComponent,
} from 'vue'
import { storeToRefs } from 'pinia'
import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
import Tabs from '@/flowbite/Tabs.vue'
import 'flowbite'

import DefaultPointsTable from '@/components/Tables/DefaultPointsTable.vue'
import LifeInsuranceTable from '@/components/Tables/LifeInsuranceTable.vue'
import BenefitsEnrollmentForm from '@/components/Forms/BenefitEnrollmentForms/BenefitsEnrollmentForm.vue'
import UploadingOfPointsTable from '@/components/Tables/UploadingOfPointsTable.vue'
import EnrolledFlexbenTable from '@/components/Tables/EnrolledFlexbenTable.vue'
import DependentsTable from '@/components/Tables/DependentsTable.vue'
import HistoryTable from '@/components/Tables/HistoryTable.vue'

// Dynamic imports for code splitting
const EnrolledDependentsTable = defineAsyncComponent(
  () => import('@/components/Tables/EnrolledDependentsTable.vue')
)

import UserGuide from '@/components/UserGuide/UserGuide.vue'
import UserGuideTrigger from '@/components/UserGuide/UserGuideTrigger.vue'
import { useUserGuide } from '@/composables/useUserGuide.js'
import {
  defaultPointsTour,
  flexbenYearsTour,
  uploadingOfPointsTour,
  benefitsEnrollmentFormTour,
  enrolledDependentsTour,
  enrolledEmployeesTour,
  dependentsTour,
  flexbenHistoryTour,
} from '@/config/tours.js'

const tabItems = ref([])
const currentTabName = ref('')
const selectedRate = ref(1) // 1 = Default Points, 2 = Life Insurance

// Tour configurations for each tab
const tourConfigs = {
  'default-points': {
    tour: defaultPointsTour,
    label: 'Default Points Tour',
  },
  'flexben-years': {
    tour: flexbenYearsTour,
    label: 'FlexBen Years Tour',
  },
  'uploading-of-points': {
    tour: uploadingOfPointsTour,
    label: 'Uploading of Points Tour',
  },
  'flexben-enrollment-form': {
    tour: benefitsEnrollmentFormTour,
    label: 'Enrollment Form Tour',
  },
  'enrolled-dependents': {
    tour: enrolledDependentsTour,
    label: 'Enrolled Dependents Tour',
  },
  'enrolled-flexben': {
    tour: enrolledEmployeesTour,
    label: 'Enrolled Employees Tour',
  },
  dependents: {
    tour: dependentsTour,
    label: 'Dependents Tour',
  },
  'flexben-history': {
    tour: flexbenHistoryTour,
    label: 'FlexBen History Tour',
  },
}

// Get current tour config based on active tab
const currentTourConfig = computed(() => {
  return tourConfigs[currentTabName.value]
})

// Setup tours for each tab
const defaultPointsGuide = useUserGuide({
  tourId: defaultPointsTour.id,
  steps: defaultPointsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const flexbenYearsGuide = useUserGuide({
  tourId: flexbenYearsTour.id,
  steps: flexbenYearsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const uploadingOfPointsGuide = useUserGuide({
  tourId: uploadingOfPointsTour.id,
  steps: uploadingOfPointsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const benefitsEnrollmentFormGuide = useUserGuide({
  tourId: benefitsEnrollmentFormTour.id,
  steps: benefitsEnrollmentFormTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const enrolledDependentsGuide = useUserGuide({
  tourId: enrolledDependentsTour.id,
  steps: enrolledDependentsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const enrolledEmployeesGuide = useUserGuide({
  tourId: enrolledEmployeesTour.id,
  steps: enrolledEmployeesTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const dependentsGuide = useUserGuide({
  tourId: dependentsTour.id,
  steps: dependentsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const flexbenHistoryGuide = useUserGuide({
  tourId: flexbenHistoryTour.id,
  steps: flexbenHistoryTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Map of guides by tab
const guidesByTab = {
  'default-points': defaultPointsGuide,
  'flexben-years': flexbenYearsGuide,
  'uploading-of-points': uploadingOfPointsGuide,
  'flexben-enrollment-form': benefitsEnrollmentFormGuide,
  'enrolled-dependents': enrolledDependentsGuide,
  'enrolled-flexben': enrolledEmployeesGuide,
  dependents: dependentsGuide,
  'flexben-history': flexbenHistoryGuide,
}

// Get current guide based on active tab
const currentGuide = computed(() => {
  return guidesByTab[currentTabName.value]
})

// Computed guide props for the current tab
const guideProps = computed(() => {
  const guide = currentGuide.value
  if (!guide) return null

  return {
    isActive: guide.isActive.value,
    currentStep: guide.currentStep.value,
    currentStepNumber: guide.currentStepNumber.value,
    totalSteps: guide.totalSteps.value,
    isFirstStep: guide.isFirstStep.value,
    isLastStep: guide.isLastStep.value,
    progress: guide.progress.value,
    targetRect: guide.targetRect.value,
    tooltipPosition: guide.tooltipPosition.value,
    tooltipPlacement: guide.tooltipPlacement.value,
  }
})

// Start tour for current tab
const startCurrentTabTour = () => {
  const guide = currentGuide.value
  if (guide) {
    guide.start()
  }
}

import FlexbenYearTable from '@/components/Tables/FlexbenYearTable.vue'

import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

import { useSysStore } from '@/stores/systemStore.js'
const sysStore = useSysStore()
const { userPermittedMenus } = storeToRefs(sysStore)

const loadModules = async () => {
  try {
    await sysStore.fetchSysModules()

    const modules = userPermittedMenus.value

    if (Array.isArray(modules)) {
      const category = modules.find(
        (Maintenance) => String(Maintenance.module) === 'Enrollment'
      )

      if (category?.sub_modules?.length) {
        tabItems.value = category.sub_modules
          .map((sub) => ({
            id: sub.path.split('/').pop(),
            label: sub.sub_module,
          }))
          // temporary exclude reset-form-approval
          .filter((tab) => tab.id !== 'reset-form-approval')

        const tabFromUrl = route.query.tab
        const availableTabIds = tabItems.value.map((tab) => tab.id)

        // console.log('>> [Forms] availableTabIds:', availableTabIds)

        if (tabFromUrl && availableTabIds.includes(tabFromUrl)) {
          currentTabName.value = tabFromUrl
        } else {
          currentTabName.value = tabItems.value[0]?.id || ''
        }
      } else {
        console.warn('>> [Forms] Category found but no sub_modules:', category)
      }
    } else {
      console.warn(
        '>> [Forms] Modules is not an array:',
        typeof modules,
        modules
      )
    }
  } catch (err) {
    console.error('>> [Forms] Failed to load sys-modules:', err)
  }
}

const switchToTab = (tabId) => {
  currentTabName.value = tabId

  setTimeout(() => {
    if (route.name === 'flexben-benefit-forms' && route.query.tab) {
      router.replace({
        name: 'flexben-benefit-forms',
        query: {},
      })
    }
  }, 500)
}

watch(
  () => route.query.tab,
  (newTab, oldTab) => {
    if (newTab) {
      switchToTab(newTab)
    }
  },
  { immediate: true }
)

onMounted(loadModules)

onBeforeUnmount(() => {
  if (route.name === 'flexben-benefit-forms' && route.query.tab) {
    window.history.replaceState({}, '', window.location.pathname)
  }
})
</script>

<template>
  <ComponentsLayout>
    <Tabs :tabItems="tabItems" v-model="currentTabName">
      <template #default-points>
        <DefaultPointsTable
          v-if="selectedRate === 1"
          v-model:rate="selectedRate"
        />
        <LifeInsuranceTable
          v-else-if="selectedRate === 2"
          v-model:rate="selectedRate"
          :selectedCategory="currentTabName"
        />
      </template>

      <template #flexben-years>
        <FlexbenYearTable />
      </template>

      <template #uploading-of-points>
        <UploadingOfPointsTable />
      </template>

      <template #flexben-enrollment-form>
        <BenefitsEnrollmentForm />
      </template>

      <template #enrolled-dependents>
        <EnrolledDependentsTable />
      </template>

      <template #enrolled-flexben>
        <EnrolledFlexbenTable />
      </template>

      <template #dependents>
        <DependentsTable />
      </template>

      <template #flexben-history>
        <HistoryTable />
      </template>
    </Tabs>

    <!-- Tour Button with Animations -->
    <UserGuideTrigger
      v-if="currentTourConfig"
      :tour-id="currentTourConfig.tour.id"
      :tooltip-text="`Need help? ${currentTourConfig.label}`"
      :show-fireworks-on-first-visit="
        currentTabName === 'flexben-enrollment-form'
      "
      :show-confetti-on-first-visit="
        currentTabName === 'flexben-enrollment-form'
      "
      :show-pulse-on-first-visit="true"
      @start-tour="startCurrentTabTour"
      @stop-tour="currentGuide?.skip()"
    />

    <!-- User Guide Component for current tab -->
    <UserGuide
      v-if="guideProps"
      v-bind="guideProps"
      @next="currentGuide?.next()"
      @previous="currentGuide?.previous()"
      @skip="currentGuide?.skip()"
      @goToStep="(index) => currentGuide?.goToStep?.(index)"
    />
  </ComponentsLayout>
</template>
