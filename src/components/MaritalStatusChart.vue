<template>
  <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
    <h3 class="text-sm font-medium text-gray-900 mb-4">Marital Status</h3>
    <div class="h-64">
      <canvas ref="chartCanvas"></canvas>
    </div>
    <div class="mt-4 grid grid-cols-2 gap-2">
      <div
        v-for="item in maritalStatusData.slice(0, 4)"
        :key="item.status"
        class="flex items-center gap-2"
      >
        <div
          class="w-3 h-3 rounded-full"
          :style="{ backgroundColor: item.color }"
        ></div>
        <span class="text-xs text-gray-600 truncate">{{ item.status }}</span>
        <span class="text-xs font-semibold text-gray-900 ml-auto">{{
          item.count
        }}</span>
      </div>
    </div>
    <div
      v-if="maritalStatusData.length > 4"
      class="mt-2 pt-2 border-t border-gray-200 text-center"
    >
      <span class="text-xs text-gray-500"
        >+{{ maritalStatusData.length - 4 }} more statuses</span
      >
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
import { Bar } from 'vue-chartjs'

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
  maritalStatusData: {
    type: Array,
    required: true,
  },
})

const chartCanvas = ref(null)
let chartInstance = null

const chartData = computed(() => {
  const sortedData = [...props.maritalStatusData].sort(
    (a, b) => b.count - a.count
  )
  return {
    labels: sortedData.map((item) => item.status),
    datasets: [
      {
        label: 'Count',
        data: sortedData.map((item) => item.count),
        backgroundColor: sortedData.map((item) => item.color),
        borderColor: sortedData.map((item) => item.color),
        borderWidth: 1,
        borderRadius: 4,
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
          const total = context.dataset.data.reduce((a, b) => a + b, 0)
          const percentage = total > 0 ? Math.round((value / total) * 100) : 0
          return `${value} (${percentage}%)`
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
    // Error creating marital status chart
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
  () => props.maritalStatusData,
  () => {
    createChart()
  },
  { deep: true }
)
</script>
