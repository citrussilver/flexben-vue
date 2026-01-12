<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  // Object of { label: number } or backend error object
  summary: { type: Object, default: () => ({}) },
  // Tailwind grid columns (e.g., 'grid-cols-3')
  columnsClass: { type: String, default: '' },
})

// Handle both simple summary objects and backend error objects
const entries = computed(() => {
  const summary = props.summary || {}

  // Check if this is a backend error object with messages structure
  if (summary.messages && typeof summary.messages === 'object') {
    const errorEntries = []

    // Handle simple message format (like "message": "error text")
    if (summary.messages.message) {
      errorEntries.push(['Error Message', 1])
      return errorEntries
    }

    // Add error counts - check both old and new structure
    if (summary.messages.error_count !== undefined) {
      errorEntries.push(['Total Errors', summary.messages.error_count])
    } else if (summary.messages.errors?.total_errors !== undefined) {
      errorEntries.push(['Total Errors', summary.messages.errors.total_errors])
    }

    if (summary.messages.invalid_error_count !== undefined) {
      errorEntries.push([
        'Invalid Entries',
        summary.messages.invalid_error_count,
      ])
    } else if (summary.messages.errors?.invalid_header_count !== undefined) {
      errorEntries.push([
        'Invalid Headers',
        summary.messages.errors.invalid_header_count,
      ])
    }

    if (summary.messages.duplicate_error_count !== undefined) {
      errorEntries.push([
        'Duplicate Entries',
        summary.messages.duplicate_error_count,
      ])
    } else if (summary.messages.errors?.error_duplicate_counter !== undefined) {
      errorEntries.push([
        'Duplicate Entries',
        summary.messages.errors.error_duplicate_counter,
      ])
    }

    // Add specific error types from the error object - check both old and new structure
    const errorObj = summary.messages.error || summary.messages.errors
    if (errorObj && typeof errorObj === 'object') {
      Object.entries(errorObj).forEach(([key, value]) => {
        // Skip count fields
        if (
          [
            'total_errors',
            'invalid_header_count',
            'error_duplicate_counter',
            'invalid_header_count',
          ].includes(key)
        ) {
          return
        }

        const count = Array.isArray(value)
          ? value.length
          : typeof value === 'number'
            ? value
            : 1
        const label = key
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (l) => l.toUpperCase())
        errorEntries.push([label, count])
      })
    }

    return errorEntries
  }

  // Fallback to simple object entries
  return Object.entries(summary)
})

const resolvedColumnsClass = computed(() => {
  if (props.columnsClass) return props.columnsClass
  const count = entries.value.length
  if (count <= 2) return 'grid-cols-2'
  if (count === 3) return 'grid-cols-3'
  if (count === 4) return 'grid-cols-4'
  return 'grid-cols-3'
})
</script>

<template>
  <div class="-mx-6 bg-gray-100 p-4">
    <h2 v-if="title" class="text-sm font-semibold">{{ title }}</h2>
    <p v-if="subtitle" class="text-xs text-gray-500 mb-4">{{ subtitle }}</p>

    <div class="grid gap-4 text-center mb-4" :class="resolvedColumnsClass">
      <div
        v-for="([label, count], idx) in entries"
        :key="label + '-' + idx"
        class="p-2 rounded-lg bg-white"
      >
        <p class="text-xl text-red-500 font-bold">{{ count }}</p>
        <p class="text-sm text-gray-700 whitespace-nowrap">{{ label }}</p>
      </div>
    </div>
  </div>
</template>
