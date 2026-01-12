<template>
  <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
    <h3 class="text-sm font-medium text-gray-900 mb-4">
      Employee Benefits Enrollment
    </h3>

    <!-- Summary Cards -->
    <div class="grid grid-cols-3 gap-3 mb-6">
      <div class="text-center p-3 bg-pink-50 rounded-lg">
        <div class="text-lg font-bold text-pink-600">{{ totalBenefits }}</div>
        <div class="text-xs text-gray-600">Total Benefits</div>
      </div>
      <div class="text-center p-3 bg-green-50 rounded-lg">
        <div class="text-lg font-bold text-green-600">{{ totalEnrolled }}</div>
        <div class="text-xs text-gray-600">Total Enrolled</div>
      </div>
      <div class="text-center p-3 bg-blue-50 rounded-lg">
        <div class="text-lg font-bold text-blue-600">
          {{ averageEnrollment }}%
        </div>
        <div class="text-xs text-gray-600">Avg Enrollment</div>
      </div>
    </div>

    <!-- Chart Container -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Horizontal Bar Chart -->
      <div>
        <h4 class="text-sm font-medium text-gray-700 mb-3">
          Enrollment by Benefit
        </h4>
        <div class="h-80">
          <canvas ref="barChartCanvas"></canvas>
        </div>
      </div>

      <!-- Donut Chart -->
      <div>
        <h4 class="text-sm font-medium text-gray-700 mb-3">
          Top Benefits Distribution
        </h4>
        <div class="h-80">
          <canvas ref="donutChartCanvas"></canvas>
        </div>
      </div>
    </div>

    <!-- Benefits List with Icons -->
    <div class="mt-6">
      <h4 class="text-sm font-medium text-gray-700 mb-3">All Benefits</h4>
      <div class="space-y-3">
        <div
          v-for="benefit in sortedBenefits"
          :key="benefit.id"
          class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 bg-gradient-to-br from-pink-400 to-pink-600 rounded-full flex items-center justify-center text-white text-sm font-bold"
            >
              {{ getBenefitIcon(benefit.benefit) }}
            </div>
            <div>
              <h5 class="text-sm font-medium text-gray-900">
                {{ benefit.benefit }}
              </h5>
              <p class="text-xs text-gray-500">
                {{ benefit.allowanceType || 'General Benefit' }}
              </p>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <div class="w-20 bg-gray-200 rounded-full h-2">
              <div
                class="bg-pink-500 h-2 rounded-full transition-all duration-500"
                :style="{
                  width: `${getEnrollmentPercentage(benefit.totalEnrolled)}%`,
                }"
              ></div>
            </div>
            <span class="text-sm font-semibold text-gray-900 w-8 text-right">
              {{ benefit.totalEnrolled }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Benefits Categories Breakdown -->
    <div class="mt-6">
      <h4 class="text-sm font-medium text-gray-700 mb-3">
        Benefits by Category
      </h4>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="category in benefitCategories"
          :key="category.name"
          class="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4"
        >
          <div class="flex items-center justify-between mb-2">
            <h5 class="text-sm font-medium text-gray-900">
              {{ category.name }}
            </h5>
            <span class="text-lg font-bold text-pink-600">{{
              category.count
            }}</span>
          </div>
          <div class="w-full bg-pink-200 rounded-full h-2">
            <div
              class="bg-pink-500 h-2 rounded-full transition-all duration-500"
              :style="{ width: `${(category.count / totalEnrolled) * 100}%` }"
            ></div>
          </div>
          <p class="text-xs text-gray-600 mt-1">
            {{ category.percentage }}% of total enrollments
          </p>
        </div>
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
  ArcElement,
  DoughnutController,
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
  ArcElement,
  DoughnutController,
  Title,
  Tooltip,
  Legend
)

const props = defineProps({
  benefits: {
    type: Array,
    required: true,
    default: () => [],
  },
})

const barChartCanvas = ref(null)
const donutChartCanvas = ref(null)
let barChartInstance = null
let donutChartInstance = null

const sortedBenefits = computed(() => {
  return [...props.benefits].sort((a, b) => b.totalEnrolled - a.totalEnrolled)
})

const totalBenefits = computed(() => props.benefits.length)

const totalEnrolled = computed(() => {
  return props.benefits.reduce((sum, benefit) => sum + benefit.totalEnrolled, 0)
})

const averageEnrollment = computed(() => {
  if (totalBenefits.value === 0) return 0
  return Math.round((totalEnrolled.value / totalBenefits.value) * 100) / 100
})

const benefitCategories = computed(() => {
  const categories = {}

  props.benefits.forEach((benefit) => {
    const category = benefit.allowanceType || 'General'
    if (!categories[category]) {
      categories[category] = { name: category, count: 0 }
    }
    categories[category].count += benefit.totalEnrolled
  })

  return Object.values(categories)
    .map((cat) => ({
      ...cat,
      percentage:
        totalEnrolled.value > 0
          ? Math.round((cat.count / totalEnrolled.value) * 100)
          : 0,
    }))
    .sort((a, b) => b.count - a.count)
})

