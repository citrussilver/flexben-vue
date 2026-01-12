// src/https/dashboard-api.js
// Dedicated API file for Dashboard endpoints
// Following the standard pattern from benefits-groups-api.js

import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

// =====================================================
// ENROLLMENT & HISTORY ENDPOINTS
// =====================================================

/**
 * Get all flexben form history
 * Endpoint: GET /api/employee-flexben-forms/flexben-history
 * Returns: All enrollment records with form status, year, etc.
 * Response structure: { status: 'success', data: { flexben_form_history: [...] } }
 */
export const getDashboardHistoryAPI = () => {
  return api.get(`${apiPath}/employee-flexben-forms/flexben-history`)
}

/**
 * Get specific flexben form history by ID
 * Endpoint: GET /api/employee-flexben-forms/flexben-history/:id
 * Returns: Single enrollment record details
 */
export const getDashboardHistoryByIdAPI = (id) => {
  return api.get(`${apiPath}/employee-flexben-forms/flexben-history/${id}`)
}

// =====================================================
// USER & EMPLOYEE ENDPOINTS
// =====================================================

/**
 * Get all users with complete profile information
 * Endpoint: POST /api/users (requires JSON body with pagination)
 * Returns: All users with position, job grade, civil status, etc.
 * Response structure: { status: 200, data: [...], pagination: {...}, search: string }
 */
export const getDashboardUsersAPI = (page = 1, limit = 10, search = '') => {
  return api.post(`${apiPath}/users`, {
    page: page,
    limit: limit,
    search: search,
  })
}

/**
 * Get users count for dashboard statistics
 * Endpoint: POST /api/users (with count only)
 * Returns: Total count of users for statistics
 * Note: The main users API already returns total_records in pagination
 */
export const getDashboardUsersCountAPI = () => {
  return api.post(`${apiPath}/users`, {
    page: 1,
    limit: 1, // Just get 1 record to get total count
    search: '',
  })
}

/**
 * Get specific user by ID
 * Endpoint: GET /api/users/:id
 * Returns: Single user with detailed profile
 */
export const getDashboardUserByIdAPI = (id) => {
  return api.get(`${apiPath}/users/${id}`)
}

// =====================================================
// DEPENDENTS ENDPOINTS
// =====================================================

/**
 * Get all employee dependents list
 * Endpoint: GET /api/employee-flexben-forms/dependents-list
 * Returns: List of all dependents (admin sees all, employee sees their own)
 * Response structure: { status: 'success', data: [...] }
 */
export const getDashboardDependentsListAPI = () => {
  return api.get(`${apiPath}/employee-flexben-forms/dependents-list`)
}

/**
 * Get dependents list by specific employee and year
 * Endpoint: POST /api/employee-flexben-forms/dependents-list-by-employee
 * Payload: { user_id: number, flexben_year: string }
 * Returns: Dependents for specific employee and year
 */
export const getDashboardDependentsByEmployeeAPI = (payload) => {
  return api.post(
    `${apiPath}/employee-flexben-forms/dependents-list-by-employee`,
    payload
  )
}

// =====================================================
// BENEFITS & GROUPS ENDPOINTS
// =====================================================

/**
 * Get all benefits groups
 * Endpoint: GET /api/benefits-groups
 * Returns: All benefits groups with their details
 */
export const getDashboardBenefitsGroupsAPI = () => {
  return api.get(`${apiPath}/benefits-groups`)
}

/**
 * Get specific benefit group by ID
 * Endpoint: GET /api/benefits-groups/:id
 * Returns: Single benefit group with allowance type, benefit type, dependent type
 */
export const getDashboardBenefitGroupByIdAPI = (id) => {
  return api.get(`${apiPath}/benefits-groups/${id}`)
}

// =====================================================
// DEPARTMENTS ENDPOINTS (if available)
// =====================================================

/**
 * Get all departments
 * Endpoint: GET /api/departments
 * Returns: All departments list
 */
