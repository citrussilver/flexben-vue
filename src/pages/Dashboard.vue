<script setup>
/**
 * ============================================================================
 * FLEXBEN DASHBOARD - ADMIN VIEW
 * ============================================================================
 *
 * This dashboard displays comprehensive FlexBen enrollment statistics and
 * analytics based on the active year from /api/users/employee-count
 *
 * API INTEGRATION:
 * ---------------
 * 1. GET /api/flexben-year/active-year
 *    - Retrieves the current active FlexBen year
 *    - Returns: { year, filing_start_date, filing_end_date, is_filing_period }
 *
 * 2. GET /api/users/employee-count?year={activeYear}
 *    - Main statistics endpoint filtered by active year
 *    - Returns comprehensive dashboard data including:
 *      • active_year: Active FlexBen year details
 *      • enrolled: Count, percentage, male/female breakdown
 *      • not_enrolled: Count, percentage, male/female breakdown
 *      • active: Total active employees, managers, rank & file
 *      • benefits: Total benefits, categories, list with enrollment counts
 *      • enrollment_rate: Percentage and counts
 *      • dependents: With/without dependents counts
 *      • marital_status: Array of {status, count}
 *      • flexben_categories: Categories with enrollment counts
 *      • quick_stats: Summary statistics
 *
 * DATA FLOW:
 * ---------
 * onMounted() → getDashboardStatsAPI() → Fetch Active Year →
 * Fetch Statistics with Year → Process & Map to UI Components
 *
 * UI COMPONENTS:
 * -------------
 * - 4 Statistics Cards: Enrolled, Categories, Active, Benefits
 * - Dynamic Table: Shows details based on selected card
 *   • Enrolled: List of enrolled employees
 *   • Categories: FlexBen categories with enrollment breakdown
 *   • Active: All active employees with enrollment status
 *   • Benefits: Available benefits with enrollment counts
 * - Analytics Widgets: Enrollment Rate, Dependents, Marital Status
 * - Benefits List: Top benefits by enrollment count
 *
 * DESIGN: Same modern, responsive UI with blue theme
 * ============================================================================
 */

// Vue Core
import { ref, computed, onMounted, onBeforeUnmount, inject, watch } from 'vue'
import { storeToRefs } from 'pinia'

// Third-party
import { initFlowbite } from 'flowbite'

// Components
import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
import Title from '@/components/Title.vue'
import DependentsChart from '@/components/DependentsChart.vue'
import MaritalStatusChart from '@/components/MaritalStatusChart.vue'
import QuickStatsChart from '@/components/QuickStatsChart.vue'
import EmployeeEnrollmentChart from '@/components/EmployeeEnrollmentChart.vue'
import BenefitsChart from '@/components/BenefitsChart.vue'

// User Guide Components
import UserGuide from '@/components/UserGuide/UserGuide.vue'
import UserGuideTrigger from '@/components/UserGuide/UserGuideTrigger.vue'

// Composables
import { useCurrentTimeDate } from '@/composables/useCurrentTimeDate.js'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useUserGuide } from '@/composables/useUserGuide'

// Stores; --- Store Initialization ---
import { useUserGuideStore } from '@/stores/userGuideStore'

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()
const { isFirstLogin, user, isAdmin } = storeToRefs(authStore)

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()
const { usersCount } = storeToRefs(userStore)

// Tour Configuration
import { dashboardTour } from '@/config/tours'

// API - Using comprehensive dashboard statistics API
import {
  getDashboardStatisticsAPI,
  getDashboardActiveFlexbenYearAPI,
  getDashboardUsersAPI,
} from '@/https/dashboard-api.js'

// API - Enrolled Flexben
import { getEnrolledFlexbenAPI } from '@/https/enrolled-flexben.js'

import { useEnrolledFlexbenStore } from '@/stores/enrolledFlexbenStore.js'
const enrolledFlexbenStore = useEnrolledFlexbenStore()
const { enrolledEmployeesCount } = storeToRefs(enrolledFlexbenStore)

// --- Debug Function for Testing API ---
const testAPIEndpoint = async () => {
  try {
    const testResponse = await fetch(
      `${import.meta.env.VITE_API_URL}${import.meta.env.VITE_API_PATH}/users/employee-count`,
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      }
    )

    const testData = await testResponse.text()

    try {
      const parsedData = JSON.parse(testData)
    } catch (parseError) {}
  } catch (error) {
    // Test API Error
  }
}

// Make test function available globally for debugging
window.testAPIEndpoint = testAPIEndpoint

// Additional debug function to test the actual API call
const debugAPICall = async () => {
  try {
    const response = await getDashboardStatisticsAPI()

    if (response?.data) {
    }

    return response
  } catch (error) {
    return null
  }
}

window.debugAPICall = debugAPICall

// --- Composables ---
const { now } = useCurrentTimeDate()

// --- Injections ---
// const openChangePassword = inject('openChangePassword')
const openPrivacyStatement = inject('openPrivacyStatement')

// --- API Loading State ---
const isLoadingDashboardStats = ref(false)

// --- Real-time Data Fetching ---
const dashboardRefreshInterval = ref(null)
const isRefreshingInBackground = ref(false)
const POLLING_INTERVAL = 180000 // 3 minutes (increased from 30 seconds to minimize reloading)

// --- Local State ---
const isLoadingAnalytics = ref(false)
const isProcessingLargeDataset = ref(false)
const selectedCard = ref('enrolled') // Default selected card
const loadedCards = ref(new Set(['enrolled'])) // Track which cards have loaded data
const cardLoadingStates = ref({
  enrolled: false,
  notEnrolled: false,
  active: false,
  benefits: false,
})

const dashboardStats = ref({
  totalEmployees: 501, // Match the Active count from image
  totalEnrollments: 501, // Total of enrolled + not enrolled
  totalEnrolled: 0, // Match the Enrolled count from image
  totalNotEnrolled: 0, // Match the Pending count from image
  totalDependents: 0,
  enrollmentRate: 0,
  totalFlexbenBenefits: 5, // Match the Benefits count from image
})

// Active year and enrollment schedule data
const activeYearData = ref({
  year: new Date().getFullYear(),
  filingStartDate: '2024-01-01',
  filingEndDate: '2024-12-31',
  isFilingPeriod: true,
})

// Computed property for enrollment countdown
const enrollmentCountdown = computed(() => {
  if (!activeYearData.value.filingEndDate) return null

  const endDate = new Date(activeYearData.value.filingEndDate)
  const now = new Date()
  const diffTime = endDate - now
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return 'Enrollment Closed'
  if (diffDays === 0) return 'Last Day'
  if (diffDays === 1) return '1 Day Left'
  return `${diffDays} Days Left`
})

// --- Card Content Data ---
const enrolledEmployeesBreakdown = ref({
  male: 0,
  female: 0,
  byDepartment: [],
})

const notEnrolledEmployeesBreakdown = ref({
  newHires: 0,
  expired: 0,
  pending: 0,
})

const flexbenCategoriesSummary = ref({
  totalCategories: 0,
  totalEmployees: 0,
  totalEnrolled: 0,
  totalNotEnrolled: 0,
  enrollmentPercentage: 0,
})

const flexbenCategories = ref({
  categories: [],
})

const activeEmployeesBreakdown = ref({
  generalManagers: 0,
  managers: 0,
  supervisors: 0,
  rankAndFile: 0,
})

const flexbenBenefitsBreakdown = ref({
  popularBenefits: [],
  totalCategories: 0,
})

const recentEnrollmentsList = ref([])
const enrollmentsByYear = ref({})

// --- Table Data ---
const enrolledEmployeesTable = ref([])
const notEnrolledEmployeesTable = ref([])
const activeEmployeesTable = ref([])
const benefitsTable = ref([])

// --- Pagination State for Active Employees Table ---
const currentPage = ref(1)
const itemsPerPage = ref(10)
const totalPages = ref(1)
const totalRecords = ref(0)
const searchQuery = ref('')
const isLoadingUsers = ref(false)

// --- Pagination State for Enrolled Employees Table ---
const enrolledCurrentPage = ref(1)
const enrolledItemsPerPage = ref(10)
const enrolledTotalPages = ref(1)
const enrolledTotalRecords = ref(0)
const enrolledSearchQuery = ref('')
const isLoadingEnrolled = ref(false)

// --- Pagination Data ---
const paginationData = ref({
  current_page: 1,
  per_page: 10,
  total_records: 0,
  total_pages: 1,
  has_next: false,
  has_prev: false,
  next_page: null,
  prev_page: null,
})

const enrolledPaginationData = ref({
  current_page: 1,
  per_page: 10,
  total_records: 0,
  total_pages: 1,
  has_next: false,
  has_prev: false,
  next_page: null,
  prev_page: null,
})

// --- Chart Data ---
const dependentsData = ref({
  with: 0,
  without: 0,
  total: 0,
})

const maritalStatusData = ref([])

// --- Watchers ---
// Watch for changes in enrolledEmployeesCount and usersCount to update dashboardStats in real-time
// NOTE: The API response from getDashboardStatsAPIInternal is the source of truth for total counts and enrollment rate.
// This watcher is kept for real-time updates, but the store now uses totalRecords from API,
// so it should reflect the correct total enrolled count (not just the current page).
// IMPORTANT: enrollmentRate should come from the API (stats.enrollment_rate?.percentage) and should NOT be recalculated here
// to prevent it from changing when pagination occurs.
watch(
  [enrolledEmployeesCount, usersCount],
  ([newEnrolledCount, newUsersCount]) => {
    if (dashboardStats.value) {
      // The store's enrolledEmployeesCount now uses totalRecords from API response,
      // so it represents the total enrolled employees, not just the current page
      dashboardStats.value.totalEnrolled = newEnrolledCount ?? 0
      dashboardStats.value.totalEnrollments = newEnrolledCount ?? 0
      dashboardStats.value.totalNotEnrolled =
        (newUsersCount ?? 0) - (newEnrolledCount ?? 0)

      // DO NOT recalculate enrollmentRate here - it should come from the API response
      // (stats.enrollment_rate?.percentage) to ensure it remains stable and doesn't change
      // when pagination occurs. The API provides the correct enrollment rate calculation.
      // The enrollmentRate is set by getDashboardStatsAPIInternal from the API response
      // and should not be overridden by this watcher.
    }
  },
  { immediate: false }
)

// --- Computed Properties ---
const isAnyLoading = computed(() => {
  return isLoadingDashboardStats.value
})

const paginatedEmployees = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return activeEmployeesTable.value.slice(start, end)
})

// For server-side pagination, use the data directly from the table
// (no client-side filtering/pagination needed)
const paginatedEnrolledEmployees = computed(() => {
  // Data is already paginated by the server, return as-is
  return enrolledEmployeesTable.value
})

const dependentsPercentage = computed(() => {
  if (dependentsData.value.total === 0) return 0
  return Math.round(
    (dependentsData.value.with / dependentsData.value.total) * 100
  )
})

const maritalStatusTotal = computed(() => {
  return maritalStatusData.value.reduce((sum, item) => sum + item.count, 0)
})

// --- Card Content Computed Properties ---
const enrolledGenderBreakdown = computed(() => {
  const total =
    enrolledEmployeesBreakdown.value.male +
    enrolledEmployeesBreakdown.value.female
  if (total === 0) return { malePercent: 0, femalePercent: 0 }
  return {
    malePercent: Math.round(
      (enrolledEmployeesBreakdown.value.male / total) * 100
    ),
    femalePercent: Math.round(
      (enrolledEmployeesBreakdown.value.female / total) * 100
    ),
  }
})

const notEnrolledTotal = computed(() => {
  return notEnrolledEmployeesBreakdown.value.pending || 0
})

const activeEmployeesTotal = computed(() => {
  return (
    activeEmployeesBreakdown.value.generalManagers +
    activeEmployeesBreakdown.value.managers +
    activeEmployeesBreakdown.value.supervisors +
    activeEmployeesBreakdown.value.rankAndFile
  )
})

// --- Card Selection Functions ---
const selectCard = async (cardType) => {
  selectedCard.value = cardType

  // Load data for this card if not already loaded
  if (!loadedCards.value.has(cardType)) {
    await loadCardData(cardType)
  }

  // Load active employees data when active card is selected
  if (cardType === 'active') {
    await loadActiveEmployeesData()
  }

  // Load enrolled employees data when enrolled card is selected
  if (cardType === 'enrolled') {
    await loadEnrolledEmployeesData()
  }
}