const barChartData = computed(() => {
  const topBenefits = sortedBenefits.value.slice(0, 8) // Show top 8 benefits

  return {
    labels: topBenefits.map((benefit) =>
      benefit.benefit.length > 20
        ? benefit.benefit.substring(0, 20) + '...'
        : benefit.benefit
    ),
    datasets: [
      {
        label: 'Enrolled Employees',
        data: topBenefits.map((benefit) => benefit.totalEnrolled),
        backgroundColor: topBenefits.map((_, index) => {
          const colors = [
            '#EC4899',
            '#F59E0B',
            '#10B981',
            '#3B82F6',
            '#8B5CF6',
            '#EF4444',
            '#06B6D4',
            '#84CC16',
          ]
          return colors[index % colors.length]
        }),
        borderColor: topBenefits.map((_, index) => {
          const colors = [
            '#EC4899',
            '#F59E0B',
            '#10B981',
            '#3B82F6',
            '#8B5CF6',
            '#EF4444',
            '#06B6D4',
            '#84CC16',
          ]
          return colors[index % colors.length]
        }),
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  }
})

const donutChartData = computed(() => {
  const topBenefits = sortedBenefits.value.slice(0, 6) // Show top 6 for donut chart
  const others = sortedBenefits.value
    .slice(6)
    .reduce((sum, benefit) => sum + benefit.totalEnrolled, 0)

  const labels = [
    ...topBenefits.map((b) =>
      b.benefit.length > 15 ? b.benefit.substring(0, 15) + '...' : b.benefit
    ),
  ]
  const data = [...topBenefits.map((b) => b.totalEnrolled)]

  if (others > 0) {
    labels.push('Others')
    data.push(others)
  }

  return {
    labels,
    datasets: [
      {
        data,
        backgroundColor: [
          '#EC4899',
          '#F59E0B',
          '#10B981',
          '#3B82F6',
          '#8B5CF6',
          '#EF4444',
          '#06B6D4',
        ],
        borderColor: [
          '#EC4899',
          '#F59E0B',
          '#10B981',
          '#3B82F6',
          '#8B5CF6',
          '#EF4444',
          '#06B6D4',
        ],
        borderWidth: 2,
        cutout: '60%',
      },
    ],
  }
})

const barChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: 'y',
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      callbacks: {
        label: function (context) {
          return `${context.parsed.x} employees enrolled`
        },
      },
    },
  },
  scales: {
    x: {
      beginAtZero: true,
      grid: {
        display: false,
      },
      ticks: {
        font: {
          size: 11,
        },
      },
    },
    y: {
      grid: {
        display: false,
      },
      ticks: {
        font: {
          size: 10,
        },
      },
    },
  },
}

const donutChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        padding: 15,
        usePointStyle: true,
        font: {
          size: 11,
        },
      },
    },
    tooltip: {
      callbacks: {
        label: function (context) {
          const total = context.dataset.data.reduce((a, b) => a + b, 0)
          const percentage =
            total > 0 ? Math.round((context.parsed / total) * 100) : 0
          return `${context.label}: ${context.parsed} (${percentage}%)`
        },
      },
    },
  },
}

const getBenefitIcon = (benefitName) => {
  const name = benefitName.toLowerCase()
  if (name.includes('christmas')) return 'C'
  if (name.includes('clothing')) return 'C'
  if (name.includes('laundry')) return 'L'
  if (
    name.includes('medical') ||
    name.includes('dental') ||
    name.includes('optical')
  )
    return 'M'
  if (name.includes('rice')) return 'R'
  if (name.includes('hospital') || name.includes('hmo')) return 'H'
  if (name.includes('meal')) return 'M'
  if (name.includes('transport')) return 'T'
  if (name.includes('communication')) return 'C'
  return benefitName.charAt(0).toUpperCase()
}

const getEnrollmentPercentage = (enrolled) => {
  if (totalEnrolled.value === 0) return 0
  return Math.min((enrolled / totalEnrolled.value) * 100, 100)
}

const createBarChart = async () => {
  try {
    await nextTick()
    if (barChartCanvas.value) {
      if (barChartInstance) {
        barChartInstance.destroy()
        barChartInstance = null
      }

      const ctx = barChartCanvas.value.getContext('2d')
      if (ctx) {
        barChartInstance = new ChartJS(ctx, {
          type: 'bar',
          data: barChartData.value,
          options: barChartOptions,
        })
      }
    }
  } catch (error) {
    // Error creating benefits bar chart
  }
}

const createDonutChart = async () => {
  try {
    await nextTick()
    if (donutChartCanvas.value) {
      if (donutChartInstance) {
        donutChartInstance.destroy()
        donutChartInstance = null
      }

      const ctx = donutChartCanvas.value.getContext('2d')
      if (ctx) {
        donutChartInstance = new ChartJS(ctx, {
          type: 'doughnut',
          data: donutChartData.value,
          options: donutChartOptions,
        })
      }
    }
  } catch (error) {
    // Error creating benefits donut chart
  }
}

const createCharts = () => {
  createBarChart()
  createDonutChart()
}

onMounted(() => {
  createCharts()
})

onUnmounted(() => {
  if (barChartInstance) {
    barChartInstance.destroy()
    barChartInstance = null
  }
  if (donutChartInstance) {
    donutChartInstance.destroy()
    donutChartInstance = null
  }
})

watch(
  () => props.benefits,
  () => {
    createCharts()
  },
  { deep: true }
)
</script>
