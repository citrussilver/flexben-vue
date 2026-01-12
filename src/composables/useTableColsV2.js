/**
 * useTableColsV2.vue - Enhanced version useTableCols.js that doesn't rely on order of parameters
 * Made stoic by Lan Nachor 😹
 * Sept. 06, 2025
 *
 **/
export function useTableColumnsV2() {
  /**
   * Converts object keys to column definitions for a DataTable.
   * @param {Array} data - Array of objects from the API.
   * @param {Object} options - Configuration options.
   * @param {Array} [options.include] - Keys to include. If provided, 'exclude' is ignored.
   * @param {Array} [options.exclude] - Keys to exclude. Used only if 'include' is not provided.
   * @param {Object} [options.labels] - Custom labels for specific keys (e.g., { first_name: 'First Name' }).
   * @param {Object} [options.classes] - Custom CSS classes for specific keys (e.g., { amount: 'text-right' }).
   * @returns {Array} An array of column definitions.
   */
  function generateColumnsV2(data = [], options = {}) {
    if (!Array.isArray(data) || data.length === 0) return []

    const { include = [], exclude = [], labels = {}, classes = {} } = options

    const allKeys = Object.keys(data[0])

    // Determine which keys to process. "include" takes precedence.
    const keysToProcess =
      include.length > 0
        ? include
        : allKeys.filter((key) => !exclude.includes(key))

    return keysToProcess.map((key) => ({
      label: labels[key] || formatLabel(key),
      key,
      sortable: true,
      // Use custom class if provided, otherwise a default.
      class: classes[key] || 'whitespace-nowrap',
    }))
  }

  /**
   * Formats a key string into a human-readable label.
   * @param {string} key - The key to format.
   * @returns {string} The formatted label.
   */
  function formatLabel(key) {
    return key
      .replace(/_/g, ' ') // Replace underscores with spaces
      .replace(/\b\w/g, (c) => c.toUpperCase()) // Capitalize each word
  }

  return { generateColumnsV2 }
}
