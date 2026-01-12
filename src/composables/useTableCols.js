export function useTableColumns() {
  /**
   * Converts object keys to column definitions
   * @param {Array} data - Array of objects from API
   * @param {Array} excludeKeys - Keys to exclude from columns
   * @returns {Array} column definitions
   */
  function generateColumns(
    data = [],
    excludeKeys = [],
    customLabels = {},
    formatters = {}
  ) {
    if (!Array.isArray(data) || data.length === 0) return []

    return Object.keys(data[0])
      .filter((key) => !excludeKeys.includes(key))
      .map((key) => ({
        label: customLabels[key] || formatLabel(key),
        key,
        sortable: true,
        class: getDefaultClass(key),
        formatter:
          typeof formatters[key] === 'function' ? formatters[key] : undefined,
      }))
  }

  function formatLabel(key) {
    return key
      .replace(/_/g, ' ') // underscores to spaces
      .replace(/\b\w/g, (c) => c.toUpperCase()) // capitalize each word
  }

  function getDefaultClass(key) {
    return key === 'role_id'
      ? 'min-w-[5px] whitespace-nowrap'
      : 'whitespace-nowrap'
  }

  return { generateColumns }
}
