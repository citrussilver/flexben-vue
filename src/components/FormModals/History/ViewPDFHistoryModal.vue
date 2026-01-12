<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

import companyLogoSmall from '@/assets/abstract_shape_logo.jpg'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { is_allow_reset_forms } = storeToRefs(sysStore)

import { updateFormStatusByIdAPI } from '@/https/history-api.js'

// Watch for changes in the reset forms flag
watch(is_allow_reset_forms, (newValue, oldValue) => {}, { immediate: true })

const props = defineProps({
  enrollmentData: {
    type: Object,
    required: true,
  },
  isEditMode: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
  employeeFlexbenFormId: {
    type: [String, Number],
    required: true,
  },
})

const emit = defineEmits(['close', 'create-successful', 'update-successful'])

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

const pdfDoc = ref(null)
const pdfPreviewUrl = ref('')
const isLoadingPreview = ref(true)
const isResetting = ref(false)

const handleRequestReset = async () => {
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="text-sm font-semibold">Are you sure you want to reset this enrollment form?</span><br><span class="text-xs text-gray-600">This action will reset the form status and allow the employee to re-enroll.</span>',
    '',
    'warning',
    true,
    3000
  )

  if (confirmed) {
    try {
      isResetting.value = true

      const response = await updateFormStatusByIdAPI(
        props.employeeFlexbenFormId
      )

      // Show success message
      await showModal(
        '<span class="text-sm font-semibold text-green-600">Form Reset Successful!</span><br><span class="text-xs text-gray-600">The enrollment form has been reset and the employee can now re-enroll.</span>',
        '',
        'success',
        false,
        3000
      )

      // Emit success event to parent component
      emit('update-successful')

      // Close the modal
      close()
    } catch (error) {
      // Show error message
      await showModal(
        '<span class="text-sm font-semibold text-red-600">Reset Failed!</span><br><span class="text-xs text-gray-600">There was an error resetting the form. Please try again.</span>',
        '',
        'error',
        false,
        3000
      )
    } finally {
      isResetting.value = false
      isTemporarilyHidden.value = false
    }
  } else {
    isTemporarilyHidden.value = false
  }
}

/**
 * Converts an image URL to a Base64 data string.
 * Also returns the original image dimensions.
 * @param {string} url The URL of the image to convert.
 * @returns {Promise<{dataUrl: string, width: number, height: number}>} A promise that resolves with the Base64 data URL and dimensions.
 */
const getImageData = (url) => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'Anonymous'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      ctx.drawImage(img, 0, 0)
      const dataURL = canvas.toDataURL('image/png')
      resolve({
        dataUrl: dataURL,
        width: img.naturalWidth,
        height: img.naturalHeight,
      })
    }
    img.onerror = reject
    img.src = url
  })
}

const calculateAge = (birthdate) => {
  if (!birthdate) return 'N/A'
  const birthDate = new Date(birthdate)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const m = today.getMonth() - birthDate.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
}

