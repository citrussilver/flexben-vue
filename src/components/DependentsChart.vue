<template>
  <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
    <h3 class="text-sm font-medium text-gray-900 mb-4">Dependents</h3>
    <div class="flex items-center justify-center">
      <div class="relative w-48 h-48">
        <canvas ref="chartCanvas"></canvas>
        <div class="absolute inset-0 flex items-center justify-center">
          <div class="text-center">
            <div class="text-2xl font-bold text-blue-600">
              {{ dependentsPercentage }}%
            </div>
            <div class="text-xs text-gray-500">have dependents</div>
          </div>
        </div>
      </div>
    </div>
    <div class="mt-4 space-y-2">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-blue-500"></div>
          <span class="text-xs text-gray-600">With Dependents</span>
        </div>
        <span class="text-sm font-semibold text-gray-900">{{
          dependentsData.with
        }}</span>
      </div>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-gray-400"></div>
          <span class="text-xs text-gray-600">Without Dependents</span>
        </div>
        <span class="text-sm font-semibold text-gray-900">{{
          dependentsData.without
        }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  DoughnutController,
} from 'chart.js'
import { Doughnut } from 'vue-chartjs'

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, DoughnutController)

const props = defineProps({
  dependentsData: {
    type: Object,
    required: true,
  },
})

const chartCanvas = ref(null)
let chartInstance = null

const dependentsPercentage = computed(() => {
  const total = props.dependentsData.with + props.dependentsData.without
  return total > 0 ? Math.round((props.dependentsData.with / total) * 100) : 0
})

const chartData = computed(() => ({
  labels: ['With Dependents', 'Without Dependents'],
  datasets: [
    {
      data: [props.dependentsData.with, props.dependentsData.without],
      backgroundColor: ['#3B82F6', '#9CA3AF'],
      borderColor: ['#3B82F6', '#9CA3AF'],
      borderWidth: 2,
      cutout: '60%',
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      callbacks: {
        label: function (context) {
          const label = context.label || ''
          const value = context.parsed
          const total = context.dataset.data.reduce((a, b) => a + b, 0)
          const percentage = total > 0 ? Math.round((value / total) * 100) : 0
          return `${label}: ${value} (${percentage}%)`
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
          type: 'doughnut',
          data: chartData.value,
          options: chartOptions,
        })
      }
    }
  } catch (error) {
    // Error creating dependents chart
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
  () => props.dependentsData,
  () => {
    createChart()
  },
  { deep: true }
)
</script>
