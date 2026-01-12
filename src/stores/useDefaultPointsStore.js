// src/stores/useDefaultPointsStore.js

import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  getDefaultPointsByIdFlexbenCategory,
  uploadDefaultPointsAPI,
  downloadDefaultPointsAPI,
  updateDefaultPointsByIdFlexbenCategory,
} from '@/https/default-points-api.js'

export const useDefaultPointsStore = defineStore(
  'useDefaultPointsStore',
  () => {
    const defaultPoints = ref([])
    const isLoading = ref(false)

    const fetchDefaultPointsByCategory = async (default_flexben_points_id) => {
      isLoading.value = true
      try {
        const res = await getDefaultPointsByIdFlexbenCategory(
          default_flexben_points_id
        )

        const responseData = res?.data?.data
        if (Array.isArray(responseData)) {
          defaultPoints.value = responseData.map((item) => formatItem(item))
        } else if (responseData && typeof responseData === 'object') {
          const dataArray = Object.values(responseData)
          defaultPoints.value = dataArray.map((item) => formatItem(item))
        } else {
          defaultPoints.value = []
        }
      } catch (error) {
        defaultPoints.value = []
      } finally {
        isLoading.value = false
      }
    }

    const formatItem = (item) => ({
      default_flexben_points_id: item.default_flexben_points_id,
      allowance_type: item.allowance_type?.description || '-',
      benefits_group: item.benefits_group?.description || '-',
      benefits_group_id: item.benefits_group_id,
      flexben_category_id: item.flexben_category_id,
      amount: item.amount,
      points: item.points,
    })

    const uploadPoint = async (row) => {
      try {
        return await uploadDefaultPointsAPI(row)
      } catch (error) {
        if (error.response) {
          return error.response
        }
        return { status: 500, data: { message: 'Unexpected error' } }
      }
    }

    const downloadTemplate = async (
      default_flexben_points_id,
      categoryName
    ) => {
      try {
        const res = await downloadDefaultPointsAPI(default_flexben_points_id, {
          responseType: 'blob',
        })

        const blob = new Blob([res.data], {
          type:
            res.headers?.['content-type'] ||
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })

        const safeName =
          categoryName?.replace(/[<>:"/\\|?*]+/g, '_') || 'Category'
        const fileName = `Default Points template(${safeName}).xlsx`

        const link = document.createElement('a')
        const url = window.URL.createObjectURL(blob)
        link.href = url
        link.download = fileName
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      } catch (error) {
        // Error downloading template
      }
    }

    const updateDefaultPoints = async (id, payload) => {
      try {
        const res = await updateDefaultPointsByIdFlexbenCategory(id, payload)

        if (payload.id) {
          await fetchDefaultPointsByCategory(payload.id)
        }
        return { success: true, data: res.data }
      } catch (error) {
        return { success: false, error }
      }
    }

    return {
      uploadPoint,
      defaultPoints,
      isLoading,
      fetchDefaultPointsByCategory,
      downloadTemplate,
      updateDefaultPoints,
    }
  }
)
