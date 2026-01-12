<!-- 
 * DataTable.vue - DataTable with action buttons UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Oct. 16, 2025 - DataTable optimized for pagination endpoint
 -->
<script setup>
import { ref, computed, watch, inject } from 'vue'

const emit = defineEmits([
  'selection-change',
  'view-row',
  'edit-row',
  'delete-row',
  'update:checkedRows',
  'page-change',
  'page-size-change',
  'search-change',
])

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import AnimatedButton from '@/components/Buttons/AnimatedButton.vue'

// Props
const props = defineProps({
  rows: {
    type: Array,
    default: () => [],
  },
  cols: {
    type: Array,
    default: () => [],
  },
  rowKey: {
    type: String,
    default: 'id',
  },
  filterField: {
    type: String,
    default: '',
  },
  hasActions: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  search: {
    type: String,
    default: '',
  },
  checkboxEnabled: {
    type: Boolean,
    default: false,
  },
  editDeleteAction: {
    type: Boolean,
    default: false,
  },
  checkedRows: {
    type: Array,
    default: () => [],
  },
  isRowSelectable: {
    type: Function,
    default: null,
  },
  leftsidedPagination: {
    type: Boolean,
    default: false,
  },
  actions: {
    type: Array,
    default: () => [], // no actions by default
  },
  inlineBadge: {
    type: String,
    default: '',
  },
  // Server-side pagination props
  serverSidePagination: {
    type: Boolean,
    default: false,
  },
  totalRecords: {
    type: Number,
    default: 0,
  },
  currentPage: {
    type: Number,
    default: 1,
  },
  pageSize: {
    type: Number,
    default: 10,
  },
})

// refs vars - vue reactive variables
const currentPage = ref(1)

const selectedCategory = ref('')
const rowsPerPage = ref(10)
const searchQuery = ref('')

const dataTableRowsPerPage = [5, 10, 25, 50, 100]

// Server-side pagination state
const internalCurrentPage = ref(1)
const internalRowsPerPage = ref(10)

// For checkboxes
// const selectedRows = ref([]);

const selectedRows = ref([...props.checkedRows])

function onRowSelect(rows) {
  emit('selection-change', rows)
}

// reset currentPage to 1 when searchQuery changes:
watch(searchQuery, () => {
  currentPage.value = 1
})

// Reset to first page when rows per page changes
watch(rowsPerPage, () => {
  currentPage.value = 1
})

watch(
  () => props.checkedRows,
  (newVal) => {
    // This deep watch is crucial for handling array mutations from the parent
    selectedRows.value = newVal
  },
  { deep: true }
)

// Get unique categories
// const uniqueCategories = computed(() => {
//   const categories = props.rows.map(row => row.category)
//   return [...new Set(categories)]
// })

const uniqueFilterOptions = computed(() => {
  if (!props.filterField || !Array.isArray(props.rows)) return []
  const values = props.rows.map((row) => row[props.filterField]).filter(Boolean)
  return [...new Set(values)]
})

const selectedFilterValue = ref('')

// Filter by category, global search in all columns
const filteredRows = computed(() => {
  if (!props.search) return props.rows
  const query = props.search.toLowerCase()
  return props.rows.filter((row) =>
    Object.values(row).some((val) => String(val).toLowerCase().includes(query))
  )
})

// Sort rows
const sortedRows = computed(() => {
  if (!sortKey.value) return filteredRows.value

  return [...filteredRows.value].sort((a, b) => {
    const valA = a[sortKey.value]
    const valB = b[sortKey.value]
    if (valA == null || valB == null) return 0
    if (typeof valA === 'number' && typeof valB === 'number') {
      return sortAsc.value ? valA - valB : valB - valA
    }
    return sortAsc.value
      ? String(valA).localeCompare(String(valB))
      : String(valB).localeCompare(String(valA))
  })
})

// Paginate
const paginatedRows = computed(() => {
  if (props.serverSidePagination) {
    // For server-side pagination, use the rows directly as they're already paginated
    return props.rows
  } else {
    // For client-side pagination, slice the sorted rows
    const start = (currentPage.value - 1) * rowsPerPage.value
    return sortedRows.value.slice(start, start + rowsPerPage.value)
  }
})

