<template>
  <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
    <h3 class="text-sm font-medium text-gray-900 mb-4">
      Employee Enrollment by Category
    </h3>

    <!-- Summary Cards -->
    <div class="grid grid-cols-4 gap-3 mb-6">
      <div class="text-center p-3 bg-blue-50 rounded-lg">
        <div class="text-lg font-bold text-blue-600">
          {{ summary.totalCategories }}
        </div>
        <div class="text-xs text-gray-600">Total Categories</div>
      </div>
      <div class="text-center p-3 bg-green-50 rounded-lg">
        <div class="text-lg font-bold text-green-600">
          {{ summary.totalEnrolled }}
        </div>
        <div class="text-xs text-gray-600">Total Enrolled</div>
      </div>
      <div class="text-center p-3 bg-orange-50 rounded-lg">
        <div class="text-lg font-bold text-orange-600">
          {{ summary.totalNotEnrolled }}
        </div>
        <div class="text-xs text-gray-600">Total Not Enrolled</div>
      </div>
      <div class="text-center p-3 bg-purple-50 rounded-lg">
        <div class="text-lg font-bold text-purple-600">
          {{ summary.enrollmentPercentage }}%
        </div>
        <div class="text-xs text-gray-600">Overall Rate</div>
      </div>
    </div>

    <!-- Chart Container -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Stacked Bar Chart -->
      <div>
        <h4 class="text-sm font-medium text-gray-700 mb-3">
          Enrollment Distribution
        </h4>
        <div class="h-64">
          <canvas ref="stackedChartCanvas"></canvas>
        </div>
      </div>

      <!-- Enrollment Percentage Chart -->
      <div>
        <h4 class="text-sm font-medium text-gray-700 mb-3">
          Enrollment Rate by Category
        </h4>
        <div class="h-64">
          <canvas ref="percentageChartCanvas"></canvas>
        </div>
      </div>
    </div>

    <!-- Detailed Table -->
    <div class="mt-6">
      <h4 class="text-sm font-medium text-gray-700 mb-3">Category Details</h4>
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th
                class="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Category
              </th>
              <th
                class="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Description
              </th>
              <th
                class="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Total
              </th>
              <th
                class="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Enrolled
              </th>
              <th
                class="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Not Enrolled
              </th>
              <th
                class="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Rate
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr
              v-for="category in categories"
              :key="category.category_code"
              class="hover:bg-gray-50"
            >
              <td
                class="px-3 py-2 whitespace-nowrap text-sm font-medium text-gray-900"
              >
                {{ category.category_code }}
              </td>
              <td class="px-3 py-2 text-sm text-gray-600 max-w-xs truncate">
                {{ category.description }}
              </td>
              <td
                class="px-3 py-2 whitespace-nowrap text-sm text-center text-gray-900"
              >
                {{ category.total_employees }}
              </td>
              <td class="px-3 py-2 whitespace-nowrap text-center">
                <span
                  class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                >
                  {{ category.enrolled_count }}
                </span>
              </td>
              <td class="px-3 py-2 whitespace-nowrap text-center">
                <span
                  class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800"
                >
                  {{ category.not_enrolled_count }}
                </span>
              </td>
              <td class="px-3 py-2 whitespace-nowrap text-center">
                <div class="flex items-center justify-center">
                  <div class="w-16 bg-gray-200 rounded-full h-2 mr-2">
                    <div
                      class="bg-blue-500 h-2 rounded-full transition-all duration-500"
                      :style="{ width: `${category.enrollment_percentage}%` }"
                    ></div>
                  </div>
                  <span class="text-sm text-gray-900"
                    >{{ category.enrollment_percentage }}%</span
                  >
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  Title,
  Tooltip,
  Legend
)

const props = defineProps({
  categories: {
    type: Array,
    required: true,
    default: () => [],
  },
  summary: {
    type: Object,
    required: true,
    default: () => ({
      totalCategories: 0,
      totalEnrolled: 0,
      totalNotEnrolled: 0,
      enrollmentPercentage: 0,
    }),
  },
})

const stackedChartCanvas = ref(null)
const percentageChartCanvas = ref(null)
let stackedChartInstance = null
let percentageChartInstance = null

