<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
import Tabs from '@/flowbite/Tabs.vue'
import UserInfoTable from '@/components/Tables/UserInfoTable.vue'
import UserGroupTable from '@/components/Tables/UserGroupTable.vue'
import UserRoleTable from '@/components/Tables/UserRoleTable.vue'
import OtherSettingTable from '@/components/Tables/OtherSettingTable.vue'

import UserGuide from '@/components/UserGuide/UserGuide.vue'
import UserGuideTrigger from '@/components/UserGuide/UserGuideTrigger.vue'
import { useUserGuide } from '@/composables/useUserGuide.js'
import {
  userInformationTour,
  userRolesTour,
  userGroupsTour,
  otherSettingsTour,
} from '@/config/tours.js'

const tabItems = ref([])
const currentTabName = ref('')

import { useSysStore } from '@/stores/systemStore.js'
const sysStore = useSysStore()
const { userPermittedMenus } = storeToRefs(sysStore)

// Tour configurations for each tab
const tourConfigs = {
  information: {
    tour: userInformationTour,
    label: 'User Information Tour',
  },
  roles: {
    tour: userRolesTour,
    label: 'User Roles Tour',
  },
  groups: {
    tour: userGroupsTour,
    label: 'User Groups Tour',
  },
  'other-settings': {
    tour: otherSettingsTour,
    label: 'Other Settings Tour',
  },
}

// Get current tour config based on active tab
const currentTourConfig = computed(() => {
  return tourConfigs[currentTabName.value]
})

// Setup tour for User Information
const userInfoGuide = useUserGuide({
  tourId: userInformationTour.id,
  steps: userInformationTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Setup tour for User Roles
const userRolesGuide = useUserGuide({
  tourId: userRolesTour.id,
  steps: userRolesTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Setup tour for User Groups
const userGroupsGuide = useUserGuide({
  tourId: userGroupsTour.id,
  steps: userGroupsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Setup tour for Other Settings
const otherSettingsGuide = useUserGuide({
  tourId: otherSettingsTour.id,
  steps: otherSettingsTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

// Map of guides by tab
const guidesByTab = {
  information: userInfoGuide,
  roles: userRolesGuide,
  groups: userGroupsGuide,
  'other-settings': otherSettingsGuide,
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
        (Maintenance) => String(Maintenance.module) === 'User Management'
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
  } catch (err) {}
}

onMounted(loadModules)
</script>

<template>
  <ComponentsLayout>
    <Tabs :tabItems="tabItems" v-model="currentTabName">
      <template #information>
        <UserInfoTable />
      </template>

      <template #groups>
        <UserGroupTable />
      </template>

      <template #roles>
        <UserRoleTable />
      </template>

      <template #other-settings>
        <OtherSettingTable />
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