const totalPages = computed(() => {
  if (props.serverSidePagination) {
    return Math.ceil(props.totalRecords / props.pageSize)
  } else {
    return Math.ceil(sortedRows.value.length / rowsPerPage.value)
  }
})

const paginatedPages = computed(() => {
  const pages = []
  const total = totalPages.value
  const current = props.serverSidePagination
    ? props.currentPage
    : currentPage.value
  const pageRange = 2 // Number of pages to show around the current page

  // Always show the first page
  pages.push(1)

  // Ellipsis if there's a gap after the first page
  if (current > pageRange + 2) {
    pages.push('...')
  }

  // Pages around the current page
  for (
    let i = Math.max(2, current - pageRange);
    i <= Math.min(total - 1, current + pageRange);
    i++
  ) {
    pages.push(i)
  }

  // Ellipsis if there's a gap before the last page
  if (current < total - pageRange - 1) {
    pages.push('...')
  }

  // Always show the last page if there is more than one page
  if (total > 1) {
    pages.push(total)
  }

  // Remove duplicates that might occur if ranges overlap (e.g., for few total pages)
  return [...new Set(pages)]
})

// For sorting
const sortKey = ref('')
const sortAsc = ref(true)

// Sorting Actions
const toggleSort = (col) => {
  // apply sorting only to columns that have sortable: true
  if (!col.sortable) return

  if (sortKey.value === col.key) {
    sortAsc.value = !sortAsc.value
  } else {
    sortKey.value = col.key
    sortAsc.value = true
  }
}

const toggleRow = (row) => {
  const key = props.rowKey
  const exists = selectedRows.value.some((r) => r[key] === row[key])

  if (exists) {
    selectedRows.value = selectedRows.value.filter((r) => r[key] !== row[key])
  } else {
    selectedRows.value.push(row)
  }

  // Emit event to update the parent's v-model
  emit('update:checkedRows', selectedRows.value)
}

// All row IDs from the current page
const visibleRowIds = computed(() => paginatedRows.value.map((row) => row.id))

// A computed property for rows on the current page that are actually selectable
const visibleSelectableRows = computed(() => {
  if (!props.isRowSelectable) {
    return paginatedRows.value // If no filter function, all are selectable
  }
  return paginatedRows.value.filter(props.isRowSelectable)
})

// Computed property to check if all rows on the current page are selected
const allChecked = computed(() => {
  if (visibleSelectableRows.value.length === 0) return false
  return visibleSelectableRows.value.every((row) => isRowSelected(row))
})

// Computed property for the indeterminate state of the "select all" checkbox
const isIndeterminate = computed(() => {
  const hasSelection = paginatedRows.value.some((row) => isRowSelected(row))
  return hasSelection && !allChecked.value
})

// Toggle selection for all visible rows on the current page
const toggleAllVisible = () => {
  const key = props.rowKey
  // Use only the rows that are actually selectable
  const rowsToToggle = visibleSelectableRows.value
  const allVisibleSelected = allChecked.value

  if (allVisibleSelected) {
    // Deselect all visible AND selectable rows
    const keysToDeselect = new Set(rowsToToggle.map((r) => r[key]))
    selectedRows.value = selectedRows.value.filter(
      (r) => !keysToDeselect.has(r[key])
    )
  } else {
    // Select all visible, selectable rows that aren't already selected
    const newSelections = rowsToToggle.filter((row) => !isRowSelected(row))
    selectedRows.value.push(...newSelections)
  }
  // Emit event to update the parent's v-model
  emit('update:checkedRows', selectedRows.value)
}

const isRowSelected = (row) => {
  return selectedRows.value.some((r) => r[props.rowKey] === row[props.rowKey])
}

const toggleAll = (checked) => {
  if (checked) {
    selected.value = [...props.rows]
  } else {
    selected.value = []
  }
  emit('selection-change', [...selected.value])
}

const deleteBulkSelected = async (rows) => {
  const confirmed = await showModal(
    'Are you sure you want to delete the selected items?',
    '', // modalMiscMsg
    'error',
    true // confirmation flag
  )
  if (confirmed) {
    // proceed to delete logic here
  }
}

// for showing props.cols anywhere
// const getLabel = (key) => props.cols.find(col => col.key === key)?.label || key