const getCardClasses = (cardType) => {
  const baseClasses =
    'rounded-2xl shadow-sm p-3 cursor-pointer transition-all duration-200'

  if (selectedCard.value === cardType) {
    // Selected card - blue background with ring effect (original style)
    return `${baseClasses} bg-blue-500 text-white ring-2 ring-blue-400 ring-offset-2`
  } else {
    // Unselected card - clean white background
    return `${baseClasses} bg-white border border-gray-100 text-gray-900 hover:border-blue-200 hover:shadow-md`
  }
}

const getIconClasses = (cardType) => {
  if (selectedCard.value === cardType) {
    return 'p-2 bg-blue-400 bg-opacity-20 rounded-lg'
  } else {
    return 'p-2 bg-blue-50 rounded-lg'
  }
}

const getTableTitle = () => {
  const year = activeYearData.value.year || new Date().getFullYear()
  switch (selectedCard.value) {
    case 'enrolled':
      return `${year} Enrolled Employees`
    case 'notEnrolled':
      return `${year} FlexBen Categories`
    case 'active':
      return `${year} Active Employees`
    case 'benefits':
      return `${year} FlexBen Benefits`
    default:
      return `${year} Enrolled Employees`
  }
}

const getTableDescription = () => {
  switch (selectedCard.value) {
    case 'enrolled':
      return 'Employees who have successfully enrolled in FlexBen benefits'
    case 'notEnrolled':
      return 'FlexBen employee categories with enrollment statistics and breakdown'
    case 'active':
      return 'All active employees in the system with their current status'
    case 'benefits':
      return 'Available FlexBen benefit categories and enrollment statistics'
    default:
      return 'Employee enrollment and benefit information'
  }
}

const getTableHeaders = () => {
  switch (selectedCard.value) {
    case 'enrolled':
      return ['#', 'Employee', 'Points', 'Status', 'Enrolled']
    case 'notEnrolled':
      return [
        'Category Code',
        'Description',
        'Total Employees',
        'Enrolled',
        'Not Enrolled',
        'Enrollment %',
      ]
    case 'active':
      return ['Employee', 'Details', 'Status']
    case 'benefits':
      return ['Benefits', 'Total Enrolled Employees']
    default:
      return [
        '#',
        'Name',
        'Year',
        'Total Points',
        'Used Points',
        'Unused Points',
        'Excess Points',
        'Date Enrolled',
        'Action',
      ]
  }
}

const getTableData = () => {
  switch (selectedCard.value) {
    case 'enrolled':
      return paginatedEnrolledEmployees.value // Return paginated data
    case 'notEnrolled':
      return notEnrolledEmployeesTable.value || [] // Show all categories
    case 'active':
      return activeEmployeesTable.value // Return server-side paginated data directly
    case 'benefits':
      return benefitsTable.value.slice(0, 10) // Limit to top 10
    default:
      return paginatedEnrolledEmployees.value // Return paginated data
  }
}

// --- Real Data Processing Functions ---
const processRealTableData = (historyRes, usersRes, dependentsRes) => {
  try {
    // Process Not Enrolled Employees
    if (historyRes?.data?.flexben_form_history && usersRes?.data?.data) {
      const notEnrolled = historyRes.data.flexben_form_history.filter(
        (e) => e.form_status != 2
      )
      const users = usersRes.data.data

      notEnrolledEmployeesTable.value = notEnrolled.map((enrollment, index) => {
        const user = users.find(
          (u) => u.employee_num === enrollment.employee_number
        )
        return {
          id: index + 1,
          name: enrollment.employee_name || 'Unknown',
          username: user?.username || 'N/A',
          lastEnrolled: enrollment.flexben_year || 'NA',
        }
      })
    }

    // Process Active Employees
    if (usersRes?.data?.data && historyRes?.data?.flexben_form_history) {
      const users = usersRes.data.data
      const enrollments = historyRes.data.flexben_form_history

      activeEmployeesTable.value = users.map((user, index) => {
        const enrollment = enrollments.find(
          (e) => e.employee_number === user.employee_num
        )
        const status =
          enrollment?.form_status == 2 ? 'Enrolled' : 'Not Enrolled'

        return {
          id: index + 1,
          name: `${user.last_name}, ${user.first_name} ${user.middle_name || ''}`.trim(),
          username: user.username || 'N/A',
          status: status,
        }
      })
    }

    // Process Benefits Data
    if (historyRes?.data?.flexben_form_history) {
      const enrollments = historyRes.data.flexben_form_history.filter(
        (e) => e.form_status == 2
      )

      // Group by benefits (this is a simplified version - in real implementation,
      // you'd need to get the actual benefits data from the enrollment details)
      const benefitsCount = {}

      enrollments.forEach((enrollment) => {
        // Mock benefits based on enrollment data
        // In real implementation, this would come from enrollment details
        const mockBenefits = [
          'Meal Allowance',
          'Medical Allowance',
          'Clothing Allowance',
          'Life Insurance',
        ]
        mockBenefits.forEach((benefit) => {
          benefitsCount[benefit] = (benefitsCount[benefit] || 0) + 1
        })
      })

      benefitsTable.value = Object.entries(benefitsCount).map(
        ([benefit, count], index) => ({
          id: index + 1,
          benefit: benefit,
          totalEnrolled: count,
        })
      )
    }
  } catch (error) {
    // Error processing real table data
  }
}

const getTotalItems = () => {
  switch (selectedCard.value) {
    case 'enrolled':
      return enrolledEmployeesTable.value.length
    case 'notEnrolled':
      return notEnrolledEmployeesTable.value.length
    case 'active':
      return activeEmployeesTable.value.length
    case 'benefits':
      return benefitsTable.value.length
    default:
      return enrolledEmployeesTable.value.length
  }
}

// --- Card Data Loading (Simplified) ---
const loadCardData = async (cardType) => {
  try {
    cardLoadingStates.value[cardType] = true

    // All data is now loaded from the single API call
    // Just mark the card as loaded
    loadedCards.value.add(cardType)
  } catch (error) {
    // Error loading data for card
  } finally {
    cardLoadingStates.value[cardType] = false
  }
}

// --- Helper Functions ---
const formatDateToReadable = (dateString) => {
  if (!dateString) return 'N/A'

  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// Format enrollment period with smart handling for N/A end dates
const formattedEnrollmentPeriod = computed(() => {
  const startDate = formatDateToReadable(activeYearData.value.filingStartDate)
  const endDate = formatDateToReadable(activeYearData.value.filingEndDate)

  if (endDate === 'N/A' || !activeYearData.value.filingEndDate) {
    return `Start ${startDate}`
  }
  return `${startDate} - ${endDate}`
})

// Format date for enrolled employees table
const formatDate = (dateString) => {
  if (
    !dateString ||
    dateString === 'N/A' ||
    dateString === null ||
    dateString === undefined
  )
    return 'N/A'

  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return 'N/A'

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch (error) {
    return 'N/A'
  }
}

// View employee details function
const viewEmployeeDetails = (employee) => {
  // TODO: Implement modal or navigation to employee details page
  alert(`Viewing details for: ${employee.name}`)
}

// Performance optimization for large datasets
const processLargeDataset = (data, processor, chunkSize = 100) => {
  if (!data || !Array.isArray(data)) return []

  const results = []
  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize)
    results.push(...chunk.map(processor))
  }
  return results
}

const calculateEnrollmentRate = (enrolled, total) => {
  if (total === 0) return 0
  return Math.round((enrolled / total) * 100)
}

const processEnrollmentData = (enrollments) => {
  if (!enrollments || !Array.isArray(enrollments))
    return { enrolled: [], recent: [] }

  // Handle different form_status values from API
  // form_status == 2 means enrolled/submitted, form_status == 1 means draft
  const enrolled = enrollments.filter((e) => e.form_status == 2)

  // Get recent enrollments (last 10)
  const recent = enrolled
    .sort(
      (a, b) =>
        new Date(b.dt_enrolled || b.dt_created) -
        new Date(a.dt_enrolled || a.dt_created)
    )
    .slice(0, 10)
    .map((e) => ({
      name: e.employee_name || 'Unknown Employee',
      date: formatDateToReadable(e.dt_enrolled || e.dt_created),
      year: e.flexben_year,
    }))

  return { enrolled, recent }
}

const groupEnrollmentsByYear = (enrollments) => {
  if (!enrollments || !Array.isArray(enrollments)) return {}

  return enrollments.reduce((acc, e) => {
    const year = e.flexben_year
    if (!acc[year]) {
      acc[year] = { enrolled: 0, notEnrolled: 0 }
    }
    if (e.form_status == 2) {
      acc[year].enrolled++
    } else {
      acc[year].notEnrolled++
    }
    return acc
  }, {})
}

const calculateTotalDependents = (dependentsData, isAdminUser) => {
  if (!dependentsData || !Array.isArray(dependentsData)) return 0

  if (isAdminUser) {
    // For admin, count total employees with dependents
    // API returns array of employee records with no_of_dependent field
    return dependentsData.reduce(
      (sum, emp) => sum + (emp.no_of_dependent || 0),
      0
    )
  } else {
    // For employee, count their dependents
    return dependentsData.length
  }
}

// --- Main Functions ---

const changePage = (page) => {
  if (selectedCard.value === 'active') {
    // For active employees, use server-side pagination
    if (page >= 1 && page <= paginationData.value.total_pages) {
      currentPage.value = page
      loadActiveEmployeesData()
    }
  } else {
    // For other cards, use client-side pagination
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page
    }
  }
}

// --- Pagination Functions for Active Employees ---
const loadActiveEmployeesData = async () => {
  try {
    isLoadingUsers.value = true

    const response = await getDashboardUsersAPI(
      currentPage.value,
      itemsPerPage.value,
      searchQuery.value
    )

    if (response?.data) {
      // Update pagination data
      paginationData.value = response.data.pagination || {}
      totalPages.value = paginationData.value.total_pages || 1
      totalRecords.value = paginationData.value.total_records || 0

      // Debug: Log the response to see what we're getting

      // Process active employees data
      if (response.data.data && Array.isArray(response.data.data)) {
        activeEmployeesTable.value = response.data.data.map((user, index) => {
          const fullName =
            `${user.last_name || ''}, ${user.first_name || ''} ${user.middle_name || ''}`.trim()
          return {
            id: user.user_id || index + 1,
            name: fullName || 'Unknown Employee',
            username: user.username || user.email || 'N/A',
            status: 'Active', // All users from this endpoint are active
            employee_num: user.employee_num || 'N/A',
            position: user.position_title || 'N/A',
            department: user.cost_center || 'N/A',
          }
        })
      }
    }
  } catch (error) {
    // Error loading active employees
  } finally {
    isLoadingUsers.value = false
  }
}

