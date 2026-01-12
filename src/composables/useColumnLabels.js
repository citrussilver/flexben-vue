// src/composables/useColumnLabels.js
export const useColumnLabels = () => {
  // Centralized mapping
  const labelMap = {
    dt_created: 'Date Created',
    dt_updated: 'Date Updated',
    is_active: 'Status',
  }

  const applyLabels = (columns) => {
    return columns.map((col) => ({
      ...col,
      label: labelMap[col.key] || col.label || col.key, // fallback
    }))
  }

  return { applyLabels }
}