const buildRowDetails = (row) => {
  return props.cols
    .filter((col) => col.key in row && col.label) // only visible + valid keys
    .slice(0, 2) // limit to 2
    .map((col) => `${col.label}: ${row[col.key]}`)
    .join('<br>')
  // return Object.keys(row)
  //   .filter(key => getLabel(key)) // optional: only include columns that exist in `cols`
  //   .map(key => `${getLabel(key)}: ${row[key]}`)
  //   .join('<br>')
}

const viewSelectedRow = (row) => {
  emit('view-row', row)
}

const editSelectedRow = (row) => {
  emit('edit-row', row)
}

const deleteSelectedRow = (row) => {
  emit('delete-row', row)
}

const total = computed(() => {
  if (props.serverSidePagination) {
    return props.totalRecords
  } else {
    return sortedRows.value.length
  }
}) // total records based on table data
const sizes = [10, 25, 50] // dropdown options

// computed start/end numbers
const start = computed(() => {
  if (props.serverSidePagination) {
    return (props.currentPage - 1) * props.pageSize + 1
  } else {
    return (currentPage.value - 1) * rowsPerPage.value + 1
  }
})
const end = computed(() => {
  if (props.serverSidePagination) {
    return Math.min(props.currentPage * props.pageSize, total.value)
  } else {
    return Math.min(currentPage.value * rowsPerPage.value, total.value)
  }
})

const actionLabel = computed(() => {
  if (!props.hasActions) return ''
  return props.actions.length === 1 ? 'Action' : 'Actions'
})

// Pagination event handlers
const handlePageChange = (page) => {
  if (props.serverSidePagination) {
    emit('page-change', page)
  } else {
    currentPage.value = page
  }
}

const handlePageSizeChange = (size) => {
  if (props.serverSidePagination) {
    emit('page-size-change', size)
  } else {
    rowsPerPage.value = size
    currentPage.value = 1
  }
}

const handleSearchChange = (query) => {
  if (props.serverSidePagination) {
    emit('search-change', query)
  } else {
    searchQuery.value = query
  }
}

// Debug watcher to see what props are being passed
// watch(
//   () => [
//     props.serverSidePagination,
//     props.totalRecords,
//     props.currentPage,
//     props.pageSize,
//   ],
//   ([serverSide, total, current, pageSize]) => {
//   },
//   { immediate: true }
// )
</script>