export const getDashboardDepartmentsAPI = () => {
  return api.get(`${apiPath}/departments`)
}

/**
 * Get specific department by ID
 * Endpoint: GET /api/departments/:id
 * Returns: Single department details
 */
export const getDashboardDepartmentByIdAPI = (id) => {
  return api.get(`${apiPath}/departments/${id}`)
}

// =====================================================
// CIVIL STATUS ENDPOINTS
// =====================================================

/**
 * Get all civil status options
 * Endpoint: GET /api/civil-status
 * Returns: All civil status options
 */
export const getDashboardCivilStatusAPI = () => {
  return api.get(`${apiPath}/civil-status`)
}

// =====================================================
// POSITIONS ENDPOINTS
// =====================================================

/**
 * Get all positions
 * Endpoint: GET /api/positions
 * Returns: All positions list
 */
export const getDashboardPositionsAPI = () => {
  return api.get(`${apiPath}/positions`)
}

// =====================================================
// FLEXBEN YEARS ENDPOINTS
// =====================================================

/**
 * Get all flexben years
 * Endpoint: GET /api/flexben-years
 * Returns: All flexben years including active status
 */
export const getDashboardFlexbenYearsAPI = () => {
  return api.get(`${apiPath}/flexben-years`)
}

/**
 * Get active flexben year
 * Endpoint: GET /api/flexben-year/active-year
 * Returns: Currently active flexben year with filing period info
 * Response structure: { status: 'success', data: { year, filing_start_date, filing_end_date, is_filing_period } }
 */
export const getDashboardActiveFlexbenYearAPI = () => {
  return api.get(`${apiPath}/flexben-year/active-year`)
}

// =====================================================
// FLEXBEN CATEGORIES ENDPOINTS
// =====================================================

/**
 * Get all flexben categories
 * Endpoint: GET /api/flexben-category
 * Returns: All flexben categories
 */
export const getDashboardFlexbenCategoriesAPI = () => {
  return api.get(`${apiPath}/flexben-category`)
}

/**
 * Get active flexben categories only
 * Endpoint: GET /api/flexben-category/active
 * Returns: Active flexben categories
 */
export const getDashboardActiveFlexbenCategoriesAPI = () => {
  return api.get(`${apiPath}/flexben-category/active`)
}

// =====================================================
// ENROLLED FLEXBEN ENDPOINTS
// =====================================================

/**
 * Get enrolled flexben employees with pagination
 * Endpoint: POST /api/employee-flexben-forms/enrolled-flexben
 * Returns: Enrolled employees with pagination metadata
 * Response structure: { message: string, data: [...], pagination: {...}, search: string }
 */
export const getDashboardEnrolledFlexbenAPI = (
  page = 1,
  limit = 10,
  search = ''
) => {
  return api.post(`${apiPath}/employee-flexben-forms/enrolled-flexben`, {
    page: page,
    limit: limit,
    search: search,
  })
}

/**
 * Get specific enrolled flexben employee by ID
 * Endpoint: GET /api/employee-flexben-forms/enrolled-flexben/:id
 * Returns: Single enrolled employee details
 */
export const getDashboardEnrolledFlexbenByIdAPI = (id) => {
  return api.get(`${apiPath}/employee-flexben-forms/enrolled-flexben/${id}`)
}

// =====================================================
// STATISTICS & ANALYTICS ENDPOINTS
// =====================================================

/**
 * Get employee enrollment form data
 * Endpoint: GET /api/employee-flexben-forms
 * Returns: Current employee's form data with points, status, etc.
 */
export const getDashboardEmployeeFormAPI = () => {
  return api.get(`${apiPath}/employee-flexben-forms`)
}

/**
 * Get dashboard summary statistics
 * This is a helper function that combines multiple API calls
 * Returns: Combined dashboard statistics
 */
