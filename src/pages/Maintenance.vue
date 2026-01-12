<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
import Tabs from '@/flowbite/Tabs.vue'
import 'flowbite'
import { getSysModulesAPI } from '@/https/sys-api.js'

import FlexbenCategoryTable from '@/components/Tables/FlexbenCategoryTable.vue'
import CivilStatusTable from '@/components/Tables/CivilStatusTable.vue'
import DependentRelationshipTable from '@/components/Tables/DependentRelationshipTable.vue'
import FlexbenPolicyTable from '@/components/Tables/FlexbenPolicyTable.vue'
import BenefitsGroups from '@/components/Tables/BenefitsGroups.vue'

import UserGuide from '@/components/UserGuide/UserGuide.vue'
import UserGuideTrigger from '@/components/UserGuide/UserGuideTrigger.vue'
import { useUserGuide } from '@/composables/useUserGuide.js'
import {
  flexbenCategoryTour,
  benefitsGroupsTour,
  civilStatusTour,
  dependentRelationshipTour,
  flexbenPolicyTour,
} from '@/config/tours.js'

const tabItems = ref([])
const currentTabName = ref('')

import { useSysStore } from '@/stores/systemStore.js'
const sysStore = useSysStore()
const { userPermittedMenus } = storeToRefs(sysStore)

// Tour configurations for each tab
const tourConfigs = {
  'flexben-category': {
    tour: flexbenCategoryTour,
    label: 'FlexBen Category Tour',
  },
  'benefits-groups': {
    tour: benefitsGroupsTour,
    label: 'Benefits Groups Tour',
  },
  'civil-status': {
    tour: civilStatusTour,
    label: 'Civil Status Tour',
  },
  'dependent-relationship': {
    tour: dependentRelationshipTour,
    label: 'Dependent Relationship Tour',
  },
  'flexben-policy': {
    tour: flexbenPolicyTour,
    label: 'FlexBen Policy Tour',
  },
}

// Get current tour config based on active tab
const currentTourConfig = computed(() => {
  return tourConfigs[currentTabName.value]
})

// Setup tour for FlexBen Category
const flexbenCategoryGuide = useUserGuide({
  tourId: flexbenCategoryTour.id,
  steps: flexbenCategoryTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Setup tour for Benefits Groups
const benefitsGroupsGuide = useUserGuide({
  tourId: benefitsGroupsTour.id,
  steps: benefitsGroupsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Setup tour for Civil Status
const civilStatusGuide = useUserGuide({
  tourId: civilStatusTour.id,
  steps: civilStatusTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Setup tour for Dependent Relationship
const dependentRelationshipGuide = useUserGuide({
  tourId: dependentRelationshipTour.id,
  steps: dependentRelationshipTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Setup tour for FlexBen Policy
const flexbenPolicyGuide = useUserGuide({
  tourId: flexbenPolicyTour.id,
  steps: flexbenPolicyTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Map of guides by tab
const guidesByTab = {
  'flexben-category': flexbenCategoryGuide,
  'benefits-groups': benefitsGroupsGuide,
  'civil-status': civilStatusGuide,
  'dependent-relationship': dependentRelationshipGuide,
  'flexben-policy': flexbenPolicyGuide,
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

const loadModules = async () => {
  try {
    await sysStore.fetchSysModules()

    const modules = userPermittedMenus.value

    if (Array.isArray(modules)) {
      const category = modules.find(
        (maintenance) => String(maintenance.module_category_id) === '3'
      )

      if (category?.sub_modules?.length) {
        tabItems.value = category.sub_modules.map((sub) => ({
          id: sub.path.split('/').pop(),
          label: sub.sub_module,
        }))

        currentTabName.value = tabItems.value[0].id
      }
    } else {
    }
  } catch (err) {
    // Failed to load sys-modules
  }
}

onMounted(loadModules)
</script>

<template>
  <ComponentsLayout>
    <Tabs :tabItems="tabItems" v-model="currentTabName">
      <template #flexben-category>
        <FlexbenCategoryTable />
      </template>

      <template #benefits-groups>
        <BenefitsGroups />
      </template>

      <template #civil-status>
        <CivilStatusTable />
      </template>

      <template #dependent-relationship>
        <DependentRelationshipTable />
      </template>

      <template #flexben-policy>
        <FlexbenPolicyTable />
      </template>
    </Tabs>

    <!-- Tour Button with Animations -->
    <UserGuideTrigger
      v-if="currentTourConfig"
      :tour-id="currentTourConfig.tour.id"
      :tooltip-text="`Need help? ${currentTourConfig.label}`"
      :show-fireworks-on-first-visit="false"
      :show-confetti-on-first-visit="false"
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
