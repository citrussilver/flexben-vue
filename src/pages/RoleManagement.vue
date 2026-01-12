<script setup>
import { ref, onMounted } from 'vue'

import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
import Tabs from '@/flowbite/Tabs.vue'
import Title from '@/components/Title.vue'
import InnerTitle from '@/components/InnerTitle.vue'
import DataTable from '@/components/DataTable.vue'
import appConstants from '@/constants/index.js'
import { useTableColumns } from '@/composables/useTableCols.js'

const { generateColumns } = useTableColumns()

import { useRoleManagementStore } from '@/stores/roleManagementStore.js'
const roleManagementStore = useRoleManagementStore()

const { fetchAllRoles } = roleManagementStore

const roleColumns = ref([])
const roles = ref([])

onMounted(async () => {
  await fetchAllRoles()
  roles.value = roleManagementStore.roles

  // Excluding keys you don't is also possible
  roleColumns.value = generateColumns(roles.value, ['is_active', 'is_deleted'])
})
</script>
<template>
  <ComponentsLayout>
    <Title> Role management </Title>
    <Tabs :tabItems="appConstants.USER_MGMT_TAB_MENUS">
      <template #info>
        <DataTable
          :cols="roleColumns"
          :rows="roles"
          filterField="role_level"
          selectable
          @selection-change=""
        />
      </template>

      <template #group>
        <DataTable
          :cols="appConstants.TEST_TABLE_2_COLS"
          :rows="appConstants.TEST_TABLE_2_DATA"
          filterField="category"
          selectable
          @selection-change="handleSelectionChange"
        />
      </template>

      <template #roles>
        <DataTable
          :cols="appConstants.TEST_TABLE_3_COLS"
          :rows="appConstants.TEST_TABLE_3_DATA"
          filterField="category"
          selectable
          @selection-change="handleSelectionChange"
        />
      </template>
    </Tabs>
  </ComponentsLayout>
</template>
