import api from './api.js'

export const getReportsAPI = () => {
  return api.get('api/reports')
}

export const generateReportAPI = (
  reportId,
  year = null,
  employeeNumbers = null
) => {
  const payload = {
    report_id: reportId,
  }

  // Add year if provided
  if (year) {
    payload.year = year
  }

  // Add employee_numbers array if provided
  if (
    employeeNumbers &&
    Array.isArray(employeeNumbers) &&
    employeeNumbers.length > 0
  ) {
    payload.employee_numbers = employeeNumbers
  }

  return api.post('api/reports/generate', payload, {
    responseType: 'blob',
  })
}

export const getEnrolledEmployeesListAPI = (flexbenYear = null) => {
  const payload = {
    flexben_year: flexbenYear || 2025,
  }

  return api.post('api/reports/enrolled-employees-list', payload)
}
