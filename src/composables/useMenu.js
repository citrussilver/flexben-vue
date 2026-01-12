// useMenu.js (composable)

import { ref } from 'vue'

export const useMenu = (sidebarMenuEntries, modules) => {
  // Check if sidebarMenuEntries and modules are valid arrays
  if (!Array.isArray(sidebarMenuEntries) || !Array.isArray(modules)) {
    return { updatedModules: ref([]) } // Return empty array if invalid
  }

  const mergeSvgIconsToModules = () => {
    sidebarMenuEntries.forEach((entry) => {
      modules.forEach((module) => {
        if (module.path === entry.svgName) {
          module.icon = entry.svgIcon // Add svgIcon to the module
          module.sub_modules.forEach((subModule) => {
            if (subModule.path === entry.svgName) {
              subModule.icon = entry.svgIcon // Add svgIcon to the submodule
            }
          })
        }
      })
    })
    return modules // Return the modified modules
  }

  const updatedModules = ref(mergeSvgIconsToModules())
  return {
    updatedModules,
  }
}