export const getDashboardSummaryAPI = async () => {
  try {
    const [historyRes, usersRes, dependentsRes, benefitsRes, activeYearRes] =
      await Promise.all([
        getDashboardHistoryAPI(),
        getDashboardUsersAPI(),
        getDashboardDependentsListAPI(),
        getDashboardBenefitsGroupsAPI(),
        getDashboardActiveFlexbenYearAPI(),
      ])

    return {
      history: historyRes?.data || null,
      users: usersRes?.data || null,
      dependents: dependentsRes?.data || null,
      benefits: benefitsRes?.data || null,
      activeYear: activeYearRes?.data || null,
    }
  } catch (error) {
    throw error
  }
}

/**
 * Get comprehensive dashboard statistics
 * Endpoint: GET /api/users/employee-count
 * Query params: year (optional) - Filter statistics by specific flexben year
 * Returns: Complete dashboard statistics including active year, enrollment data, etc.
 * Response structure: { status: 'success', data: { active_year, enrolled, not_enrolled, active, benefits, enrollment_rate, dependents, marital_status, flexben_categories, quick_stats } }
 */
export const getDashboardStatisticsAPI = (year = null) => {
  const params = year ? { year } : {}
  return api.get(`${apiPath}/users/employee-count`, { params })
}

// =====================================================
// DOWNLOAD ENDPOINTS
// =====================================================

/**
 * Download users Excel file
 * Endpoint: GET /api/users/download-excel
 * Returns: Excel file blob
 */
export const downloadDashboardUsersExcelAPI = () => {
  return api.get(`${apiPath}/users/download-excel`, {
    responseType: 'blob',
  })
}

// =====================================================
// HELPER FUNCTIONS FOR DASHBOARD ANALYTICS
// =====================================================

/**
 * Fetch all dashboard data in parallel
 * Returns: Object with all dashboard data
 */
export const fetchAllDashboardDataAPI = async () => {
  try {
    const [
      historyRes,
      usersRes,
      dependentsRes,
      benefitsRes,
      categoriesRes,
      activeYearRes,
    ] = await Promise.all([
      getDashboardHistoryAPI(),
      getDashboardUsersAPI(),
      getDashboardDependentsListAPI(),
      getDashboardBenefitsGroupsAPI(),
      getDashboardActiveFlexbenCategoriesAPI(),
      getDashboardActiveFlexbenYearAPI(),
    ])

    return {
      history: historyRes?.data || null,
      users: usersRes?.data?.data || usersRes?.data || null,
      dependents: dependentsRes?.data?.data || dependentsRes?.data || null,
      benefits: benefitsRes?.data || null,
      categories: categoriesRes?.data || null,
      activeYear: activeYearRes?.data || null,
    }
  } catch (error) {
    throw error
  }
}

/**
 * Calculate enrollment statistics from history data
 * @param {Array} historyData - Enrollment history data
 * @returns {Object} Enrollment statistics
 */
export const calculateEnrollmentStats = (historyData) => {
  if (!historyData || !Array.isArray(historyData)) {
    return {
      totalEnrollments: 0,
      totalEnrolled: 0,
      totalNotEnrolled: 0,
      enrollmentRate: 0,
      byYear: {},
      byStatus: {},
    }
  }

  const stats = {
    totalEnrollments: historyData.length,
    totalEnrolled: 0,
    totalNotEnrolled: 0,
    enrollmentRate: 0,
    byYear: {},
    byStatus: {},
  }

  historyData.forEach((record) => {
    // Count by status (form_status == 2 means enrolled)
    if (record.form_status == 2) {
      stats.totalEnrolled++
    } else {
      stats.totalNotEnrolled++
    }

    // Group by year
    const year = record.flexben_year
    if (!stats.byYear[year]) {
      stats.byYear[year] = { enrolled: 0, notEnrolled: 0, total: 0 }
    }
    stats.byYear[year].total++
    if (record.form_status == 2) {
      stats.byYear[year].enrolled++
    } else {
      stats.byYear[year].notEnrolled++
    }

    // Group by status
    const status = record.form_status
    stats.byStatus[status] = (stats.byStatus[status] || 0) + 1
  })

  return stats
}