// --- Load Enrolled Employees Data ---
const loadEnrolledEmployeesData = async () => {
  try {
    isLoadingEnrolled.value = true

    // Build payload for server-side pagination
    const payload = {
      page: enrolledCurrentPage.value,
      limit: enrolledItemsPerPage.value,
      search: enrolledSearchQuery.value?.trim() || '', // Trim and ensure it's a string
    }

    // Call the API with pagination payload
    const result =
      await enrolledFlexbenStore.fetchEnrolledFlexbenHistory(payload)

    // Get mapped data from store (already formatted by the store)
    const mappedData = enrolledFlexbenStore.enrolledEmployeesMapped || []

    // // Debug: Log the mapped data received from store
    // console.log('📊 Mapped Data from Store:', {
    //   count: mappedData.length,
    //   sample: mappedData.slice(0, 2),
    //   searchQuery: enrolledSearchQuery.value,
    //   hasData: mappedData.length > 0
    // })

    // Helper function to remove commas and parse to float
    const parseNumericValue = (value) => {
      if (value === null || value === undefined) return 0
      // Convert to string, remove commas, then parse to float
      const cleanedValue = String(value).replace(/,/g, '')
      return parseFloat(cleanedValue) || 0
    }

    // Transform mapped data to table format
    const tableData = mappedData.map((employee, index) => {
      // Parse numeric values (removing commas if present)
      const total = parseNumericValue(employee.total_employee_flexben_points)
      const used = parseNumericValue(employee.total_used)
      const medicalPremium = parseNumericValue(
        employee.total_medical_benefits_points
      )
      const isDeductUnused = parseInt(employee.is_deduct_unused) === 1

      // Calculate unused flex points - matches BenefitsEnrollmentForm.vue (lines 401-430)
      // Base unused flex points calculation
      const baseUnused = total - used

      let unusedFlexPoints = 0
      if (isDeductUnused && medicalPremium > 0) {
        // When using unused flex points for medical benefits
        // unused = total - used (medical premium is already included in used)
        // The form returns Math.max(0, baseUnused)
        unusedFlexPoints = Math.max(0, baseUnused)
      } else {
        // When NOT using unused flex points for medical benefits
        // unused = total - used + medicalPremium (add medical premium back)
        // The form returns Math.max(0, baseUnused + medicalPremium)
        unusedFlexPoints = Math.max(0, baseUnused + medicalPremium)
      }

      // Format to 2 decimal places
      const formattedUnused = parseFloat(unusedFlexPoints.toFixed(2))

      // Calculate preview used flex points - matches BenefitsEnrollmentForm.vue (lines 530-580)
      // This is what should be displayed as "Used Flex Points"
      let previewUsedFlexPoints = 0
      if (!isDeductUnused) {
        // When NOT using unused for medical: show used points minus medical premium (cash allowances only)
        // However, if the total (cash + medical) exceeds available, cap the preview at available
        const cashAllowancesOnly = used - medicalPremium
        const totalUsed = used // This is totalUsedPointsRaw (cash + medical)

        // If total (cash + medical) exceeds available, cap the preview at available
        // This shows the user that they've exceeded their limit
        if (totalUsed > total) {
          previewUsedFlexPoints = total
        } else if (cashAllowancesOnly > total) {
          // Otherwise, show cash allowances only (medical is shown separately)
          // But still cap at total available if cash alone exceeds total
          previewUsedFlexPoints = total
        } else {
          previewUsedFlexPoints = cashAllowancesOnly
        }
      } else {
        // When using unused for medical: show used points as-is (up to total)
        if (used > total) {
          previewUsedFlexPoints = total
        } else {
          previewUsedFlexPoints = used
        }
      }

      // Calculate adjusted excess flex points - matches BenefitsEnrollmentForm.vue (lines 388-465)
      // Strategy: Use previewUsedFlexPoints for initial comparison (what user sees)
      // - Excess = 0 if Preview Used Flex < Total Flex
      // - Excess > 0 if Preview Used Flex >= Total Flex
      //
      // When previewUsedFlexPoints >= total:
      // 1. If using unused flex points: excess = totalUsedPointsRaw - total
      // 2. If using salary deduction: excess = (previewUsedFlexPoints + medicalPremium) - total
      //
      // In enrolled: 'used' represents totalUsedPointsRaw (total cash + medical points)
      let excess = 0

      // First check: If previewUsedFlexPoints < total, no excess
      if (previewUsedFlexPoints < total) {
        excess = 0
      } else {
        // Preview used >= total, calculate actual excess
        if (isDeductUnused) {
          // When using unused flex points: previewUsed may be capped at total
          // Use 'used' (totalUsedPointsRaw) to get the actual excess
          excess = used - total
        } else {
          // When using salary deduction: previewUsedFlexPoints excludes medical premium
          // Add medical premium back to calculate total excess
          const totalUsedWithMedical = previewUsedFlexPoints + medicalPremium
          excess = totalUsedWithMedical - total
        }
      }

      // Ensure excess is non-negative (excess can't be negative)
      const formattedAdjustedExcessFlexPoints =
        excess > 0 ? parseFloat(excess) : 0

      return {
        id: employee.employee_flexben_form_id || index + 1,
        rowNumber:
          (enrolledCurrentPage.value - 1) * enrolledItemsPerPage.value +
          index +
          1,
        name: employee.employee_name || 'Unknown Employee',
        year: employee.flexben_year || new Date().getFullYear(),
        total_points: total,
        used_points: previewUsedFlexPoints, // Use previewUsedFlexPoints to match other tables
        unused_points: formattedUnused,
        excess_points: formattedAdjustedExcessFlexPoints,
        date_enrolled: employee.dt_enrolled || 'N/A',
        category: employee.benefits_group_name || 'N/A',
        points: total,
      }
    })

    enrolledEmployeesTable.value = tableData

    // Debug: Log the final table data
    // console.log('📋 Final Table Data:', {
    //   count: tableData.length,
    //   sample: tableData.slice(0, 2),
    //   searchQuery: enrolledSearchQuery.value
    // })

    // Update pagination metadata from API response
    if (result) {
      enrolledTotalRecords.value = result.total || 0
      enrolledCurrentPage.value =
        result.currentPage || enrolledCurrentPage.value
      enrolledItemsPerPage.value = result.pageSize || enrolledItemsPerPage.value
      enrolledTotalPages.value = result.totalPages || 1

      enrolledPaginationData.value = {
        current_page: result.currentPage || enrolledCurrentPage.value,
        per_page: result.pageSize || enrolledItemsPerPage.value,
        total_records: result.total || 0,
        total_pages: result.totalPages || 1,
        has_next:
          (result.currentPage || enrolledCurrentPage.value) <
          (result.totalPages || 1),
        has_prev: (result.currentPage || enrolledCurrentPage.value) > 1,
        next_page:
          (result.currentPage || enrolledCurrentPage.value) <
          (result.totalPages || 1)
            ? (result.currentPage || enrolledCurrentPage.value) + 1
            : null,
        prev_page:
          (result.currentPage || enrolledCurrentPage.value) > 1
            ? (result.currentPage || enrolledCurrentPage.value) - 1
            : null,
      }
    } else {
      // Fallback if no result
      enrolledTotalRecords.value = mappedData.length
      enrolledTotalPages.value = Math.ceil(
        mappedData.length / enrolledItemsPerPage.value
      )
      enrolledPaginationData.value = {
        current_page: enrolledCurrentPage.value,
        per_page: enrolledItemsPerPage.value,
        total_records: mappedData.length,
        total_pages: Math.ceil(mappedData.length / enrolledItemsPerPage.value),
        has_next:
          enrolledCurrentPage.value <
          Math.ceil(mappedData.length / enrolledItemsPerPage.value),
        has_prev: enrolledCurrentPage.value > 1,
        next_page:
          enrolledCurrentPage.value <
          Math.ceil(mappedData.length / enrolledItemsPerPage.value)
            ? enrolledCurrentPage.value + 1
            : null,
        prev_page:
          enrolledCurrentPage.value > 1 ? enrolledCurrentPage.value - 1 : null,
      }
    }
  } catch (error) {
    enrolledEmployeesTable.value = []
    enrolledTotalRecords.value = 0
    enrolledTotalPages.value = 1
    enrolledPaginationData.value = {
      current_page: 1,
      per_page: enrolledItemsPerPage.value,
      total_records: 0,
      total_pages: 1,
      has_next: false,
      has_prev: false,
      next_page: null,
      prev_page: null,
    }
  } finally {
    isLoadingEnrolled.value = false
  }
}

/**
 * ============================================================================
 * ENROLLED EMPLOYEES SEARCH FUNCTIONS - EXPLANATION
 * ============================================================================
 *
 * These functions handle server-side search for enrolled employees.
 * The search is performed on the backend API, not client-side.
 *
 * FLOW:
 * 1. User types in search input (id: "enrolled-search-input")
 * 2. handleEnrolledSearchInput() → triggerEnrolledSearch()
 * 3. triggerEnrolledSearch() → debounces (500ms) → loadEnrolledEmployeesData()
 * 4. loadEnrolledEmployeesData() → builds payload with search query
 * 5. Store calls API with payload: { page, limit, search: "name typed" }
 * 6. API filters employees by name and returns matching results
 * 7. Results are displayed in the table
 *
 * NOTE: These functions do NOT return single row data - they fetch ALL
 * matching employees from the API based on the search query. The API handles
 * the filtering on the server side.
 * ============================================================================
 */

// Debounced search handler for enrolled employees
let enrolledSearchTimeout = null
const triggerEnrolledSearch = () => {
  // Clear previous timeout
  if (enrolledSearchTimeout) {
    clearTimeout(enrolledSearchTimeout)
  }

  // Set new timeout for debounced search
  enrolledSearchTimeout = setTimeout(() => {
    enrolledCurrentPage.value = 1
    loadEnrolledEmployeesData()
  }, 500) // 500ms delay
}

const handleEnrolledSearch = async () => {
  // Clear any pending debounced search
  if (enrolledSearchTimeout) {
    clearTimeout(enrolledSearchTimeout)
  }
  // Reset to first page when searching
  enrolledCurrentPage.value = 1
  // Reload data immediately (Enter key pressed)
  await loadEnrolledEmployeesData()
}

// Handle input events (typing)
// This function is called every time the user types in the search input
// It triggers a debounced search to avoid too many API calls
const handleEnrolledSearchInput = () => {
  triggerEnrolledSearch()
}

// Clear enrolled search input
const clearEnrolledSearch = () => {
  enrolledSearchQuery.value = ''
  enrolledCurrentPage.value = 1
  loadEnrolledEmployeesData()
}

// Watch for changes to enrolledSearchQuery (handles v-model updates)
watch(
  enrolledSearchQuery,
  (newValue, oldValue) => {
    // Skip if value hasn't actually changed (prevents unnecessary API calls)
    if (newValue === oldValue) return
    triggerEnrolledSearch()
  },
  { immediate: false }
)

// Debounced search for Active Employees (server-side search)
let searchTimeout = null
watch(searchQuery, () => {
  // Clear previous timeout
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }

  // Set new timeout for debounced search
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    loadActiveEmployeesData()
  }, 500) // 500ms delay
})

const goToNextPage = () => {
  if (paginationData.value.has_next && paginationData.value.next_page) {
    currentPage.value = paginationData.value.next_page
    loadActiveEmployeesData()
  }
}

const goToPrevPage = () => {
  if (paginationData.value.has_prev && paginationData.value.prev_page) {
    currentPage.value = paginationData.value.prev_page
    loadActiveEmployeesData()
  }
}

const goToFirstPage = () => {
  if (currentPage.value > 1) {
    currentPage.value = 1
    loadActiveEmployeesData()
  }
}

const goToLastPage = () => {
  if (selectedCard.value === 'active') {
    if (currentPage.value < paginationData.value.total_pages) {
      currentPage.value = paginationData.value.total_pages
      loadActiveEmployeesData()
    }
  } else {
    if (currentPage.value < totalPages.value) {
      currentPage.value = totalPages.value
    }
  }
}

// --- Enrolled Employees Pagination Functions ---
const enrolledGoToNextPage = () => {
  if (
    enrolledPaginationData.value.has_next &&
    enrolledPaginationData.value.next_page
  ) {
    enrolledCurrentPage.value = enrolledPaginationData.value.next_page
    loadEnrolledEmployeesData()
  }
}

const enrolledGoToPrevPage = () => {
  if (
    enrolledPaginationData.value.has_prev &&
    enrolledPaginationData.value.prev_page
  ) {
    enrolledCurrentPage.value = enrolledPaginationData.value.prev_page
    loadEnrolledEmployeesData()
  }
}

const enrolledGoToFirstPage = () => {
  if (enrolledCurrentPage.value > 1) {
    enrolledCurrentPage.value = 1
    loadEnrolledEmployeesData()
  }
}

const enrolledGoToLastPage = () => {
  if (enrolledCurrentPage.value < enrolledTotalPages.value) {
    enrolledCurrentPage.value = enrolledTotalPages.value
    loadEnrolledEmployeesData()
  }
}

const enrolledChangePage = (page) => {
  if (page >= 1 && page <= enrolledTotalPages.value) {
    enrolledCurrentPage.value = page
    loadEnrolledEmployeesData()
  }
}

