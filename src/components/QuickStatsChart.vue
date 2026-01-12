<template>
  <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
    <h3 class="text-sm font-medium text-gray-900 mb-4">Quick Stats</h3>
    <div class="h-48">
      <canvas ref="chartCanvas"></canvas>
    </div>
    <div class="mt-4 grid grid-cols-2 gap-3">
      <div class="text-center p-2 bg-green-50 rounded">
        <div class="text-lg font-bold text-green-600">
          {{ stats.totalEnrolled }}
        </div>
        <div class="text-xs text-gray-600">Enrolled</div>
      </div>
      <div class="text-center p-2 bg-orange-50 rounded">
        <div class="text-lg font-bold text-orange-600">
          {{ stats.totalNotEnrolled }}
        </div>
        <div class="text-xs text-gray-600">Pending</div>
      </div>
      <div class="text-center p-2 bg-blue-50 rounded">
        <div class="text-lg font-bold text-blue-600">
          {{ stats.totalEmployees }}
        </div>
        <div class="text-xs text-gray-600">Active</div>
      </div>
      <div class="text-center p-2 bg-pink-50 rounded">
        <div class="text-lg font-bold text-pink-600">
          {{ stats.totalFlexbenBenefits }}
        </div>
        <div class="text-xs text-gray-600">Benefits</div>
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
  stats: {
    type: Object,
    required: true,
  },
})

const chartCanvas = ref(null)
let chartInstance = null

const chartData = computed(() => {
  const statsData = [
    { label: 'Enrolled', value: props.stats.totalEnrolled, color: '#10B981' },
    { label: 'Pending', value: props.stats.totalNotEnrolled, color: '#F59E0B' },
    { label: 'Active', value: props.stats.totalEmployees, color: '#3B82F6' },
    {
      label: 'Benefits',
      value: props.stats.totalFlexbenBenefits,
      color: '#EC4899',
    },
  ]

  return {
    labels: statsData.map((item) => item.label),
    datasets: [
      {
        label: 'Count',
        data: statsData.map((item) => item.value),
        backgroundColor: statsData.map((item) => item.color),
        borderColor: statsData.map((item) => item.color),
        borderWidth: 1,
        borderRadius: 6,
        borderSkipped: false,
      },
    ],
  }
})

const chartOptions = {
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
          const value = context.parsed.x
          return `${value} ${context.label.toLowerCase()}`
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
          size: 11,
        },
      },
    },
  },
}

const createChart = async () => {
  try {
    await nextTick()
    if (chartCanvas.value) {
      if (chartInstance) {
        chartInstance.destroy()
        chartInstance = null
      }

      const ctx = chartCanvas.value.getContext('2d')
      if (ctx) {
        chartInstance = new ChartJS(ctx, {
          type: 'bar',
          data: chartData.value,
          options: chartOptions,
        })
      }
    }
  } catch (error) {
    // Error creating quick stats chart
  }
}

onMounted(() => {
  createChart()
})

onUnmounted(() => {
  if (chartInstance) {
    chartInstance.destroy()
    chartInstance = null
  }
})

watch(
  () => props.stats,
  () => {
    createChart()
  },
  { deep: true }
)
</script>