/**
 * Calculate user demographics from users data
 * @param {Array} usersData - Users data
 * @returns {Object} Demographics statistics
 */
export const calculateUserDemographics = (usersData) => {
  if (!usersData || !Array.isArray(usersData)) {
    return {
      totalUsers: 0,
      byGender: { Male: 0, Female: 0, Other: 0 },
      byCivilStatus: {},
      byPosition: {},
      byCoverageType: { 'With Dependent': 0, 'Without Dependent': 0 },
    }
  }

  const demographics = {
    totalUsers: usersData.length,
    byGender: { Male: 0, Female: 0, Other: 0 },
    byCivilStatus: {},
    byPosition: {},
    byCoverageType: { 'With Dependent': 0, 'Without Dependent': 0 },
  }

  usersData.forEach((user) => {
    // Count by gender
    if (user.gender === 'Male') {
      demographics.byGender.Male++
    } else if (user.gender === 'Female') {
      demographics.byGender.Female++
    } else {
      demographics.byGender.Other++
    }

    // Count by civil status
    const civilStatus = user.civil_status || 'Unknown'
    demographics.byCivilStatus[civilStatus] =
      (demographics.byCivilStatus[civilStatus] || 0) + 1

    // Count by position
    const position = user.position_title || 'Unknown'
    demographics.byPosition[position] =
      (demographics.byPosition[position] || 0) + 1

    // Count by coverage type
    if (user.coverage_type === 'With Dependent') {
      demographics.byCoverageType['With Dependent']++
    } else {
      demographics.byCoverageType['Without Dependent']++
    }
  })

  return demographics
}

/**
 * Calculate dependents statistics
 * @param {Array} dependentsData - Dependents data
 * @param {Boolean} isAdmin - Whether user is admin
 * @returns {Object} Dependents statistics
 */
export const calculateDependentsStats = (dependentsData, isAdmin = false) => {
  if (!dependentsData || !Array.isArray(dependentsData)) {
    return {
      totalDependents: 0,
      totalEmployeesWithDependents: 0,
      byRelationship: {},
      byGender: { Male: 0, Female: 0, Other: 0 },
      byAge: { '0-18': 0, '19-35': 0, '36-60': 0, '60+': 0 },
    }
  }

  const stats = {
    totalDependents: 0,
    totalEmployeesWithDependents: 0,
    byRelationship: {},
    byGender: { Male: 0, Female: 0, Other: 0 },
    byAge: { '0-18': 0, '19-35': 0, '36-60': 0, '60+': 0 },
  }

  if (isAdmin) {
    // For admin, count total employees with dependents
    const uniqueEmployees = new Set()
    dependentsData.forEach((record) => {
      if (record.user_id) {
        uniqueEmployees.add(record.user_id)
      }
      stats.totalDependents += record.no_of_dependent || 0
    })
    stats.totalEmployeesWithDependents = uniqueEmployees.size
  } else {
    // For regular user, count their dependents
    stats.totalDependents = dependentsData.length

    dependentsData.forEach((dependent) => {
      // Count by relationship
      const relationship = dependent.relationship || 'Unknown'
      stats.byRelationship[relationship] =
        (stats.byRelationship[relationship] || 0) + 1

      // Count by gender
      if (dependent.gender === 'Male') {
        stats.byGender.Male++
      } else if (dependent.gender === 'Female') {
        stats.byGender.Female++
      } else {
        stats.byGender.Other++
      }

      // Count by age
      const age = dependent.age || 0
      if (age <= 18) {
        stats.byAge['0-18']++
      } else if (age <= 35) {
        stats.byAge['19-35']++
      } else if (age <= 60) {
        stats.byAge['36-60']++
      } else {
        stats.byAge['60+']++
      }
    })
  }

  return stats
}