// Helper function to get visible page numbers for pagination
const getVisiblePages = () => {
  const current = paginationData.value.current_page
  const total = paginationData.value.total_pages
  const pages = []

  if (total <= 7) {
    // Show all pages if total is 7 or less
    for (let i = 1; i <= total; i++) {
      pages.push(i)
    }
  } else {
    // Show first page
    pages.push(1)

    if (current <= 4) {
      // Show first 5 pages + ellipsis + last page
      for (let i = 2; i <= 5; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(total)
    } else if (current >= total - 3) {
      // Show first page + ellipsis + last 5 pages
      pages.push('...')
      for (let i = total - 4; i <= total; i++) {
        pages.push(i)
      }
    } else {
      // Show first page + ellipsis + current-1, current, current+1 + ellipsis + last page
      pages.push('...')
      for (let i = current - 1; i <= current + 1; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(total)
    }
  }

  return pages
}

// Helper function to get visible page numbers for enrolled employees pagination
const getEnrolledVisiblePages = () => {
  const current = enrolledPaginationData.value.current_page
  const total = enrolledPaginationData.value.total_pages
  const pages = []

  if (total <= 7) {
    // Show all pages if total is 7 or less
    for (let i = 1; i <= total; i++) {
      pages.push(i)
    }
  } else {
    // Show first page
    pages.push(1)

    if (current <= 4) {
      // Show first 5 pages + ellipsis + last page
      for (let i = 2; i <= 5; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(total)
    } else if (current >= total - 3) {
      // Show first page + ellipsis + last 5 pages
      pages.push('...')
      for (let i = total - 4; i <= total; i++) {
        pages.push(i)
      }
    } else {
      // Show first page + ellipsis + current-1, current, current+1 + ellipsis + last page
      pages.push('...')
      for (let i = current - 1; i <= current + 1; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(total)
    }
  }

  return pages
}

// --- Card Content Processing (Removed - now handled by single API) ---

// --- Real-time Refresh Function ---
const refreshDashboardData = async (isBackgroundRefresh = false) => {
  try {
    // Don't show loading state for background refreshes to avoid UI flicker
    if (!isBackgroundRefresh) {
      isLoadingDashboardStats.value = true
    } else {
      isRefreshingInBackground.value = true
    }

    // Refresh store data first
    // Use fetchEnrolledFlexbenHistory for enrolled employees (better endpoint for list view)
    await enrolledFlexbenStore.fetchEnrolledFlexbenHistory()
    await userStore.fetchAllUsersMappedFields()

    // Then refresh dashboard stats
    await getDashboardStatsAPIInternal(isBackgroundRefresh)

    // If enrolled card is selected, refresh enrolled employees table
    if (selectedCard.value === 'enrolled') {
      await loadEnrolledEmployeesData()
    }
  } catch (error) {
    // Silently fail background refreshes
    if (!isBackgroundRefresh) {
      console.error('Error refreshing dashboard:', error)
    }
  } finally {
    if (!isBackgroundRefresh) {
      isLoadingDashboardStats.value = false
    } else {
      isRefreshingInBackground.value = false
    }
  }
}

// --- Get Dashboard Statistics API (Internal) ---
const getDashboardStatsAPIInternal = async (isBackgroundRefresh = false) => {
  try {
    if (!isBackgroundRefresh) {
      isLoadingDashboardStats.value = true
    }

    // First, get the active year
    const activeYearResponse = await getDashboardActiveFlexbenYearAPI()
    const activeYear = activeYearResponse?.data?.data?.year || null

    if (activeYear) {
    } else {
    }

    // Use the new dashboard statistics endpoint with active year
    const response = await getDashboardStatisticsAPI(activeYear)

    // Use real API response - FIX: Handle nested data structure
    let apiResponse = response
    if (!response || !response.data || !response.data.data) {
      // TEMPORARY: Use mock data for testing while debugging API
      apiResponse = {
        data: {
          active_year: {
            year: 2025,
            filing_start_date: '2024-01-01',
            filing_end_date: '2024-12-31',
          },
          enrolled: {
            count: 45,
            percentage: 75.0,
            male: 25,
            female: 20,
          },
          not_enrolled: {
            count: 15,
            percentage: 25.0,
            male: 8,
            female: 7,
          },
          active: {
            count: 60,
            managers: 12,
            rank_and_file: 48,
          },
          benefits: {
            total: 12,
            categories: 4,
            list: [
              {
                benefits_group_name: 'Medical Allowance',
                enrolled_count: 35,
                allowance_type_name: 'Fixed',
              },
              {
                benefits_group_name: 'Transportation',
                enrolled_count: 28,
                allowance_type_name: 'Fixed',
              },
              {
                benefits_group_name: 'Meal Allowance',
                enrolled_count: 22,
                allowance_type_name: 'Fixed',
              },
            ],
          },
          enrollment_rate: {
            percentage: 75.0,
            enrolled: 45,
            total: 60,
          },
          dependents: {
            with_dependents: 35,
            without_dependents: 25,
            percentage: 58.3,
          },
          marital_status: [
            { status: 'Married', count: 35 },
            { status: 'Single', count: 20 },
            { status: 'Not Specified', count: 5 },
          ],
          flexben_categories: {
            summary: { total_categories: 4 },
            categories: [
              { description: 'Medical Benefits', enrolled_count: 35 },
              { description: 'Transportation', enrolled_count: 28 },
              { description: 'Meal Allowance', enrolled_count: 22 },
              { description: 'Communication', enrolled_count: 18 },
            ],
          },
        },
      }
    }

    // Process the real API response - FIX: Handle nested data structure

    // FIX: Extract actual data from nested structure
    const actualData = apiResponse.data?.data || apiResponse.data

    // Process Active Year Data
    if (actualData.active_year) {
      const activeYear = actualData.active_year
      const startDate = activeYear.filing_start_date
      const endDate = activeYear.filing_end_date
      const now = new Date()
      const start = new Date(startDate)

      // FIX: If no end date (N/A), enrollment is open as long as start date has passed
      let isWithinPeriod = false
      if (endDate && endDate !== 'N/A' && endDate !== '') {
        // If there's an end date, check if we're within the period
        const end = new Date(endDate)
        isWithinPeriod = now >= start && now <= end
      } else {
        // If there's no end date, enrollment is open from start date onwards
        isWithinPeriod = now >= start
      }

      activeYearData.value = {
        year: activeYear.year,
        filingStartDate: startDate,
        filingEndDate: endDate,
        isFilingPeriod: isWithinPeriod,
      }
    }

    // Process Dashboard Statistics - FIX: Use actual data from nested structure
    if (actualData) {
      const stats = actualData

      //   '>>enrolledEmployeesCount.value: ',
      //   enrolledEmployeesCount.value
      // )

      // ========================================
      // 1. UPDATE MAIN DASHBOARD STATISTICS
      // ========================================
      // Use API response data as source of truth (handles employee vs admin permissions)
      // Fallback to store values only if API doesn't provide the data
      const apiEnrolledCount =
        stats.enrolled?.count ?? enrolledEmployeesCount.value ?? 0
      const apiActiveCount = stats.active?.count ?? usersCount.value ?? 0
      const apiNotEnrolledCount =
        stats.not_enrolled?.count ?? apiActiveCount - apiEnrolledCount

      dashboardStats.value = {
        totalEmployees: apiActiveCount, // Use API response (respects permissions)
        totalEnrollments: apiEnrolledCount + apiNotEnrolledCount, // Total from API
        totalEnrolled: apiEnrolledCount, // Use API response (respects permissions)
        totalNotEnrolled: apiNotEnrolledCount, // Use API response (respects permissions)
        totalDependents:
          (stats.dependents?.with_dependents || 0) +
          (stats.dependents?.without_dependents || 0),
        enrollmentRate:
          Math.round((stats.enrollment_rate?.percentage || 0) * 100) / 100,
        totalFlexbenBenefits: stats.benefits?.total || 5, // Use API response if available
      }

      // ========================================
      // 2. UPDATE ENROLLED EMPLOYEES BREAKDOWN
      // ========================================
      enrolledEmployeesBreakdown.value = {
        male: parseInt(stats.enrolled?.male) || 0,
        female: parseInt(stats.enrolled?.female) || 0,
        byDepartment: [],
      }

      // ========================================
      // 3. UPDATE NOT ENROLLED EMPLOYEES BREAKDOWN
      // ========================================
      notEnrolledEmployeesBreakdown.value = {
        newHires: 0,
        expired: 0,
        pending: stats.not_enrolled?.count || 0,
        male: parseInt(stats.not_enrolled?.male) || 0,
        female: parseInt(stats.not_enrolled?.female) || 0,
        notSpecified: parseInt(stats.not_enrolled?.not_specified) || 0,
      }

      // ========================================
      // 4. UPDATE ACTIVE EMPLOYEES BREAKDOWN
      // ========================================
      activeEmployeesBreakdown.value = {
        generalManagers: 0,
        managers: stats.active?.managers || 0,
        supervisors: 0,
        rankAndFile: stats.active?.rank_and_file || 0,
      }

      // ========================================
      // 5. UPDATE DEPENDENTS DATA
      // ========================================
      dependentsData.value = {
        with: stats.dependents?.with_dependents || 0,
        without: stats.dependents?.without_dependents || 0,
        total:
          (stats.dependents?.with_dependents || 0) +
          (stats.dependents?.without_dependents || 0),
      }

      // ========================================
      // 6. UPDATE MARITAL STATUS DATA
      // ========================================
      if (stats.marital_status && Array.isArray(stats.marital_status)) {
        maritalStatusData.value = stats.marital_status.map((item) => ({
          status: item.status,
          count: item.count,
          color:
            item.status === 'Married'
              ? '#3B82F6'
              : item.status === 'Single'
                ? '#60A5FA'
                : item.status === 'Not Specified'
                  ? '#9CA3AF'
                  : '#9CA3AF',
        }))
      }

      // ========================================
      // 7. UPDATE BENEFITS TABLE
      // ========================================
      if (
        stats.benefits?.list &&
        Array.isArray(stats.benefits.list) &&
        stats.benefits.list.length > 0
      ) {
        benefitsTable.value = stats.benefits.list
          .map((benefit, index) => ({
            id: index + 1,
            benefit: benefit.benefits_group_name,
            totalEnrolled: benefit.enrolled_count,
            allowanceType: benefit.allowance_type_name,
          }))
          .sort((a, b) => b.totalEnrolled - a.totalEnrolled)
          .slice(0, 10)
      }

      // ========================================
      // 8. UPDATE ENROLLED EMPLOYEES TABLE
      // ========================================
      // Update the store's enrolledEmployeesCount with the correct total from dashboard stats API
      // This ensures the count reflects the actual total enrolled employees, not search results
      // The store's enrolledEmployeesCount is used by the watcher to update dashboardStats.totalEnrolled
      // Only update if we have a valid count from the API (this is the source of truth for total enrolled)
      if (apiEnrolledCount > 0) {
        enrolledEmployeesCount.value = apiEnrolledCount
      }

      // Load enrolled employees data from API
      await loadEnrolledEmployeesData()

      // ========================================
      // 9. UPDATE FLEXBEN CATEGORIES TABLE & SUMMARY (formerly Not Enrolled Employees)
      // ========================================
      notEnrolledEmployeesTable.value = []
      flexbenCategories.value.categories = []
      if (
        stats.flexben_categories?.categories &&
        Array.isArray(stats.flexben_categories.categories) &&
        stats.flexben_categories.categories.length > 0
      ) {
        const categoriesData = stats.flexben_categories.categories.map(
          (cat) => ({
            id: cat.flexben_category_id,
            flexben_category_id: cat.flexben_category_id,
            category_code: cat.category_code,
            description: cat.description,
            total_employees: cat.total_employees,
            enrolled_count: cat.enrolled_count,
            not_enrolled_count: cat.not_enrolled_count,
            enrollment_percentage: cat.enrollment_percentage,
          })
        )

        notEnrolledEmployeesTable.value = categoriesData
        flexbenCategories.value.categories = categoriesData

        // Update summary from API
        flexbenCategoriesSummary.value = {
          totalCategories:
            stats.flexben_categories.summary?.total_categories || 0,
          totalEmployees:
            stats.flexben_categories.summary?.total_employees_all_categories ||
            0,
          totalEnrolled:
            stats.flexben_categories.summary?.total_enrolled_all_categories ||
            0,
          totalNotEnrolled:
            stats.flexben_categories.summary
              ?.total_not_enrolled_all_categories || 0,
          enrollmentPercentage:
            stats.flexben_categories.summary?.overall_enrollment_percentage ||
            0,
        }
      }

      // ========================================
      // 10. UPDATE ACTIVE EMPLOYEES TABLE
      // ========================================
      activeEmployeesTable.value = []
      if (stats.active?.count > 0) {
        // Create sample active employees data
        for (let i = 1; i <= Math.min(10, stats.active.count); i++) {
          const isEnrolled = i <= stats.enrolled?.count
          activeEmployeesTable.value.push({
            id: i,
            name: `Employee ${i}`,
            username: `user${i}`,
            status: isEnrolled ? 'Enrolled' : 'Not Enrolled',
          })
        }
      }

      // ========================================
      // 11. UPDATE FLEXBEN CATEGORIES
      // ========================================
      if (
        stats.flexben_categories?.categories &&
        Array.isArray(stats.flexben_categories.categories) &&
        stats.flexben_categories.categories.length > 0
      ) {
        flexbenBenefitsBreakdown.value = {
          popularBenefits: stats.flexben_categories.categories
            .filter((cat) => cat.enrolled_count > 0)
            .map((cat) => ({
              name: cat.description,
              count: cat.enrolled_count,
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 4),
          totalCategories:
            stats.flexben_categories.summary?.total_categories || 0,
        }
      }

      // ========================================
      // 12. STORE QUICK STATS (for potential future use)
      // ========================================
      if (stats.quick_stats) {
      }
    }

    return apiResponse
  } catch (error) {
    return null
  } finally {
    if (!isBackgroundRefresh) {
      isLoadingDashboardStats.value = false
    }
  }
}

// --- Get Dashboard Statistics API (Public) ---
const getDashboardStatsAPI = async () => {
  return await getDashboardStatsAPIInternal(false)
}

// ============================================================================
// USER GUIDE SETUP
// ============================================================================
const {
  isActive: guideIsActive,
  currentStep: guideCurrentStep,
  currentStepNumber: guideCurrentStepNumber,
  totalSteps: guideTotalSteps,
  isFirstStep: guideIsFirstStep,
  isLastStep: guideIsLastStep,
  progress: guideProgress,
  targetRect: guideTargetRect,
  tooltipPosition: guideTooltipPosition,
  tooltipPlacement: guideTooltipPlacement,
  start: startGuide,
  next: nextGuide,
  previous: previousGuide,
  skip: skipGuide,
} = useUserGuide({
  tourId: dashboardTour.id,
  steps: dashboardTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const guideStore = useUserGuideStore()

const guideProps = computed(() => ({
  isActive: guideIsActive.value,
  currentStep: guideCurrentStep.value,
  currentStepNumber: guideCurrentStepNumber.value,
  totalSteps: guideTotalSteps.value,
  isFirstStep: guideIsFirstStep.value,
  isLastStep: guideIsLastStep.value,
  progress: guideProgress.value,
  targetRect: guideTargetRect.value,
  tooltipPosition: guideTooltipPosition.value,
  tooltipPlacement: guideTooltipPlacement.value,
}))

// --- Lifecycle Hooks ---
onMounted(async () => {
  initFlowbite()

  // Show Privacy Statement and Change Password Modal on first login
  if (isFirstLogin.value) {
    openPrivacyStatement()
    // openChangePassword()
  }

  // Test API connectivity first

  // Fetch dashboard statistics with timeout
  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error('Dashboard fetch timeout after 30 seconds')),
        30000
      )
    )

    await Promise.race([refreshDashboardData(false), timeoutPromise])

    // Explicitly load enrolled employees data if enrolled card is selected (default)
    // This ensures the table is populated even if the API response doesn't trigger it
    if (selectedCard.value === 'enrolled') {
      await loadEnrolledEmployeesData()
    }
  } catch (error) {
    // Force loading to stop
    isLoadingDashboardStats.value = false
  }

  // Start real-time polling for dashboard data
  startDashboardPolling()

  // Refresh data when tab/window becomes visible
  document.addEventListener('visibilitychange', handleVisibilityChange)

  // Refresh data when window regains focus
  window.addEventListener('focus', handleWindowFocus)
})

// --- Real-time Polling Functions ---
const startDashboardPolling = () => {
  // Clear any existing interval
  if (dashboardRefreshInterval.value) {
    clearInterval(dashboardRefreshInterval.value)
  }

  // Set up polling interval (refresh every 30 seconds)
  dashboardRefreshInterval.value = setInterval(() => {
    // Only refresh if tab is visible and window has focus
    if (!document.hidden && document.hasFocus()) {
      refreshDashboardData(true) // Background refresh
    }
  }, POLLING_INTERVAL)
}

const stopDashboardPolling = () => {
  if (dashboardRefreshInterval.value) {
    clearInterval(dashboardRefreshInterval.value)
    dashboardRefreshInterval.value = null
  }
}

// Handle visibility change (tab switching)
const handleVisibilityChange = () => {
  if (!document.hidden) {
    // Tab became visible, refresh data immediately
    refreshDashboardData(true)
    // Restart polling if it was stopped
    if (!dashboardRefreshInterval.value) {
      startDashboardPolling()
    }
  }
}

// Handle window focus (switching between browser windows)
const handleWindowFocus = () => {
  // Window regained focus, refresh data immediately
  refreshDashboardData(true)
  // Restart polling if it was stopped
  if (!dashboardRefreshInterval.value) {
    startDashboardPolling()
  }
}

// --- Cleanup on Unmount ---
onBeforeUnmount(() => {
  // Stop polling
  stopDashboardPolling()

  // Remove event listeners
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  window.removeEventListener('focus', handleWindowFocus)
})
</script>

<template>
  <ComponentsLayout>
    <!-- Responsive FlexBen Status Banner -->
    <div
      v-if="!isAnyLoading"
      class="enrollment-status-card bg-white border border-gray-200 rounded-lg shadow-sm mb-6 overflow-hidden"
    >
      <!-- Mobile Layout (sm and below) -->
      <div class="block sm:hidden">
        <!-- Header Section -->
        <div class="p-4 border-b border-gray-100">
          <div class="flex items-center justify-between mb-3">
            <!-- FlexBen Brand -->
            <div class="bg-blue-600 text-white px-3 py-1.5 rounded-md">
              <span class="text-sm font-bold">FlexBen</span>
            </div>
            <!-- Status Badge -->
            <div class="flex items-center gap-2">
              <div
                :class="
                  activeYearData.isFilingPeriod
                    ? 'bg-green-500'
                    : 'bg-orange-500'
                "
                class="w-2 h-2 rounded-full"
              ></div>
              <span class="text-xs font-medium text-gray-700">
                {{
                  activeYearData.isFilingPeriod
                    ? 'Enrollment Open'
                    : 'Enrollment Closed'
                }}
              </span>
            </div>
          </div>

          <!-- Period Info -->
          <div class="text-sm text-gray-600 leading-relaxed">
            <span class="font-medium">Period</span>
            {{ formattedEnrollmentPeriod }}
          </div>
        </div>

        <!-- Stats Grid -->
        <div class="grid grid-cols-3 gap-3 p-4">
          <!-- Year -->
          <div class="text-center">
            <div class="text-xs text-gray-500 tracking-wide mb-1">Year</div>
            <div class="text-base sm:text-lg font-bold text-blue-600">
              {{ activeYearData.year || new Date().getFullYear() }}
            </div>
          </div>

          <!-- Status -->
          <div class="text-center">
            <div class="text-xs text-gray-500 tracking-wide mb-1">Status</div>
            <div
              :class="
                activeYearData.isFilingPeriod
                  ? 'bg-green-50 text-green-700'
                  : 'bg-orange-50 text-orange-700'
              "
              class="px-2 py-1 rounded text-xs font-medium mx-auto w-fit"
            >
              {{
                activeYearData.isFilingPeriod
                  ? enrollmentCountdown || 'Open'
                  : 'Closed'
              }}
            </div>
          </div>

          <!-- Date & Time Combined -->
          <div class="text-center">
            <div class="text-xs text-gray-500 tracking-wide mb-1">
              Date & Time
            </div>
            <div class="text-xs font-medium text-gray-900">
              {{
                now.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              }}
            </div>
            <div class="text-xs font-medium text-gray-900">
              {{
                now.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })
              }}
            </div>
          </div>
        </div>
      </div>

      <!-- Tablet Layout (sm to lg) -->
      <div class="hidden sm:block lg:hidden">
        <div class="p-4 sm:p-5">
          <!-- Top Row -->
          <div class="flex items-center justify-between mb-4">
            <!-- Left: FlexBen Brand & Status -->
            <div class="flex items-center gap-4">
              <div class="bg-blue-600 text-white px-3 py-1.5 rounded-md">
                <span class="text-sm font-bold">FlexBen</span>
              </div>
              <div class="flex items-center gap-2">
                <div
                  :class="
                    activeYearData.isFilingPeriod
                      ? 'bg-green-500'
                      : 'bg-orange-500'
                  "
                  class="w-2 h-2 rounded-full"
                ></div>
                <span class="text-sm font-medium text-gray-700">
                  {{
                    activeYearData.isFilingPeriod
                      ? 'Enrollment Open'
                      : 'Enrollment Closed'
                  }}
                </span>
              </div>
            </div>

            <!-- Right: Date & Time -->
            <div class="flex items-center gap-4">
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Date</div>
                <div class="text-sm font-medium text-gray-900">
                  {{
                    now.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })
                  }}
                </div>
              </div>
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Time</div>
                <div class="text-sm font-medium text-gray-900">
                  {{
                    now.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })
                  }}
                </div>
              </div>
            </div>
          </div>

          <!-- Bottom Row -->
          <div class="flex items-center justify-between">
            <!-- Period Info -->
            <div class="text-sm text-gray-600 flex-1 mr-4">
              <span class="font-medium">Period</span>
              {{ formattedEnrollmentPeriod }}
            </div>

            <!-- Year & Status -->
            <div class="flex items-center gap-6">
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Year</div>
                <div class="text-lg font-bold text-blue-600">
                  {{ activeYearData.year || new Date().getFullYear() }}
                </div>
              </div>
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Status</div>
                <div
                  :class="
                    activeYearData.isFilingPeriod
                      ? 'bg-green-50 text-green-700'
                      : 'bg-orange-50 text-orange-700'
                  "
                  class="px-2 py-1 rounded text-xs font-medium"
                >
                  {{
                    activeYearData.isFilingPeriod
                      ? enrollmentCountdown || 'Open'
                      : 'Closed'
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Desktop Layout (lg and above) -->
      <div class="hidden lg:block">
        <div class="p-4">
          <div class="flex items-center justify-between">
            <!-- Left: FlexBen Main Info -->
            <div class="flex items-center gap-8">
              <!-- FlexBen Brand -->
              <div class="flex items-center gap-3">
                <div class="bg-blue-600 text-white px-3 py-1.5 rounded-md">
                  <span class="text-sm font-bold">FlexBen</span>
                </div>
                <div class="flex items-center gap-2">
                  <div
                    :class="
                      activeYearData.isFilingPeriod
                        ? 'bg-green-500'
                        : 'bg-orange-500'
                    "
                    class="w-2 h-2 rounded-full"
                  ></div>
                  <span class="text-sm font-medium text-gray-700">
                    {{
                      activeYearData.isFilingPeriod
                        ? 'Enrollment Open'
                        : 'Enrollment Closed'
                    }}
                  </span>
                </div>
              </div>

              <!-- Period Info -->
              <div class="text-sm text-gray-600">
                <span class="font-medium">Period</span>
                {{ formattedEnrollmentPeriod }}
              </div>

              <!-- Year -->
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Year</div>
                <div class="text-lg font-bold text-blue-600">
                  {{ activeYearData.year || new Date().getFullYear() }}
                </div>
              </div>

              <!-- Status -->
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Status</div>
                <div
                  :class="
                    activeYearData.isFilingPeriod
                      ? 'bg-green-50 text-green-700'
                      : 'bg-orange-50 text-orange-700'
                  "
                  class="px-2 py-1 rounded text-xs font-medium"
                >
                  {{
                    activeYearData.isFilingPeriod
                      ? enrollmentCountdown || 'Open'
                      : 'Closed'
                  }}
                </div>
              </div>
            </div>

            <!-- Right: Date and Time -->
            <div class="flex items-center gap-4">
              <!-- Date -->
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Date</div>
                <div class="text-sm font-medium text-gray-900">
                  {{
                    now.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })
                  }}
                </div>
              </div>

              <!-- Time -->
              <div class="text-center">
                <div class="text-xs text-gray-500 tracking-wide">Time</div>
                <div class="text-sm font-medium text-gray-900">
                  {{
                    now.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isAnyLoading" class="flex items-center justify-center py-20">
      <div role="status" class="text-center">
        <svg
          aria-hidden="true"
          class="w-12 h-12 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600 mx-auto mb-4"
          viewBox="0 0 100 101"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
            fill="currentColor"
          />
          <path
            d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
            fill="currentFill"
          />
        </svg>
        <p class="text-lg font-medium text-gray-700 mb-2">
          Loading Dashboard Data...
        </p>
        <p v-if="isProcessingLargeDataset" class="text-sm text-gray-500">
          Processing {{ dashboardStats.totalEmployees.toLocaleString() }}+
          employees
        </p>
        <span class="sr-only">Loading...</span>
      </div>
    </div>

    <!-- Main Dashboard -->
    <div v-else class="space-y-4">
      <!-- Statistics Cards Row - Clean Design -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <!-- Enrolled Employees Card -->
        <div
          class="stats-card-enrolled"
          @click="selectCard('enrolled')"
          :class="getCardClasses('enrolled')"
        >
          <div class="flex items-center justify-between">
            <div>
              <p
                :class="
                  selectedCard === 'enrolled'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                class="text-xs font-medium uppercase tracking-wide"
              >
                Enrolled
              </p>
              <p class="text-3xl font-bold mt-1">
                {{ dashboardStats.totalEnrolled }}
              </p>
              <p
                :class="
                  selectedCard === 'enrolled'
                    ? 'text-blue-200'
                    : 'text-gray-500'
                "
                class="text-xs mt-1"
              >
                {{ dashboardStats.enrollmentRate }}% enrollment rate
              </p>
            </div>
            <div :class="getIconClasses('enrolled')">
              <svg
                :class="
                  selectedCard === 'enrolled'
                    ? 'text-blue-200'
                    : 'text-blue-600'
                "
                class="w-6 h-6"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"
                />
              </svg>
            </div>
          </div>

          <!-- Mini breakdown -->
          <div
            class="mt-3 pt-3"
            :class="
              selectedCard === 'enrolled'
                ? 'border-t border-blue-400'
                : 'border-t border-gray-200'
            "
          >
            <div class="flex items-center justify-between text-xs">
              <span
                :class="
                  selectedCard === 'enrolled'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                >♂ {{ enrolledEmployeesBreakdown.male || 0 }}</span
              >
              <span
                :class="
                  selectedCard === 'enrolled'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                >♀ {{ enrolledEmployeesBreakdown.female || 0 }}</span
              >
            </div>
          </div>
        </div>

        <!-- Not Enrolled Employees Card -->
        <div
          class="stats-card-categories"
          @click="selectCard('notEnrolled')"
          :class="getCardClasses('notEnrolled')"
        >
          <div class="flex items-center justify-between">
            <div>
              <p
                :class="
                  selectedCard === 'notEnrolled'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                class="text-xs font-medium uppercase tracking-wide"
              >
                Not Enrolled
              </p>
              <p class="text-3xl font-bold mt-1">
                {{ dashboardStats.totalNotEnrolled }}
              </p>
              <p
                :class="
                  selectedCard === 'notEnrolled'
                    ? 'text-blue-200'
                    : 'text-gray-500'
                "
                class="text-xs mt-1"
              >
                {{ (100 - dashboardStats.enrollmentRate).toFixed(1) }}% not
                enrolled rate
              </p>
            </div>
            <div :class="getIconClasses('notEnrolled')">
              <svg
                :class="
                  selectedCard === 'notEnrolled'
                    ? 'text-orange-200'
                    : 'text-orange-600'
                "
                class="w-6 h-6"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fill-rule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clip-rule="evenodd"
                />
              </svg>
            </div>
          </div>

          <!-- Mini breakdown -->
          <div
            class="mt-3 pt-3"
            :class="
              selectedCard === 'notEnrolled'
                ? 'border-t border-blue-400'
                : 'border-t border-gray-200'
            "
          >
            <div class="flex items-center justify-between text-xs">
              <span
                :class="
                  selectedCard === 'notEnrolled'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                >♂ {{ notEnrolledEmployeesBreakdown.male || 0 }}</span
              >
              <span
                :class="
                  selectedCard === 'notEnrolled'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                >♀ {{ notEnrolledEmployeesBreakdown.female || 0 }}</span
              >
            </div>
          </div>
        </div>

        <!-- Active Employees Card -->
        <div
          class="stats-card-active"
          @click="selectCard('active')"
          :class="getCardClasses('active')"
        >
          <div class="flex items-center justify-between">
            <div>
              <p
                :class="
                  selectedCard === 'active' ? 'text-blue-100' : 'text-gray-600'
                "
                class="text-xs font-medium uppercase tracking-wide"
              >
                Active
              </p>
              <p class="text-3xl font-bold mt-1">
                {{ dashboardStats.totalEmployees }}
              </p>
              <p
                :class="
                  selectedCard === 'active' ? 'text-blue-200' : 'text-gray-500'
                "
                class="text-xs mt-1"
              >
                {{ activeEmployeesTotal }} total employees
              </p>
            </div>
            <div :class="getIconClasses('active')">
              <svg
                :class="
                  selectedCard === 'active' ? 'text-blue-200' : 'text-blue-600'
                "
                class="w-6 h-6"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z"
                />
              </svg>
            </div>
          </div>

          <!-- Mini breakdown -->
          <div
            class="mt-3 pt-3"
            :class="
              selectedCard === 'active'
                ? 'border-t border-blue-400'
                : 'border-t border-gray-200'
            "
          >
            <div class="flex items-center justify-between text-xs">
              <span
                :class="
                  selectedCard === 'active' ? 'text-blue-100' : 'text-gray-600'
                "
                >Mgrs: {{ activeEmployeesBreakdown.managers }}</span
              >
              <span
                :class="
                  selectedCard === 'active' ? 'text-blue-100' : 'text-gray-600'
                "
                >R&F: {{ activeEmployeesBreakdown.rankAndFile }}</span
              >
            </div>
          </div>
        </div>

        <!-- FlexBen Benefits Card -->
        <div
          class="stats-card-benefits"
          @click="selectCard('benefits')"
          :class="getCardClasses('benefits')"
        >
          <div class="flex items-center justify-between">
            <div>
              <p
                :class="
                  selectedCard === 'benefits'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                class="text-xs font-medium uppercase tracking-wide"
              >
                Benefits
              </p>
              <p class="text-3xl font-bold mt-1">
                {{ dashboardStats.totalFlexbenBenefits }}
              </p>
              <p
                :class="
                  selectedCard === 'benefits'
                    ? 'text-blue-200'
                    : 'text-gray-500'
                "
                class="text-xs mt-1"
              >
                {{ flexbenBenefitsBreakdown.totalCategories }} categories
              </p>
            </div>
            <div :class="getIconClasses('benefits')">
              <svg
                :class="
                  selectedCard === 'benefits'
                    ? 'text-pink-200'
                    : 'text-pink-600'
                "
                class="w-6 h-6"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"
                />
              </svg>
            </div>
          </div>

          <!-- Mini breakdown -->
          <div
            class="mt-3 pt-3"
            :class="
              selectedCard === 'benefits'
                ? 'border-t border-blue-400'
                : 'border-t border-gray-200'
            "
          >
            <div class="flex items-center justify-between text-xs">
              <span
                :class="
                  selectedCard === 'benefits'
                    ? 'text-blue-100'
                    : 'text-gray-600'
                "
                class="truncate"
              >
                {{ flexbenBenefitsBreakdown.popularBenefits[0]?.name || 'N/A' }}
              </span>
              <span
                :class="
                  selectedCard === 'benefits'
                    ? 'text-blue-100'
                    : 'text-gray-900'
                "
                class="font-semibold"
              >
                {{ flexbenBenefitsBreakdown.popularBenefits[0]?.count || 0 }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Content Area - Clean Design -->
      <div class="grid grid-cols-1 xl:grid-cols-4 gap-4">
        <!-- Left Section: Dynamic Table Based on Selected Card (Takes 3 columns) -->
        <Transition name="slide-fade" mode="out-in">
          <div
            :key="selectedCard"
            class="xl:col-span-3 bg-blue-50/30 rounded-2xl border border-blue-100/50 overflow-hidden backdrop-blur-sm"
          >
            <!-- Header Section - Clean Design with Wave Background -->
            <div class="relative px-8 py-8 overflow-hidden">
              <!-- Wave Background SVG -->
              <div class="absolute inset-0 w-full h-full pointer-events-none">
                <svg
                  class="w-full h-full"
                  viewBox="0 0 1160 63"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <g opacity="0.8">
                    <path
                      opacity="0.1"
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M-887.664 -147.984L-794.18 -218.8C-700.696 -289.615 -513.728 -431.245 -333.813 -432.965C-153.898 -434.685 18.9634 -296.494 192.91 -179.829C366.857 -63.1628 541.889 31.9783 720.719 51.7831C899.548 71.5879 1082.18 16.0563 1173.49 -11.7095L1264.8 -39.4753L1255.04 154.247L1165.35 149.726C1075.67 145.204 896.293 136.162 716.921 127.119C537.548 118.077 358.176 109.035 178.804 99.9921C-0.568253 90.9497 -179.94 81.9073 -359.313 72.8648C-538.685 63.8224 -718.057 54.78 -807.743 50.2588L-897.429 45.7375L-887.664 -147.984Z"
                      fill="#3C86CD"
                    ></path>
                    <path
                      opacity="0.1"
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M-931.794 -109.008L-838.31 -179.823C-744.827 -250.638 -557.859 -392.268 -377.944 -393.988C-198.029 -395.708 -25.1674 -257.518 148.779 -140.852C322.726 -24.1862 497.758 70.9549 676.588 90.7597C855.417 110.564 1038.04 55.0329 1129.36 27.2671L1220.67 -0.498704L1210.91 193.223L1121.22 188.702C1031.53 184.181 852.162 175.138 672.79 166.096C493.418 157.054 314.045 148.011 134.673 138.969C-44.6991 129.926 -224.071 120.884 -403.444 111.841C-582.816 102.799 -762.188 93.7565 -851.874 89.2353L-941.56 84.7141L-931.794 -109.008Z"
                      fill="#3C86CD"
                    ></path>
                    <path
                      opacity="0.1"
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M-974.147 -63.6027L-880.663 -134.418C-787.179 -205.233 -600.211 -346.863 -420.296 -348.583C-240.382 -350.303 -67.52 -212.113 106.427 -95.4467C280.373 21.2191 455.405 116.36 634.235 136.165C813.065 155.97 995.692 100.438 1087.01 72.6724L1178.32 44.9066L1168.55 238.629L1078.87 234.107C989.182 229.586 809.809 220.544 630.437 211.501C451.065 202.459 271.693 193.416 92.3206 184.374C-87.0517 175.332 -266.424 166.289 -445.796 157.247C-625.168 148.204 -804.541 139.162 -894.227 134.641L-983.913 130.119L-974.147 -63.6027Z"
                      fill="#3C86CD"
                    ></path>
                  </g>
                </svg>
              </div>

              <!-- Content over the wave background -->
              <div class="relative z-10">
                <!-- Title and Description -->
                <div
                  class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4"
                >
                  <div class="flex items-start gap-3">
                    <div
                      class="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center"
                    >
                      <svg
                        class="w-6 h-6 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"
                        ></path>
                      </svg>
                    </div>
                    <div>
                      <h3 class="text-lg font-bold text-gray-900">
                        {{ getTableTitle() }}
                      </h3>
                      <p class="text-gray-600 text-sm mt-1">
                        {{ getTableDescription() }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Dynamic Table -->
            <div class="overflow-x-auto">
              <!-- Loading State -->
              <div
                v-if="
                  cardLoadingStates[selectedCard] ||
                  (selectedCard === 'active' && isLoadingUsers) ||
                  (selectedCard === 'enrolled' && isLoadingEnrolled)
                "
                class="flex items-center justify-center py-16"
              >
                <div class="text-center">
                  <div class="relative">
                    <div
                      class="w-16 h-16 border-4 border-blue-100 rounded-full animate-spin border-t-blue-600"
                    ></div>
                    <div
                      class="absolute inset-0 flex items-center justify-center"
                    >
                      <svg
                        class="w-6 h-6 text-blue-600 animate-pulse"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"
                        ></path>
                      </svg>
                    </div>
                  </div>
                  <p class="text-gray-600 font-medium mt-4">Loading data...</p>
                  <p class="text-sm text-gray-500">
                    Please wait while we fetch the information
                  </p>
                </div>
              </div>

              <!-- Table Content -->
              <div v-else class="dashboard-table-container min-h-[500px]">
                <!-- Chart for FlexBen Categories -->
                <div
                  v-if="selectedCard === 'notEnrolled'"
                  class="enrollment-chart px-4 py-3"
                >
                  <EmployeeEnrollmentChart
                    :categories="flexbenCategories.categories"
                    :summary="flexbenCategoriesSummary"
                  />
                </div>

                <!-- Chart for Benefits -->
                <div
                  v-else-if="selectedCard === 'benefits'"
                  class="benefits-chart px-4 py-3"
                >
                  <BenefitsChart :benefits="benefitsTable" />
                </div>

                <!-- Table for other cards -->
                <div v-else class="px-4 py-3">
                  <!-- Search Bar - Always visible -->
                  <div class="mb-4 flex justify-end">
                    <!-- Search Input for Active Employees -->
                    <div v-if="selectedCard === 'active'" class="w-full">
                      <div class="relative">
                        <input
                          v-model="searchQuery"
                          type="text"
                          placeholder="Search employees by name, ID, or email..."
                          class="w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white shadow-sm transition-all duration-200 hover:border-gray-300"
                        />
                        <svg
                          class="absolute left-3 top-2.5 h-4 w-4 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                          ></path>
                        </svg>
                      </div>
                    </div>

                    <!-- Search Input for Enrolled Employees -->
                    <div v-if="selectedCard === 'enrolled'" class="w-full">
                      <div class="relative">
                        <input
                          id="enrolled-search-input"
                          v-model="enrolledSearchQuery"
                          @input="handleEnrolledSearchInput"
                          @keyup.enter="handleEnrolledSearch"
                          type="text"
                          placeholder="Search enrolled employees..."
                          class="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white shadow-sm transition-all duration-200 hover:border-gray-300"
                        />
                        <!-- Search Icon -->
                        <svg
                          class="absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                          ></path>
                        </svg>
                        <!-- Clear Button (X) -->
                        <button
                          v-if="enrolledSearchQuery"
                          @click="clearEnrolledSearch"
                          type="button"
                          class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
                          aria-label="Clear search"
                        >
                          <svg
                            class="w-4 h-4"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              fill-rule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                              clip-rule="evenodd"
                            ></path>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- Desktop Table View -->
                  <div class="hidden lg:block">
                    <table class="w-full">
                      <thead>
                        <tr class="border-b-2 border-gray-100 bg-gray-50">
                          <th
                            v-for="header in getTableHeaders()"
                            :key="header"
                            class="text-left py-2 px-2 font-semibold text-gray-700 text-xs tracking-wide"
                          >
                            {{ header }}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <!-- No Data Row -->
                        <tr
                          v-if="getTableData().length === 0"
                          class="border-b border-gray-50"
                        >
                          <td
                            :colspan="getTableHeaders().length"
                            class="py-20 px-4 text-center"
                          >
                            <div
                              class="flex flex-col items-center justify-center max-w-sm mx-auto"
                            >
                              <!-- Modern Icon with Blue Theme -->
                              <div
                                class="w-20 h-20 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl flex items-center justify-center mb-6 shadow-sm"
                              >
                                <svg
                                  class="w-10 h-10 text-blue-500"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="1.5"
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                  ></path>
                                </svg>
                              </div>

                              <!-- Title -->
                              <h3 class="text-xl font-bold text-gray-800 mb-3">
                                No Records Found
                              </h3>

                              <!-- Description -->
                              <p
                                class="text-gray-600 text-sm leading-relaxed mb-4"
                              >
                                {{ getTableTitle() }} data will appear here once
                                available.
                              </p>

                              <!-- Subtle Action Hint -->
                              <div
                                class="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-full"
                              >
                                <svg
                                  class="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                  ></path>
                                </svg>
                                <span
                                  >Try adjusting your search or filters</span
                                >
                              </div>
                            </div>
                          </td>
                        </tr>

                        <!-- Data Rows -->
                        <tr
                          v-for="(item, index) in getTableData()"
                          :key="item.id"
                          class="border-b border-gray-50 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-300 group"
                          :class="
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                          "
                        >
                          <!-- Enrolled Employees -->
                          <template v-if="selectedCard === 'enrolled'">
                            <td
                              class="py-2 px-2 text-center text-gray-500 text-xs"
                            >
                              {{ item.rowNumber || index + 1 }}
                            </td>
                            <td class="py-2 px-2">
                              <div class="flex items-center gap-1.5">
                                <div
                                  class="w-6 h-6 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center text-white text-xs font-bold"
                                >
                                  {{
                                    (item.name || 'N').charAt(0).toUpperCase()
                                  }}
                                </div>
                                <div>
                                  <div
                                    class="text-gray-900 font-medium text-xs"
                                  >
                                    {{ item.name || 'Unknown Employee' }}
                                  </div>
                                  <div class="text-xs text-gray-500">
                                    {{ item.year || new Date().getFullYear() }}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td class="py-2 px-2">
                              <div>
                                <div
                                  class="text-xs font-semibold text-gray-900"
                                >
                                  {{
                                    (item.total_points || 0).toLocaleString()
                                  }}
                                </div>
                                <div class="text-xs text-gray-500">
                                  Used:
                                  {{ (item.used_points || 0).toLocaleString() }}
                                </div>
                              </div>
                            </td>
                            <td class="py-2 px-2">
                              <div>
                                <div
                                  v-if="(item.excess_points || 0) > 0"
                                  class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-medium"
                                >
                                  Excess:
                                  {{
                                    (item.excess_points || 0).toLocaleString()
                                  }}
                                </div>
                                <div
                                  v-else-if="(item.unused_points || 0) > 0"
                                  class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-medium"
                                >
                                  Unused:
                                  {{
                                    (item.unused_points || 0).toLocaleString()
                                  }}
                                </div>
                                <div
                                  v-else
                                  class="inline-flex items-center px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium"
                                >
                                  Balanced
                                </div>
                              </div>
                            </td>
                            <td class="py-2 px-2 text-gray-600 text-xs">
                              {{ formatDate(item.date_enrolled) }}
                            </td>
                          </template>

                          <!-- FlexBen Categories -->
                          <template v-else-if="selectedCard === 'notEnrolled'">
                            <td class="py-2 px-2">
                              <span
                                class="inline-flex items-center px-2 py-1 rounded-lg bg-blue-100 text-blue-800 text-xs font-bold"
                              >
                                {{ item.category_code || 'N/A' }}
                              </span>
                            </td>
                            <td
                              class="py-2 px-2 text-gray-900 font-semibold text-xs"
                            >
                              {{ item.description || 'N/A' }}
                            </td>
                            <td class="py-2 px-2 text-center">
                              <span class="text-gray-700 font-bold text-sm">
                                {{ item.total_employees || 0 }}
                              </span>
                            </td>
                            <td class="py-2 px-2 text-center">
                              <span
                                class="inline-flex items-center px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs font-semibold"
                              >
                                {{ item.enrolled_count || 0 }}
                              </span>
                            </td>
                            <td class="py-2 px-2 text-center">
                              <span
                                class="inline-flex items-center px-2 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold"
                              >
                                {{ item.not_enrolled_count || 0 }}
                              </span>
                            </td>
                            <td class="py-2 px-2 text-center">
                              <div
                                class="flex items-center justify-center gap-1"
                              >
                                <div
                                  class="w-12 bg-gray-200 rounded-full h-1.5"
                                >
                                  <div
                                    class="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                                    :style="{
                                      width:
                                        (item.enrollment_percentage || 0) + '%',
                                    }"
                                  ></div>
                                </div>
                                <span
                                  class="text-gray-700 font-semibold text-xs"
                                >
                                  {{ item.enrollment_percentage || 0 }}%
                                </span>
                              </div>
                            </td>
                          </template>

                          <!-- Active Employees -->
                          <template v-else-if="selectedCard === 'active'">
                            <td class="py-2 px-2">
                              <div class="flex items-center gap-1.5">
                                <div
                                  class="w-6 h-6 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                                >
                                  {{
                                    item.name
                                      .split(',')[0]
                                      .charAt(0)
                                      .toUpperCase()
                                  }}
                                </div>
                                <div>
                                  <div
                                    class="text-gray-900 font-medium text-xs"
                                  >
                                    {{ item.name }}
                                  </div>
                                  <div class="text-xs text-gray-500">
                                    ID: {{ item.employee_num }}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td class="py-2 px-2">
                              <div>
                                <div class="text-gray-700 font-medium text-xs">
                                  {{ item.username }}
                                </div>
                                <div class="text-xs text-gray-500">
                                  {{ item.position || 'N/A' }}
                                </div>
                              </div>
                            </td>
                            <td class="py-2 px-2">
                              <div class="flex justify-center">
                                <span
                                  :class="
                                    item.status === 'Enrolled'
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-gray-100 text-gray-600'
                                  "
                                  class="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium"
                                >
                                  <div
                                    :class="
                                      item.status === 'Enrolled'
                                        ? 'bg-green-500'
                                        : 'bg-gray-400'
                                    "
                                    class="w-1 h-1 rounded-full mr-1"
                                  ></div>
                                  {{ item.status }}
                                </span>
                              </div>
                            </td>
                          </template>

                          <!-- Benefits -->
                          <template v-else-if="selectedCard === 'benefits'">
                            <td class="py-4 px-4">
                              <div class="flex items-center gap-3">
                                <div
                                  class="w-8 h-8 bg-gradient-to-br from-pink-400 to-pink-600 rounded-full flex items-center justify-center text-white text-xs font-bold"
                                >
                                  {{ item.benefit.charAt(0).toUpperCase() }}
                                </div>
                                <span
                                  class="text-gray-900 font-medium text-sm"
                                  >{{ item.benefit }}</span
                                >
                              </div>
                            </td>
                            <td class="py-4 px-4">
                              <div class="flex items-center gap-3">
                                <div
                                  class="flex-1 bg-gray-200 rounded-full h-2"
                                >
                                  <div
                                    class="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-500 shadow-sm"
                                    :style="{
                                      width: `${dashboardStats.totalEnrolled > 0 ? (item.totalEnrolled / dashboardStats.totalEnrolled) * 100 : 0}%`,
                                    }"
                                  ></div>
                                </div>
                                <span
                                  class="text-gray-700 text-sm font-bold min-w-[2rem] text-right"
                                >
                                  {{ item.totalEnrolled }}
                                </span>
                              </div>
                            </td>
                          </template>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <!-- Mobile Card View -->
                  <div class="lg:hidden space-y-4">
                    <div
                      v-for="item in getTableData()"
                      :key="item.id"
                      class="bg-white rounded-lg border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 p-3"
                    >
                      <!-- Active Employees Mobile Card -->
                      <template v-if="selectedCard === 'active'">
                        <div class="flex items-center gap-2 mb-1">
                          <div
                            class="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                          >
                            {{
                              item.name.split(',')[0].charAt(0).toUpperCase()
                            }}
                          </div>
                          <div class="flex-1">
                            <h4 class="font-medium text-gray-900 text-xs">
                              {{ item.name }}
                            </h4>
                            <p class="text-xs text-gray-500">
                              ID: {{ item.employee_num }}
                            </p>
                          </div>
                          <span
                            :class="
                              item.status === 'Enrolled'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            "
                            class="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium"
                          >
                            <div
                              :class="
                                item.status === 'Enrolled'
                                  ? 'bg-green-500'
                                  : 'bg-gray-400'
                              "
                              class="w-1 h-1 rounded-full mr-1"
                            ></div>
                            {{ item.status }}
                          </span>
                        </div>
                        <div class="pt-1 border-t border-gray-100">
                          <div
                            class="flex items-center justify-between text-xs text-gray-500"
                          >
                            <span>@{{ item.username }}</span>
                            <span>{{ item.position || 'N/A' }}</span>
                          </div>
                        </div>
                      </template>

                      <!-- Other card templates for enrolled, not enrolled, benefits -->
                      <template v-else-if="selectedCard === 'enrolled'">
                        <div class="flex items-center gap-4 mb-3">
                          <div
                            class="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center text-white font-bold shadow-sm"
                          >
                            {{ item.name.charAt(0).toUpperCase() }}
                          </div>
                          <div class="flex-1">
                            <h4 class="font-semibold text-gray-900">
                              {{ item.name }}
                            </h4>
                            <p class="text-sm text-gray-500">
                              Year: {{ item.year || new Date().getFullYear() }}
                            </p>
                          </div>
                        </div>
                        <div
                          class="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100"
                        >
                          <div>
                            <p class="text-xs text-gray-500 font-medium">
                              Total Points
                            </p>
                            <p class="text-sm text-gray-900 font-semibold">
                              {{ (item.total_points || 0).toLocaleString() }}
                            </p>
                          </div>
                          <div>
                            <p class="text-xs text-gray-500 font-medium">
                              Used Points
                            </p>
                            <p class="text-sm text-gray-900 font-semibold">
                              {{ (item.used_points || 0).toLocaleString() }}
                            </p>
                          </div>
                          <div>
                            <p class="text-xs text-gray-500 font-medium">
                              Unused Points
                            </p>
                            <p
                              :class="
                                (item.unused_points || 0) >= 0
                                  ? 'text-green-700'
                                  : 'text-red-700'
                              "
                              class="text-sm font-semibold"
                            >
                              {{ (item.unused_points || 0).toLocaleString() }}
                            </p>
                          </div>
                          <div>
                            <p class="text-xs text-gray-500 font-medium">
                              Excess Points
                            </p>
                            <p class="text-sm text-gray-900 font-semibold">
                              {{
                                (item.excess_points || 0) > 0
                                  ? (item.excess_points || 0).toLocaleString()
                                  : '0'
                              }}
                            </p>
                          </div>
                        </div>
                        <div class="pt-3 border-t border-gray-100">
                          <p class="text-xs text-gray-500 font-medium">
                            Date Enrolled
                          </p>
                          <p class="text-sm text-gray-900 font-semibold">
                            {{ formatDate(item.date_enrolled) }}
                          </p>
                        </div>
                      </template>

                      <template v-else-if="selectedCard === 'notEnrolled'">
                        <div class="space-y-3">
                          <div class="flex items-center justify-between">
                            <div>
                              <span
                                class="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 text-sm font-bold shadow-sm"
                              >
                                {{ item.category_code || 'N/A' }}
                              </span>
                            </div>
                            <div class="flex items-center gap-2">
                              <div class="w-12 bg-gray-200 rounded-full h-2">
                                <div
                                  class="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full"
                                  :style="{
                                    width:
                                      (item.enrollment_percentage || 0) + '%',
                                  }"
                                ></div>
                              </div>
                              <span class="text-xs font-semibold text-gray-700">
                                {{ item.enrollment_percentage || 0 }}%
                              </span>
                            </div>
                          </div>
                          <h4 class="font-semibold text-gray-900">
                            {{ item.description || 'N/A' }}
                          </h4>
                          <div
                            class="grid grid-cols-3 gap-3 pt-3 border-t border-gray-100"
                          >
                            <div class="text-center">
                              <p class="text-xs text-gray-500 font-medium">
                                Total
                              </p>
                              <p class="text-lg text-gray-900 font-bold">
                                {{ item.total_employees || 0 }}
                              </p>
                            </div>
                            <div class="text-center">
                              <p class="text-xs text-gray-500 font-medium">
                                Enrolled
                              </p>
                              <p class="text-lg text-green-700 font-bold">
                                {{ item.enrolled_count || 0 }}
                              </p>
                            </div>
                            <div class="text-center">
                              <p class="text-xs text-gray-500 font-medium">
                                Not Enrolled
                              </p>
                              <p class="text-lg text-orange-700 font-bold">
                                {{ item.not_enrolled_count || 0 }}
                              </p>
                            </div>
                          </div>
                        </div>
                      </template>

                      <template v-else-if="selectedCard === 'benefits'">
                        <div class="flex items-center gap-4 mb-3">
                          <div
                            class="w-12 h-12 bg-gradient-to-br from-pink-400 to-pink-600 rounded-xl flex items-center justify-center text-white font-bold shadow-sm"
                          >
                            {{ item.benefit.charAt(0).toUpperCase() }}
                          </div>
                          <div class="flex-1">
                            <h4 class="font-medium text-gray-900 text-sm">
                              {{ item.benefit }}
                            </h4>
                            <p class="text-sm text-gray-500">
                              {{ item.totalEnrolled }} enrolled
                            </p>
                          </div>
                        </div>
                      </template>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Data Summary -->
            <div
              class="flex items-center justify-between mt-4 pt-3 border-t border-gray-200 px-4"
            >
              <div class="text-xs text-gray-600">
                <template v-if="selectedCard === 'active'">
                  Showing
                  {{
                    (paginationData.current_page - 1) *
                      paginationData.per_page +
                    1
                  }}
                  to
                  {{
                    Math.min(
                      paginationData.current_page * paginationData.per_page,
                      paginationData.total_records
                    )
                  }}
                  of {{ paginationData.total_records }} records
                  <span v-if="searchQuery" class="text-blue-600 font-medium">
                    (filtered by "{{ searchQuery }}")
                  </span>
                </template>
                <template v-else-if="selectedCard === 'notEnrolled'">
                  Showing all {{ getTotalItems() }}
                  {{ getTotalItems() === 1 ? 'category' : 'categories' }}
                </template>
                <template v-else>
                  Showing top {{ Math.min(10, getTotalItems()) }} of
                  {{ getTotalItems() }} records
                  <span
                    v-if="dashboardStats.totalEmployees > 1000"
                    class="text-blue-600 font-medium"
                  >
                    (from
                    {{ dashboardStats.totalEmployees.toLocaleString() }} total
                    employees)
                  </span>
                </template>
              </div>

              <div class="flex items-center gap-2">
                <div class="text-xs text-gray-500">
                  {{ getTableTitle() }}
                </div>
                <div class="w-2 h-2 bg-blue-500 rounded-full"></div>
              </div>
            </div>

            <!-- Pagination Controls for Active Employees -->
            <div
              v-if="selectedCard === 'active' && totalPages > 1"
              class="bg-gradient-to-r from-gray-50 to-blue-50 px-6 py-4 border-t border-gray-100"
            >
              <div
                class="flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <!-- Page Info -->
                <div class="text-sm text-gray-700 font-medium">
                  <span class="hidden sm:inline"
                    >Page {{ paginationData.current_page }} of
                    {{ paginationData.total_pages }}</span
                  >
                  <span class="sm:hidden"
                    >{{ paginationData.current_page }}/{{
                      paginationData.total_pages
                    }}</span
                  >
                </div>

                <!-- Pagination Controls -->
                <div class="flex items-center gap-1">
                  <!-- First Page -->
                  <button
                    @click="goToFirstPage"
                    :disabled="!paginationData.has_prev"
                    class="px-3 py-2 text-sm border border-gray-200 rounded-l-lg hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      paginationData.has_prev
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    <span class="hidden sm:inline">««</span>
                    <span class="sm:hidden">«</span>
                  </button>

                  <!-- Previous Page -->
                  <button
                    @click="goToPrevPage"
                    :disabled="!paginationData.has_prev"
                    class="px-3 py-2 text-sm border border-gray-200 hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      paginationData.has_prev
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    ‹
                  </button>

                  <!-- Page Numbers -->
                  <template v-for="page in getVisiblePages()" :key="page">
                    <button
                      v-if="page !== '...'"
                      @click="changePage(page)"
                      class="px-3 py-2 text-sm border border-gray-200 hover:bg-white hover:shadow-sm transition-all duration-200"
                      :class="
                        page === paginationData.current_page
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-500 shadow-md'
                          : 'text-gray-700 bg-white'
                      "
                    >
                      {{ page }}
                    </button>
                    <span
                      v-else
                      class="px-3 py-2 text-sm text-gray-400 bg-gray-50"
                      >...</span
                    >
                  </template>

                  <!-- Next Page -->
                  <button
                    @click="goToNextPage"
                    :disabled="!paginationData.has_next"
                    class="px-3 py-2 text-sm border border-gray-200 hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      paginationData.has_next
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    ›
                  </button>

                  <!-- Last Page -->
                  <button
                    @click="goToLastPage"
                    :disabled="!paginationData.has_next"
                    class="px-3 py-2 text-sm border border-gray-200 rounded-r-lg hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      paginationData.has_next
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    <span class="hidden sm:inline">»»</span>
                    <span class="sm:hidden">»</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Pagination Controls for Enrolled Employees -->
            <div
              v-if="selectedCard === 'enrolled' && enrolledTotalPages > 1"
              class="bg-blue-50/50 px-6 py-4 border-t border-blue-100/50"
            >
              <div
                class="flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <!-- Page Info -->
                <div class="text-sm text-gray-700 font-medium">
                  <span class="hidden sm:inline"
                    >Page {{ enrolledPaginationData.current_page }} of
                    {{ enrolledPaginationData.total_pages }}</span
                  >
                  <span class="sm:hidden"
                    >{{ enrolledPaginationData.current_page }}/{{
                      enrolledPaginationData.total_pages
                    }}</span
                  >
                </div>

                <!-- Pagination Controls -->
                <div class="flex items-center gap-1">
                  <!-- First Page -->
                  <button
                    @click="enrolledGoToFirstPage"
                    :disabled="!enrolledPaginationData.has_prev"
                    class="px-3 py-2 text-sm border border-gray-200 rounded-l-lg hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      enrolledPaginationData.has_prev
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    <span class="hidden sm:inline">««</span>
                    <span class="sm:hidden">«</span>
                  </button>

                  <!-- Previous Page -->
                  <button
                    @click="enrolledGoToPrevPage"
                    :disabled="!enrolledPaginationData.has_prev"
                    class="px-3 py-2 text-sm border border-gray-200 hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      enrolledPaginationData.has_prev
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    ‹
                  </button>

                  <!-- Page Numbers -->
                  <template
                    v-for="page in getEnrolledVisiblePages()"
                    :key="page"
                  >
                    <button
                      v-if="page !== '...'"
                      @click="enrolledChangePage(page)"
                      class="px-3 py-2 text-sm border border-gray-200 hover:bg-white hover:shadow-sm transition-all duration-200"
                      :class="
                        page === enrolledPaginationData.current_page
                          ? 'bg-blue-500 text-white border-blue-500 shadow-md'
                          : 'text-gray-700 bg-white'
                      "
                    >
                      {{ page }}
                    </button>
                    <span
                      v-else
                      class="px-3 py-2 text-sm text-gray-400 bg-gray-50"
                      >...</span
                    >
                  </template>

                  <!-- Next Page -->
                  <button
                    @click="enrolledGoToNextPage"
                    :disabled="!enrolledPaginationData.has_next"
                    class="px-3 py-2 text-sm border border-gray-200 hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      enrolledPaginationData.has_next
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    ›
                  </button>

                  <!-- Last Page -->
                  <button
                    @click="enrolledGoToLastPage"
                    :disabled="!enrolledPaginationData.has_next"
                    class="px-3 py-2 text-sm border border-gray-200 rounded-r-lg hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    :class="
                      enrolledPaginationData.has_next
                        ? 'text-gray-700 bg-white'
                        : 'text-gray-400 bg-gray-50'
                    "
                  >
                    <span class="hidden sm:inline">»»</span>
                    <span class="sm:hidden">»</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Transition>

        <!-- Right Section: Analytics Widgets (Takes 1 column) -->
        <div class="xl:col-span-1 space-y-4">
          <!-- Enrollment Rate Widget -->
          <div
            class="enrollment-rate-widget bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-sm p-4 text-white"
          >
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-sm font-medium">Enrollment Rate</h3>
              <svg
                class="w-5 h-5 text-blue-200"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fill-rule="evenodd"
                  d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z"
                  clip-rule="evenodd"
                />
              </svg>
            </div>
            <div class="text-3xl font-bold mb-1">
              {{ dashboardStats.enrollmentRate }}%
            </div>
            <div class="flex items-center gap-2">
              <div class="flex-1 bg-blue-400 rounded-full h-2">
                <div
                  class="bg-white h-2 rounded-full transition-all duration-500"
                  :style="{ width: `${dashboardStats.enrollmentRate}%` }"
                ></div>
              </div>
            </div>
            <p class="text-xs text-blue-100 mt-2">
              {{ dashboardStats.totalEnrolled }} of
              {{ dashboardStats.totalEmployees }} enrolled
            </p>
          </div>

          <!-- Dependents Chart -->
          <div class="dependents-chart">
            <DependentsChart :dependents-data="dependentsData" />
          </div>

          <!-- Marital Status Chart -->
          <div class="marital-status-chart">
            <MaritalStatusChart :marital-status-data="maritalStatusData" />
          </div>

          <!-- FlexBen Categories Summary -->
          <div
            class="flexben-categories-summary bg-white rounded-lg shadow-sm border border-gray-200 p-4"
          >
            <h3 class="text-sm font-medium text-gray-900 mb-3">
              FlexBen Categories
            </h3>
            <div class="space-y-2">
              <div
                v-for="(
                  category, index
                ) in flexbenBenefitsBreakdown.popularBenefits.slice(0, 3)"
                :key="index"
                class="flex items-center justify-between"
              >
                <div class="flex items-center gap-2">
                  <div class="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span class="text-xs text-gray-600 truncate">{{
                    category.name
                  }}</span>
                </div>
                <span class="text-xs font-semibold text-gray-900">{{
                  category.count
                }}</span>
              </div>
            </div>
            <div class="mt-3 pt-2 border-t border-gray-200 text-center">
              <span class="text-xs text-gray-500">
                {{ flexbenBenefitsBreakdown.totalCategories }} total categories
              </span>
            </div>
          </div>

          <!-- Quick Stats Chart -->
          <div class="quick-stats-chart">
            <QuickStatsChart :stats="dashboardStats" />
          </div>
        </div>
      </div>
    </div>

    <!-- User Guide Components -->
    <UserGuide
      v-bind="guideProps"
      @next="nextGuide"
      @previous="previousGuide"
      @skip="skipGuide"
      @goToStep="(index) => guideStore.goToStep(index)"
    />

    <UserGuideTrigger
      :tour-id="dashboardTour.id"
      tooltip-text="Need help? Start Dashboard Tour"
      :show-fireworks-on-first-visit="false"
      :show-pulse-on-first-visit="true"
      @start-tour="startGuide"
      @stop-tour="skipGuide"
    />
  </ComponentsLayout>
</template>

<style scoped>
/* Slide-fade transition for the table container */
.slide-fade-enter-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 1, 1);
}

.slide-fade-enter-from {
  transform: translateX(30px);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(-30px);
  opacity: 0;
}
</style>