const generateAndPreviewPdf = async () => {
  isLoadingPreview.value = true
  const doc = new jsPDF()
  const data = props.enrollmentData?.data || props.enrollmentData

  // Get image data and dimensions
  const {
    dataUrl: logoBase64,
    width: imgWidth,
    height: imgHeight,
  } = await getImageData(companyLogoSmall)

  // Define max height for the logo area and calculate width to maintain aspect ratio
  const addHeader = (doc, pageNumber) => {
    const maxLogoHeight = 20 // The max height you want for the logo in the PDF
    const aspectRatio = imgWidth / imgHeight
    const logoWidth = maxLogoHeight * aspectRatio
    const logoHeight = maxLogoHeight

    // Add the image, now with correct proportions
    doc.addImage(logoBase64, 'PNG', 15, 15, logoWidth, logoHeight)

    // Header
    doc.setFontSize(12)
    doc.text('COMPANY NAME', 105, 25, { align: 'center' })

    // --- Section Separator (only on page 1) ---
    if (pageNumber === 1) {
      const separatorY = 38
      const separatorText = ' DETAILS '
      doc.setFontSize(10)
      const textWidth = doc.getTextWidth(separatorText)
      const pageWidth = doc.internal.pageSize.getWidth()
      const textX = (pageWidth - textWidth) / 2
      doc.setLineWidth(0.1)
      doc.line(15, separatorY, textX - 2, separatorY) // Line before text
      doc.text(separatorText, textX, separatorY, { baseline: 'middle' })
      doc.line(textX + textWidth + 2, separatorY, pageWidth - 15, separatorY) // Line after text
    }
  }

  const headerHeightPage1 = 50 // Starting Y for content on page 1
  const headerHeightOtherPages = 40 // Starting Y for content on subsequent pages

  // Helper function to handle page breaks gracefully
  const checkAndAddPage = (doc, currentY, requiredHeight) => {
    const pageHeight = doc.internal.pageSize.getHeight()
    const footerHeight = 20 // The space reserved for the footer
    if (currentY + requiredHeight > pageHeight - footerHeight) {
      doc.addPage()
      return headerHeightOtherPages // Return the new starting Y for subsequent pages
    }
    return currentY
  }

  let currentY = 50 // Start position for content

  // --- Personnel Information (4-column layout) ---
  doc.setFontSize(10)
  const col1Label = 15
  const col2Value = 50
  const col3Label = 115
  const col4Value = 155
  const lineHeight = 6

  // Get personnel information from the new API structure
  const personnelInfo = data.personnel_information || {}

  // Row 1
  doc.text('Name:', col1Label, currentY)
  doc.text(
    (personnelInfo.name || data.full_name || 'N/A').replace(/\t/g, '').trim(),
    col2Value,
    currentY
  )
  doc.text('Date Enrolled:', col3Label, currentY)
  doc.text(
    (personnelInfo.date_enrolled || data.date_enrolled || 'N/A')
      .replace(/\t/g, '')
      .trim(),
    col4Value,
    currentY
  )
  currentY += lineHeight

  // Row 2
  doc.text('Employee Number:', col1Label, currentY)
  doc.text(
    (personnelInfo.employee_number || data.employee_num || 'N/A')
      .replace(/\t/g, '')
      .trim(),
    col2Value,
    currentY
  )
  doc.text('Occupation:', col3Label, currentY)
  let occupationText = (
    personnelInfo.occupation ||
    data.occupation ||
    'Not set'
  )
    .replace(/\t/g, '')
    .trim()
  if (occupationText.length >= 22) {
    occupationText = occupationText.substring(0, 19) + '...'
  }
  doc.text(occupationText, col4Value, currentY)
  currentY += lineHeight

  // Row 3
  doc.text('Gender:', col1Label, currentY)
  doc.text(
    (personnelInfo.gender || data.gender || 'N/A').replace(/\t/g, '').trim(),
    col2Value,
    currentY
  )
  doc.text('Civil Status:', col3Label, currentY)
  doc.text(
    (personnelInfo.civil_status || data.civil_status?.description || 'N/A')
      .replace(/\t/g, '')
      .trim(),
    col4Value,
    currentY
  )
  currentY += lineHeight

  // Row 4
  doc.text('Flex-Ben Year:', col1Label, currentY)
  doc.text(
    String(personnelInfo.flexben_year || data.flexben_year || 'N/A')
      .replace(/\t/g, '')
      .trim(),
    col2Value,
    currentY
  )
  doc.text('Available Points:', col3Label, currentY)
  doc.text(
    Number(
      personnelInfo.available_flexben_points?.replace(/,/g, '') ||
        data.total_available_flexben_points ||
        0
    ).toLocaleString(),
    col4Value,
    currentY
  )
  currentY += 15 // Add extra space before the table

  doc.text(
    'Note: This would serve as your confirmation of your flexible benefit enrollment.'.replace(
      /\t/g,
      ''
    ),
    15,
    currentY
  )

  currentY += 15

  // Flex Points Summary Table - Handle new API structure
  let selectedCashAllowances = []
  let selectedMedicalBenefits = []

  // Check if we have the new API structure with flex_points_summary
  if (data.flex_points_summary && Array.isArray(data.flex_points_summary)) {
    // Use the new structure
    const flexPointsData = data.flex_points_summary.map((item) => [
      item.benefit_name.replace(/\t/g, ''),
      item.value.replace(/\t/g, ''),
      (Number(item.points?.replace(/,/g, '')) || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    ])
    selectedCashAllowances = flexPointsData
  } else if (data.benefits_groups) {
    // Fallback to old structure
    selectedCashAllowances =
      data.benefits_groups.cash_allowance?.map((allowance) => {
        const selectedPoint = allowance.points.find((p) => p.selected === 1)
        return selectedPoint
          ? [
              allowance.description.replace(/\t/g, ''),
              selectedPoint.description.replace(/\t/g, ''),
              (Number(selectedPoint.points) || 0).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }),
            ]
          : [allowance.description.replace(/\t/g, ''), 'None', '0.00']
      }) || []

    selectedMedicalBenefits =
      data.benefits_groups.medical_benefits?.map((benefit) => {
        const selectedPoint = benefit.points.find((p) => p.selected === 1)
        return selectedPoint
          ? [
              benefit.description.replace(/\t/g, ''),
              selectedPoint.description.replace(/\t/g, ''),
              (Number(selectedPoint.points) || 0).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }),
            ]
          : [benefit.description.replace(/\t/g, ''), 'None', '0.00']
      }) || []
  }

  const summaryBody = []

  if (selectedCashAllowances.length > 0) {
    // Add a subheading row for Cash Allowances
    summaryBody.push([
      {
        content: 'Cash Allowances',
        colSpan: 3,
        styles: { fontStyle: 'bold', fillColor: [243, 244, 246] },
      },
    ])
    summaryBody.push(...selectedCashAllowances)
  }

  if (selectedMedicalBenefits.length > 0) {
    // Add a subheading row for Medical Benefits
    summaryBody.push([
      {
        content: 'Medical Benefits',
        colSpan: 3,
        styles: { fontStyle: 'bold', fillColor: [243, 244, 246] },
      },
    ])
    summaryBody.push(...selectedMedicalBenefits)
  }

  // Add footer data directly to the body to inherit alternating row styles
  const summary = data.summary || {}
  const footerData = [
    [
      {
        content: 'Total Used Flex Points:',
        colSpan: 2,
        styles: { halign: 'right', fontStyle: 'bold' },
      },
      {
        content: Number(
          summary.total_points_used?.replace(/,/g, '') ||
            data.used_flex_points ||
            0
        ).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        styles: { halign: 'right', fontStyle: 'bold' },
      },
    ],
    [
      {
        content: 'Remaining Points:',
        colSpan: 2,
        styles: { halign: 'right', fontStyle: 'bold' },
      },
      {
        content: Number(
          summary.remaining_points?.replace(/,/g, '') ||
            data.unused_flex_points ||
            0
        ).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        styles: { halign: 'right', fontStyle: 'bold' },
      },
    ],
    [
      {
        content: 'Excess Flex Points:',
        colSpan: 2,
        styles: { halign: 'right', fontStyle: 'bold' },
      },
      {
        content: Number(data.excess_flex_points || 0).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        styles: { halign: 'right', fontStyle: 'bold' },
      },
    ],
  ]

  if (summaryBody.length > 0) {
    summaryBody.push(...footerData)
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Benefits', 'Value', 'Points']],
    body: summaryBody,
    theme: 'grid',
    styles: {
      cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
      lineWidth: {
        right: 0,
        left: 0,
      },
    },
    columnStyles: {
      0: { cellWidth: '42%' }, // Benefits column
      1: { cellWidth: '33%' }, // Value column
      2: { cellWidth: '25%', halign: 'right' }, // Points column
    },
    alternateRowStyles: { fillColor: [243, 244, 246] }, // Tailwind's bg-gray-100,
    headStyles: {
      fillColor: false,
      textColor: [0, 0, 0],
    },
    didParseCell: (data) => {
      // Right-align the 'Points' header cell
      if (data.section === 'head' && data.column.index === 2) {
        data.cell.styles.halign = 'right'
      }
      // Make the subheadings bold
      if (data.section === 'body' && data.cell.raw.colSpan === 3) {
        const cellText = String(data.cell.raw)
        if (cellText.length > 66) {
          data.cell.styles.fontSize = 8 // Decrease font size for long text
        }
      }
    },
  })

  // TODO: create a dynamic computation that will handle benefits total
  // 10 - custom spacing to add on top of LIST OF DEPENDENTS
  currentY = doc.lastAutoTable.finalY + 10

  // Dependents Table - Handle new API structure
  const dependents = []

  // Check if we have the new API structure with dependents array
  if (data.dependents && Array.isArray(data.dependents)) {
    // Use the new structure
    data.dependents.forEach((dep) => {
      dependents.push([
        dep.name.replace(/\t/g, ''),
        dep.relationship.replace(/\t/g, ''),
        dep.gender?.replace(/\t/g, '') || 'N/A',
        dep.civil_status?.replace(/\t/g, '') || 'N/A',
        dep.birthday?.replace(/\t/g, '') || 'N/A',
        dep.age || calculateAge(dep.birthday),
      ])
    })
  } else if (
    data.coverage_type?.description !== 'Without dependent' &&
    data.benefits_groups &&
    data.benefits_groups.medical_benefits
  ) {
    // Fallback to old structure
    data.benefits_groups.medical_benefits.forEach((benefit) => {
      if (
        benefit.policy &&
        Array.isArray(benefit.dependents) &&
        benefit.dependents.length > 0
      ) {
        benefit.dependents.forEach((dep) => {
          dependents.push([
            dep.full_name.replace(/\t/g, ''),
            dep.relationship.replace(/\t/g, ''),
            dep.gender.replace(/\t/g, ''),
            dep.civil_status.replace(/\t/g, ''),
            dep.birthdate.replace(/\t/g, ''),
            calculateAge(dep.birthdate),
          ])
        })
      }
    })
  }

  if (dependents.length > 0) {
    // --- Section Separator for Dependents ---
    const separatorText = ' LIST OF DEPENDENTS '
    doc.setFontSize(10)
    const textWidth = doc.getTextWidth(separatorText)
    const pageWidth = doc.internal.pageSize.getWidth()
    const textX = (pageWidth - textWidth) / 2

    // Check if there's enough space for the separator and some table content
    currentY = checkAndAddPage(doc, currentY, 30) // 30 is an arbitrary value for separator + some rows
    currentY += 15 // Add space after previous content or at top of new page

    doc.setLineWidth(0.1)
    doc.line(15, currentY, textX - 2, currentY) // Line before text
    doc.text(separatorText, textX, currentY, { baseline: 'middle' })
    doc.line(textX + textWidth + 2, currentY, pageWidth - 15, currentY) // Line after text

    currentY += 10 // Add space before the table

    autoTable(doc, {
      startY: currentY,
      head: [
        [
          'Full Name',
          'Relationship',
          'Gender',
          'Civil Status',
          'Birthday',
          'Age',
        ],
      ],
      body: dependents,
      theme: 'grid',
      styles: {
        cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
        lineWidth: {
          right: 0,
          left: 0,
        },
      },
      headStyles: { fillColor: false, textColor: [0, 0, 0] },
      alternateRowStyles: { fillColor: [229, 231, 235] }, // Tailwind's bg-gray-200
    })
    currentY = doc.lastAutoTable.finalY
  }

  // --- Add Footer with Page Numbers to all pages ---
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i) // Go to page i

    // Add header to each page
    addHeader(doc, i)

    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    // Add a line separator at the bottom
    const footerLineY = pageHeight - 15
    doc.setLineWidth(0.1)
    doc.line(15, footerLineY, pageWidth - 15, footerLineY)

    // Add page number text below the line
    const pageNumText = `Page: ${i}/${pageCount}`
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100) // Set text to a light gray
    doc.text(pageNumText, pageWidth - 15, footerLineY + 5, { align: 'right' })
  }

  // Store the generated document
  pdfDoc.value = doc

  // Generate a data URI for the iframe preview
  pdfPreviewUrl.value = doc.output('datauristring')
  isLoadingPreview.value = false
}