const stackedChartData = computed(() => {
  const sortedCategories = [...props.categories].sort(
    (a, b) => b.total_employees - a.total_employees
  )

  return {
    labels: sortedCategories.map((cat) => cat.category_code),
    datasets: [
      {
        label: 'Enrolled',
        data: sortedCategories.map((cat) => cat.enrolled_count),
        backgroundColor: '#10B981',
        borderColor: '#10B981',
        borderWidth: 1,
      },
      {
        label: 'Not Enrolled',
        data: sortedCategories.map((cat) => cat.not_enrolled_count),
        backgroundColor: '#F59E0B',
        borderColor: '#F59E0B',
        borderWidth: 1,
      },
    ],
  }
})

const percentageChartData = computed(() => {
  const sortedCategories = [...props.categories].sort(
    (a, b) => b.enrollment_percentage - a.enrollment_percentage
  )

  return {
    labels: sortedCategories.map((cat) => cat.category_code),
    datasets: [
      {
        label: 'Enrollment Rate (%)',
        data: sortedCategories.map((cat) => cat.enrollment_percentage),
        backgroundColor: sortedCategories.map((cat) => {
          if (cat.enrollment_percentage >= 80) return '#10B981'
          if (cat.enrollment_percentage >= 50) return '#F59E0B'
          return '#EF4444'
        }),
        borderColor: sortedCategories.map((cat) => {
          if (cat.enrollment_percentage >= 80) return '#10B981'
          if (cat.enrollment_percentage >= 50) return '#F59E0B'
          return '#EF4444'
        }),
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  }
})

const stackedChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
    },
    tooltip: {
      callbacks: {
        afterLabel: function (context) {
          const total =
            context.dataset.data[context.dataIndex] +
            (context.datasetIndex === 0
              ? stackedChartData.value.datasets[1].data[context.dataIndex]
              : stackedChartData.value.datasets[0].data[context.dataIndex])
          const percentage =
            total > 0 ? Math.round((context.parsed.y / total) * 100) : 0
          return `${percentage}% of category total`
        },
      },
    },
  },
  scales: {
    x: {
      stacked: true,
      grid: {
        display: false,
      },
    },
    y: {
      stacked: true,
      beginAtZero: true,
      grid: {
        display: false,
      },
    },
  },
}

const percentageChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      callbacks: {
        label: function (context) {
          return `${context.parsed.y}% enrollment rate`
        },
      },
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      max: 100,
      grid: {
        display: false,
      },
      ticks: {
        callback: function (value) {
          return value + '%'
        },
      },
    },
  },
}

const createStackedChart = async () => {
  try {
    await nextTick()
    if (stackedChartCanvas.value) {
      if (stackedChartInstance) {
        stackedChartInstance.destroy()
        stackedChartInstance = null
      }

      const ctx = stackedChartCanvas.value.getContext('2d')
      if (ctx) {
        stackedChartInstance = new ChartJS(ctx, {
          type: 'bar',
          data: stackedChartData.value,
          options: stackedChartOptions,
        })
      }
    }
  } catch (error) {
    // Error creating stacked chart
  }
}

const createPercentageChart = async () => {
  try {
    await nextTick()
    if (percentageChartCanvas.value) {
      if (percentageChartInstance) {
        percentageChartInstance.destroy()
        percentageChartInstance = null
      }

      const ctx = percentageChartCanvas.value.getContext('2d')
      if (ctx) {
        percentageChartInstance = new ChartJS(ctx, {
          type: 'bar',
          data: percentageChartData.value,
          options: percentageChartOptions,
        })
      }
    }
  } catch (error) {
    // Error creating percentage chart
  }
}

const createCharts = () => {
  createStackedChart()
  createPercentageChart()
}

onMounted(() => {
  createCharts()
})

onUnmounted(() => {
  if (stackedChartInstance) {
    stackedChartInstance.destroy()
    stackedChartInstance = null
  }
  if (percentageChartInstance) {
    percentageChartInstance.destroy()
    percentageChartInstance = null
  }
})

watch(
  () => props.categories,
  () => {
    createCharts()
  },
  { deep: true }
)
</script>