<template>
  <div class="h-full flex flex-col">
    <!-- TEST to show selected rows -->
    <!-- <pre class="text-xs text-gray-500 dark:text-gray-400">Selected: {{ selectedRows }}</pre> -->
    <!-- Actions Slot -->
    <!-- <div v-if="$slots.actions" class="mb-4">
       <slot name="actions" :selected-rows="selectedRows" />
     </div> -->
    <!-- Table Content Area (Scrollable) -->
    <div
      class="flex-1 min-h-0 flex flex-col"
      :style="{
        maxHeight: props.rows.length <= 5 ? 'none' : 'calc(100% - 60px)',
      }"
    >
      <div
        class="flex flex-col md:flex-row md:items-center justify-between gap-[1rem] mb-2"
      >
        <div class="flex flex-col sm:flex-row gap-[1rem]">
          <!-- Bulk Action button -->
          <!-- Bulk Delete -->
          <!-- <AnimatedButton
           :disabled="selectedRows.length === 0"
           color="red-600"
           @click="deleteBulkSelected(selectedRows)"
         >
           <svg
             class="w-6 h-6 text-white dark:text-white"
             aria-hidden="true"
             xmlns="http://www.w3.org/2000/svg"
             width="24"
             height="24"
             fill="none"
             viewBox="0 0 24 24"
           >
             <path
               stroke="currentColor"
               stroke-linecap="round"
               stroke-linejoin="round"
               stroke-width="2"
               d="M5 7h14m-9 3v8m4-8v8M10 3h4a1 1 0 0 1 1 1v3H9V4a1 1 0 0 1 1-1ZM6 7h12v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7Z"
             />
           </svg>
           <span class="sr-only">Delete Selected</span>
         </AnimatedButton> -->
          <!-- Search input -->
          <div class="w-full sm:max-w-xs">
            <!-- <label for="search" class="block mb-1 text-sm font-medium text-gray-900 dark:text-white">
             Search
           </label> -->
            <!-- <div class="flex items-center">
             <input
               type="text"
               id="search"
               v-model="searchQuery"
               placeholder="Search table..."
               class="w-64 text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 p-2.5 bg-gray-50 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
             />
 
             <button
               type="submit"
               class="p-2.5 ml-2 text-sm font-medium text-white bg-blue-700 rounded-lg border border-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
             >
               <svg
                 class="w-4 h-4"
                 aria-hidden="true"
                 xmlns="http://www.w3.org/2000/svg"
                 fill="none"
                 viewBox="0 0 20 20"
               >
                 <path
                   stroke="currentColor"
                   stroke-linecap="round"
                   stroke-linejoin="round"
                   stroke-width="2"
                   d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z"
                 />
               </svg>
               <span class="sr-only">Search</span>
             </button>
           </div> -->
          </div>
        </div>
        <!-- div wrapper - Category and Rows per page selector -->
        <div class="flex items-center justify-between">
          <!-- Category Filter -->
          <!-- Filter Dropdown (Dynamic field) -->
          <!-- <div v-if="filterField && uniqueFilterOptions.length" class="w-fit">
           <select
             v-model="selectedFilterValue"
             class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-52 p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
           >
             <option value="">All</option>
             <option
               v-for="option in uniqueFilterOptions"
               :key="option"
               :value="option"
             >
               {{ option }}
             </option>
           </select>
         </div> -->
          <!-- <div class="w-fit">
           <select
             v-model="selectedCategory"
             class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg
                   focus:ring-blue-500 focus:border-blue-500 block w-52 p-2.5
                   dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
           >
             <option value="">All Categories</option>
             <option v-for="cat in uniqueCategories" :key="cat" :value="cat">
               {{ cat }}
             </option>
           </select>
         </div> -->
          <!-- Rows per page selector -->
          <!-- <div
           class="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"
         >
           <label for="rows-per-page" class="ml-1">Show</label>
           <select
             id="rows-per-page"
             v-model.number="rowsPerPage"
             class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
           >
             <option
               v-for="rowsPerPage in dataTableRowsPerPage"
               :value="rowsPerPage"
             >
               {{ rowsPerPage }}
             </option>
           </select>
           <svg
             class="w-6 h-6 text-gray-500 dark:text-white"
             aria-hidden="true"
             xmlns="http://www.w3.org/2000/svg"
             width="24"
             height="24"
             fill="none"
             viewBox="0 0 24 24"
           >
             <path
               stroke="currentColor"
               stroke-width="2"
               d="M3 11h18M3 15h18m-9-4v8m-8 0h16a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Z"
             />
           </svg>
           <span class="sr-only">entries per page</span>
         </div> -->
        </div>
      </div>
      <!-- Table -->
      <div
        class="relative overflow-x-auto sm:rounded-lg -mx-2 sm:mx-0 flex-1 min-h-0"
        :class="{
          'flex-none': props.rows.length <= 5,
        }"
      >
        <table
          class="w-full text-xs sm:text-sm text-left rtl:text-right text-gray-500 dark:text-gray-400 min-w-[600px]"
        >
          <thead
            class="text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-400"
          >
            <template v-if="loading">
              <tr>
                <td class="px-4 py-2">
                  <div class="pt-4 border-b-1 border-gray-100">
                    <div class="flex justify-between mb-2.5">
                      <div
                        class="h-2 w-5 bg-gray-300 rounded-full dark:bg-gray-600"
                      ></div>
                      <div
                        class="h-2 w-27 bg-gray-300 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-27 bg-gray-300 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-27 bg-gray-300 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-27 bg-gray-300 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-27 bg-gray-300 rounded-full dark:bg-gray-700"
                      ></div>
                    </div>
                  </div>
                </td>
                <td v-if="hasActions" class="px-4 py-2">
                  <div class="pt-4 border-b-1 border-gray-100">
                    <div class="flex justify-center mb-2.5">
                      <div
                        class="h-2.5 w-24 bg-gray-300 rounded-full dark:bg-gray-600"
                      ></div>
                    </div>
                  </div>
                </td>
              </tr>
              <span class="sr-only">Skeleton Loading...</span>
            </template>
            <template v-else>
              <tr class="border-b border-gray-300">
                <th class="px-2 sm:px-4 py-3" v-if="checkboxEnabled">
                  <div class="flex items-center">
                    <!-- <input
                     class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 dark:focus:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                     type="checkbox"
                     @change="(e) => toggleAll(e.target.checked)"
                   /> -->

                    <input
                      type="checkbox"
                      class="w-4 h-4 text-blue-600 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 dark:focus:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                      :checked="allChecked"
                      :indeterminate.prop="isIndeterminate"
                      @change="toggleAllVisible"
                    />
                    <!-- <input
                     id="checkbox-all-search"
                     type="checkbox"
                     :checked="allChecked"
                     :indeterminate="isIndeterminate"
                     @change="toggleAllVisible"
                     class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 dark:focus:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                   /> -->
                    <label for="checkbox-all-search" class="sr-only"
                      >checkbox</label
                    >
                  </div>
                </th>
                <th class="px-2 sm:px-4 py-3">#</th>

                <!-- <th
                 v-for="col in cols"
                 :key="col.key"
                 :class="['px-6 py-3 select-none', col.class]"
                 @click="toggleSort(col)"
               > -->
                <th
                  v-for="col in cols"
                  :key="col.key"
                  :class="['px-3 sm:px-6 py-3 select-none', col.class]"
                >
                  <div class="flex items-center">
                    {{ col.label }}
                    <div v-if="col.sortable === true" class="ml-1">
                      <!-- <span v-if="sortKey === col.key">
                       {{ sortAsc ? "▲" : "▼" }}
                     </span>
                     <svg
                       v-else
                       class="w-3 h-3 ms-1.5"
                       aria-hidden="true"
                       xmlns="http://www.w3.org/2000/svg"
                       fill="currentColor"
                       viewBox="0 0 24 24"
                     >
                       <path
                         d="M8.574 11.024h6.852a2.075 2.075 0 0 0 1.847-1.086 1.9 1.9 0 0 0-.11-1.986L13.736 2.9a2.122 2.122 0 0 0-3.472 0L6.837 7.952a1.9 1.9 0 0 0-.11 1.986 2.074 2.074 0 0 0 1.847 1.086Zm6.852 1.952H8.574a2.072 2.072 0 0 0-1.847 1.087 1.9 1.9 0 0 0 .11 1.985l3.426 5.05a2.123 2.123 0 0 0 3.472 0l3.427-5.05a1.9 1.9 0 0 0 .11-1.985 2.074 2.074 0 0 0-1.846-1.087Z"
                       />
                     </svg> -->
                    </div>
                  </div>
                </th>
                <th v-if="hasActions" class="text-center px-2 sm:px-4">
                  {{ actionLabel }}
                </th>
              </tr>
            </template>
          </thead>
          <tbody>
            <template v-if="loading">
              <tr v-for="n in 5" :key="'skeleton-' + n">
                <td class="px-4 py-2">
                  <div class="pt-4 border-b-1 border-gray-100">
                    <div class="flex justify-between mb-2.5">
                      <div
                        class="h-2 w-5 bg-gray-300 rounded-full dark:bg-gray-600"
                      ></div>
                      <div
                        class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
                      ></div>
                      <div
                        class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
                      ></div>
                    </div>
                    <!-- <div class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-700 w-12"></div> -->
                  </div>
                </td>
                <td v-if="hasActions" class="px-4 py-2">
                  <div class="pt-4 border-b-1 border-gray-100">
                    <div class="flex justify-center mb-2.5">
                      <div
                        class="h-2 w-10 bg-gray-200 rounded-full dark:bg-gray-700"
                      ></div>
                    </div>
                  </div>
                </td>
              </tr>
              <span class="sr-only">Skeleton Loading...</span>
            </template>
            <template v-else>
              <tr
                v-for="(row, index) in paginatedRows"
                key="row[rowKey]"
                class="bg-white border-b odd:bg-white text-black dark:text-white odd:dark:bg-gray-600 even:dark:bg-gray-800 dark:bg-gray-800 dark:border-gray-700 border-gray-200 dark:hover:bg-shadow-blue hover:text-black-choco dark:hover:text-white"
              >
                <td class="px-2 sm:px-4 py-2" v-if="checkboxEnabled">
                  <!-- <input
                   class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 dark:focus:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                   type="checkbox"
                   :checked="selected.some((r) => r.id === row.id)"
                   @change="() => toggleRow(row)"
                 /> -->

                  <input
                    type="checkbox"
                    v-if="!isRowSelectable || isRowSelectable(row)"
                    class="w-4 h-4 text-blue-600 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 dark:focus:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                    :checked="isRowSelected(row)"
                    @change="toggleRow(row)"
                  />
                  <!-- <input
                   type="checkbox"
                   :value="row.id"
                   :disabled="row.disabled"
                   class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 dark:focus:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                   :checked="selectedRows.includes(row.id)"
                   @change="toggleRow(row.id)"
                 /> -->
                </td>
                <td class="px-2 sm:px-4 py-2">
                  {{
                    props.serverSidePagination
                      ? (Number(props.currentPage) - 1) *
                          Number(props.pageSize) +
                        index +
                        1
                      : (Number(currentPage) - 1) * Number(rowsPerPage) +
                        index +
                        1
                  }}
                </td>

                <td
                  v-for="col in cols"
                  :key="col.key"
                  :class="['px-3 sm:px-6 py-4', 'text-left', col.class]"
                >
                  <template v-if="col.key === 'avatar'">
                    <img
                      :src="row[col.key]"
                      alt="avatar"
                      class="w-8 h-8 rounded-full object-cover"
                    />
                  </template>
                  <template v-else-if="col.key === 'is_active'">
                    <span
                      :class="[
                        'inline-flex items-center px-8 py-0.5 rounded text-xs font-medium',
                        row.is_active === '1' || row.is_active === 1
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                          : row.is_active === '0' || row.is_active === 0
                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
                      ]"
                    >
                      {{
                        row.is_active === '1' || row.is_active === 1
                          ? 'Active'
                          : 'Inactive'
                      }}
                    </span>
                  </template>

                  <template v-else-if="col.key === 'form_status'">
                    <span
                      :class="[
                        'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium',
                        row.form_status?.toLowerCase() === 'submitted'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                          : row.form_status?.toLowerCase() === 'draft'
                            ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
                      ]"
                    >
                      {{ row.form_status }}
                    </span>
                  </template>

                  <template v-else-if="col.formatter">
                    <span v-html="col.formatter(row[col.key], row)"></span>
                  </template>
                  <template
                    v-else-if="
                      typeof row[col.key] === 'object' && row[col.key] !== null
                    "
                  >
                    {{ row[col.key][col.subKey || 'name'] }}
                  </template>
                  <template v-else>
                    <span
                      v-if="
                        col.key === 'description' &&
                        (row.is_default === '1' || row.is_default === 1)
                      "
                      v-html="
                        `${row.description} <span class='ml-1 bg-purple-100 rounded-lg px-2 text-xs text-purple-800'>Default ${props.inlineBadge}</span>`
                      "
                    ></span>
                    <span v-else>{{ row[col.key] }}</span>
                  </template>
                </td>
                <td class="px-3 sm:px-6 py-4" v-if="hasActions">
                  <div class="flex justify-center">
                    <!-- eye action here -->
                    <AnimatedButton
                      :hoverColor="'blue-500'"
                      @click="viewSelectedRow(row)"
                      v-if="actions.includes('view')"
                      class="cursor-pointer"
                    >
                      <span
                        class="flex items-center justify-center p-1 rounded-full transition-all duration-200 group cursor-pointer"
                      >
                        <svg
                          class="w-[1.75rem] text-gray-500 dark:text-white hover:text-blue-500"
                          viewBox="0 0 26 26"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M2.6218 13.7739C2.47426 13.5403 2.4005 13.4235 2.3592 13.2433C2.32818 13.108 2.32818 12.8946 2.3592 12.7593C2.4005 12.5791 2.47426 12.4623 2.6218 12.2287C3.84099 10.2982 7.47002 5.41797 13.0004 5.41797C18.5309 5.41797 22.1599 10.2982 23.3791 12.2287C23.5266 12.4623 23.6004 12.5791 23.6417 12.7593C23.6727 12.8946 23.6727 13.108 23.6417 13.2433C23.6004 13.4235 23.5266 13.5403 23.3791 13.7739C22.1599 15.7044 18.5309 20.5846 13.0004 20.5846C7.47002 20.5846 3.84099 15.7044 2.6218 13.7739Z"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                          <path
                            d="M13.0004 16.2513C14.7954 16.2513 16.2504 14.7962 16.2504 13.0013C16.2504 11.2064 14.7954 9.7513 13.0004 9.7513C11.2055 9.7513 9.75044 11.2064 9.75044 13.0013C9.75044 14.7962 11.2055 16.2513 13.0004 16.2513Z"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </span>
                      <span class="sr-only">View current row</span>
                    </AnimatedButton>
                    <AnimatedButton
                      @click="editSelectedRow(row)"
                      v-if="actions.includes('edit')"
                      class="cursor-pointer"
                    >
                      <span>
                        <svg
                          class="w-[1.75rem] text-gray-500 dark:text-white hover:text-blue-500"
                          viewBox="0 0 26 26"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M11.9163 5.41668H6.49967C5.92504 5.41668 5.37394 5.64495 4.96761 6.05128C4.56128 6.45761 4.33301 7.00871 4.33301 7.58335V19.5C4.33301 20.0746 4.56128 20.6257 4.96761 21.0321C5.37394 21.4384 5.92504 21.6667 6.49967 21.6667H18.4163C18.991 21.6667 19.5421 21.4384 19.9484 21.0321C20.3547 20.6257 20.583 20.0746 20.583 19.5V14.0833M19.0512 3.88485C19.251 3.67791 19.4901 3.51285 19.7545 3.39929C20.0188 3.28574 20.3031 3.22597 20.5908 3.22347C20.8785 3.22097 21.1638 3.27579 21.4301 3.38473C21.6964 3.49367 21.9383 3.65456 22.1417 3.85799C22.3451 4.06142 22.506 4.30334 22.615 4.56961C22.7239 4.83589 22.7787 5.12119 22.7762 5.40888C22.7737 5.69657 22.7139 5.98088 22.6004 6.24522C22.4868 6.50957 22.3218 6.74865 22.1148 6.94851L12.8133 16.25H9.74967V13.1863L19.0512 3.88485Z"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </span>
                      <span class="sr-only">Edit current row</span>
                    </AnimatedButton>
                    <AnimatedButton
                      @click="deleteSelectedRow(row)"
                      v-if="actions.includes('delete')"
                      class="cursor-pointer"
                    >
                      <span>
                        <svg
                          class="w-[1.75rem] text-gray-500 dark:text-white hover:text-blue-500"
                          viewBox="0 0 26 26"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M10.833 11.9167V18.4167M15.1663 11.9167V18.4167M4.33301 7.58333H21.6663M20.583 7.58333L19.6438 20.7372C19.6048 21.2838 19.3602 21.7954 18.9592 22.1689C18.5582 22.5424 18.0305 22.75 17.4825 22.75H8.51684C7.96883 22.75 7.44116 22.5424 7.04013 22.1689C6.6391 21.7954 6.3945 21.2838 6.35559 20.7372L5.41634 7.58333H20.583ZM16.2497 7.58333V4.33333C16.2497 4.04602 16.1355 3.77047 15.9324 3.5673C15.7292 3.36414 15.4537 3.25 15.1663 3.25H10.833C10.5457 3.25 10.2701 3.36414 10.067 3.5673C9.86381 3.77047 9.74967 4.04602 9.74967 4.33333V7.58333H16.2497Z"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </span>
                      <span class="sr-only">Delete Selected</span>
                    </AnimatedButton>
                  </div>
                </td>
              </tr>
              <tr v-if="!paginatedRows.length">
                <td
                  :colspan="
                    cols.length +
                    (checkboxEnabled ? 1 : 0) +
                    (hasActions ? 1 : 0)
                  "
                  class="text-center py-16"
                  style="height: 300px; vertical-align: middle"
                >
                  <div class="flex flex-col items-center justify-center h-full">
                    <div class="text-gray-500 dark:text-gray-400 text-lg">
                      No records found.
                    </div>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Pagination Area (Always Visible at Bottom) -->
    <div
      :class="[
        'flex flex-col sm:flex-row sm:items-center gap-2 mt-2 px-2 sm:px-0 flex-shrink-0 pb-2',
        { 'sm:justify-between': !leftsidedPagination },
      ]"
    >
      <div v-if="loading">
        <div class="px-4 py-2">
          <div class="pt-4">
            <div class="flex justify-between mb-2.5">
              <div
                class="h-2 w-20 bg-gray-300 rounded-full dark:bg-gray-600"
              ></div>
            </div>
          </div>
        </div>
      </div>
      <div
        id="rows-per-page-selector"
        v-else
        class="flex items-center text-xs sm:text-sm text-gray-700 dark:text-gray-300 flex-wrap"
      >
        <span class="mr-1">Showing</span>
        <span class="font-bold">{{ start < 10 ? `0${start}` : start }}</span>
        <span class="font-bold mx-1">-</span>
        <select
          :value="props.serverSidePagination ? props.pageSize : rowsPerPage"
          @change="handlePageSizeChange(Number($event.target.value))"
          class="border rounded px-2 py-0.5 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 w-12 sm:w-16"
        >
          <option v-for="size in sizes" :key="size" :value="size">
            {{ size }}
          </option>
        </select>

        <span class="mx-1">of</span>
        <span class="font-bold">{{ total }}</span>
      </div>
      <div v-if="loading">
        <div class="mt-auto flex justify-between items-center pt-4">
          <div class="flex items-center gap-x-2">
            <div class="h-8 w-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
            <div class="h-8 w-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
            <div class="h-8 w-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
      <nav
        v-else
        :class="[
          'inline-flex flex-wrap gap-1 sm:gap-0 -space-x-px text-xs sm:text-sm justify-center sm:justify-start overflow-x-auto',
          { 'ml-0 sm:ml-4': leftsidedPagination },
        ]"
      >
        <button
          @click="
            handlePageChange(
              (props.serverSidePagination ? props.currentPage : currentPage) - 1
            )
          "
          :disabled="
            (props.serverSidePagination ? props.currentPage : currentPage) === 1
          "
          class="px-1.5 sm:px-3 py-1.5 sm:py-2 ml-0 leading-tight text-gray-700 bg-white border border-gray-300 rounded-l-lg hover:bg-blue-50 hover:text-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white text-xs sm:text-sm"
        >
          <svg
            class="w-[16px] h-[16px]"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M9.9987 12.6654L5.33203 7.9987L9.9987 3.33203"
              stroke="#666666"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <template
          v-for="(page, index) in paginatedPages"
          :key="`page-${index}`"
        >
          <span
            v-if="page === '...'"
            class="px-1.5 sm:px-3 py-1.5 sm:py-2 leading-tight border border-gray-300 text-gray-500 bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 text-xs sm:text-sm"
          >
            ...
          </span>
          <button
            v-else
            @click="handlePageChange(page)"
            :class="[
              'px-1.5 sm:px-3 py-1.5 sm:py-2 leading-tight border border-gray-300 text-xs sm:text-sm',
              (props.serverSidePagination ? props.currentPage : currentPage) ===
              page
                ? 'text-blue-500 bg-blue-50 dark:text-gray-400 dark:bg-gray-700 border-blue-600'
                : 'text-gray-500 bg-white hover:bg-blue-50 hover:text-black dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white',
            ]"
          >
            {{ page }}
          </button>
        </template>
        <button
          @click="
            handlePageChange(
              (props.serverSidePagination ? props.currentPage : currentPage) + 1
            )
          "
          :disabled="
            (props.serverSidePagination ? props.currentPage : currentPage) ===
            totalPages
          "
          class="px-1.5 sm:px-3 py-1.5 sm:py-2 leading-tight text-gray-500 bg-white border border-gray-300 rounded-r-lg hover:bg-blue-50 hover:text-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white text-xs sm:text-sm"
        >
          <svg
            class="w-[16px] h-[16px]"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 3.33203L10.6667 7.9987L6 12.6654"
              stroke="#666666"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </nav>
    </div>
  </div>
</template>