const handlePDFDownload = async () => {
  if (!pdfDoc.value) {
    return
  }
  // Save the PDF
  const data = props.enrollmentData?.data || props.enrollmentData
  const personnelInfo = data.personnel_information || {}
  const name = personnelInfo.name || data.full_name || 'Unknown'
  const fileName = `${name.replace(/\s+/g, '_')}_Enrollment_Form`
  pdfDoc.value.save(`${fileName}.pdf`)
}

const cancel = async () => {
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="text-sm font-semibold">Are you sure you want to stop viewing this PDF Enrollment Summary?</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    isTemporarilyHidden.value = true
    close()
  } else {
    isTemporarilyHidden.value = false
  }
}

onMounted(async () => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'

  try {
    const res = await sysStore.fetchSysModules()

    const settingsRes = await sysStore.fetchSysSettings()
  } catch (error) {}

  generateAndPreviewPdf()
})

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})
</script>
<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <div
      v-if="!isTemporarilyHidden"
      data-modal-content
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[864px] my-[64px] flex flex-col h-[90vh]"
    >
      <div
        id="submitted-enrollment-form-pdf-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-sm">
            FlexBen Enrollment Form
          </div>
        </div>
        <div v-else class="flex items-center mt-4">
          <svg
            class="w-10 h-10 me-3 text-gray-200 dark:text-gray-700"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              d="M10 0a10 10 0 1 0 10 10A10.011 10.011 0 0 0 10 0Zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 13a8.949 8.949 0 0 1-4.951-1.488A3.987 3.987 0 0 1 9 13h2a3.987 3.987 0 0 1 3.951 3.512A8.949 8.949 0 0 1 10 18Z"
            />
          </svg>
          <div>
            <div
              class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-32 mb-2"
            ></div>
            <div
              class="w-48 h-2 bg-gray-200 rounded-full dark:bg-gray-700"
            ></div>
          </div>
        </div>
        <span class="sr-only">Skeleton Loading...</span>

        <button
          type="button"
          class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-all duration-200 ease-in-out active:translate-y-1"
          @click="cancel"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 5L15 15M5 15L15 5L5 15Z"
              stroke="#1A1A1A"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <div
        id="submitted-enrollment-form-pdf-form-content"
        class="flex-grow overflow-y-auto my-4 border border-gray-200 dark:border-gray-700 rounded-md"
      >
        <div
          v-if="isLoadingPreview"
          class="flex items-center justify-center h-full"
        >
          <p class="text-gray-500">Generating PDF preview...</p>
        </div>
        <iframe v-else :src="pdfPreviewUrl" class="w-full h-full"></iframe>
      </div>

      <div id="submitted-enrollment-form-pdf-button-group" class="mt-auto pt-4">
        <div class="flex gap-2 justify-end">
          <AnimatedFormButton
            :bgColor="'bg-transparent'"
            :label="'Cancel'"
            :textColor="'text-gray-600'"
            @click="cancel"
          />
          <AnimatedFormButton
            v-if="is_allow_reset_forms"
            class=""
            :bgColor="'bg-red-500'"
            :textColor="'text-white'"
            :label="isResetting ? 'Resetting...' : 'Request Reset'"
            :disabled="isResetting"
            @click="handleRequestReset"
          />
          <AnimatedFormButton
            class=""
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Download'"
            @click="handlePDFDownload"
          />
        </div>
      </div>
    </div>
  </div>
</template>
