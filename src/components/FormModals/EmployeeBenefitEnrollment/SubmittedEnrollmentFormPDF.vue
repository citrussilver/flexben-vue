<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import { formatNumber, formatNumberWithCommas } from '@/utils/helpers.js'

import appConstants from '@/constants/index.js'

const companyLogo = appConstants.APP_ICON_ALT
const clientName = appConstants.CLIENT_NAME || 'Company Name' // Fallback if CLIENT_NAME is not set
const enrollmentFormImportantNote = appConstants.ENROLLMENT_FORM_IMPORTANT_NOTE

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { globalSysSettings } = storeToRefs(sysStore)

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()
const { user } = storeToRefs(authStore)

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()
const { employeeFlexbenForms } = storeToRefs(employeeFlexbenFormStore)

import { formatDate } from '@/utils/helpers.js'

const props = defineProps({
  enrollmentData: {
    type: Object,
    required: true,
  },
  isEditMode: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
})

const emit = defineEmits([
  'close',
  'create-successful',
  'update-successful',
  'pdf-generated',
])

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

const stringLengthLimit = 67
const fontSize = 8

const pdfDoc = ref(null)
const pdfPreviewUrl = ref('')
const isLoadingPreview = ref(true)

const handleRequestReset = async () => {}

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
  const data = props.enrollmentData

  // Test - Artificially add data
  // Loop to generate multiple test data entries with incrementing IDs
  // const testDataEntries = []

  // for (let i = 0; i < 50; i++) {
  //   const testData = {
  //     allowed_relationships: "",
  //     dependents: [],
  //     description: "TST9 Test Long String Benefit Test 999 NINE NINE NINE (ABC PLAN SELECTION) 18 and ABOVE",
  //     id: i.toString() + 'abcde',
  //     is_hmo_employee: "0",
  //     is_required_dependent: "0",
  //     points: [],
  //   }
  //   testDataEntries.push(testData)
  // }

  // data.benefits_groups.cash_allowance.push(...testDataEntries)

  // for (let i = 0; i < 120; i++) {
  //   const testData = {
  //     age: 15,
  //     birthdate: "2010-03-19",
  //     civil_status: "Single",
  //     first_name: "Yidhari",
  //     full_name: "Yidhari y Murphy",
  //     gender: "Female",
  //     id: "12",
  //     last_name: "Murphy",
  //     middle_name: "",
  //     occupation: "Student",
  //     relationship: "Siblings",
  //   }
  //   testDataEntries.push(testData)
  // }

  // data.benefits_groups.medical_benefits[1].dependents.push(...testDataEntries)

  // Get image data and dimensions
  const {
    dataUrl: logoBase64,
    width: imgWidth,
    height: imgHeight,
  } = await getImageData(companyLogo)

  // Calculate actual header dimensions to avoid overlap
  // Logo: starts at Y=15, height=20, ends at Y=35
  // Company name: at Y=25, with font size 12 (~4-5px line height), so ends around Y=30
  // We need to start content below the header with safe padding
  const maxLogoHeight = 20
  const logoStartY = 15
  const logoEndY = logoStartY + maxLogoHeight // Y=35
  const companyNameY = 25
  const companyNameLineHeight = 5 // Approximate line height for font size 12
  const companyNameEndY = companyNameY + companyNameLineHeight // Y=30
  const headerBottomY = Math.max(logoEndY, companyNameEndY) // Y=35 (logo is lower)
  const headerPadding = 20 // Extra padding to ensure no overlap
  const headerSafeStartY = headerBottomY + headerPadding // Y=35 + 20 = 55, but let's use 60 for extra safety

  // Constants
  const headerHeightPage1 = 50 // Starting Y for content on page 1
  const headerHeightOtherPages = 90 // Safe start Y for subsequent pages (calculated from header: 35 + 55 padding = 90)
  const footerHeight = 20 // The space reserved for the footer

  // ============================================
  // PHASE 1: CALCULATE PAGE REQUIREMENTS
  // ============================================

  // Helper function to truncate description if longer than 66 characters
  const truncateDescription = (description) => {
    const cleaned = description.replace(/\t/g, '')
    if (cleaned.length >= stringLengthLimit) {
      return cleaned.substring(0, stringLengthLimit) + '...'
    }
    return cleaned
  }

  // Calculate benefits lines
  const selectedCashAllowances = data.benefits_groups.cash_allowance.map(
    (allowance) => {
      const selectedPoint = allowance.points.find((p) => p.selected === 1)
      return selectedPoint
        ? [
            // truncateDescription(allowance.description),
            allowance.description,
            // truncateDescription(selectedPoint.description),
            selectedPoint.description,
            selectedPoint.points > 0
              ? (Number(selectedPoint.points) || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              : '-',
          ]
        : [
            // truncateDescription(allowance.description),
            allowance.description,
            'None',
            '-',
          ]
    }
  )

  const selectedMedicalBenefits = data.benefits_groups.medical_benefits.flatMap(
    (benefit) => {
      // Check if this is a required dependent medical benefit
      if (benefit.is_required_dependent === '1') {
        // Check if dependents array exists and has items
        if (
          !Array.isArray(benefit.dependents) ||
          benefit.dependents.length === 0
        ) {
          return [
            // [truncateDescription(benefit.description), 'None', '0.00'],
            [benefit.description, 'None', '-'],
          ]
        }

        // Create one row per dependent
        const dependentRows = benefit.dependents.map((dep, index) => {
          const mblPlan =
            formatNumberWithCommas(parseInt(dep.mbl_plan)) + ' MBL'
          const flexbenPoints = (
            Number(dep.flexben_points) || 0
          ).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })

          // First row: show benefit description, subsequent rows: blank
          const benefitDescription =
            index === 0
              ? // truncateDescription(benefit.description)
                benefit.description
              : ''

          return [
            benefitDescription,
            // truncateDescription(mblPlan),
            mblPlan,
            flexbenPoints,
          ]
        })

        return dependentRows
      }

      // Regular medical benefit logic (using selectedPoint)
      const selectedPoint = benefit.points.find((p) => p.selected === 1)
      return selectedPoint
        ? [
            [
              // truncateDescription(benefit.description),
              benefit.description,
              // truncateDescription(selectedPoint.description),
              selectedPoint.description,
              selectedPoint.points > 0
                ? (Number(selectedPoint.points) || 0).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : '-',
            ],
          ]
        : [
            [
              // truncateDescription(benefit.description),
              benefit.description,
              'None',
              '-',
            ],
          ]
    }
  )

  const cashAllowancesLines =
    selectedCashAllowances.length + (selectedCashAllowances.length > 0 ? 1 : 0)
  const medicalBenefitsLines =
    selectedMedicalBenefits.length +
    (selectedMedicalBenefits.length > 0 ? 1 : 0)
  const footerLines = 3
  const totalLines = cashAllowancesLines + medicalBenefitsLines + footerLines
  const forceDependentsNewPageThreshold = 17

  const pageHeight = doc.internal.pageSize.getHeight()
  const availableHeightPage1 = pageHeight - headerHeightPage1 - footerHeight
  const availableHeightOtherPages =
    pageHeight - headerHeightOtherPages - footerHeight
  const tableRowHeight = 6
  const maxLinesPerPage = Math.floor(
    Math.min(availableHeightPage1, availableHeightOtherPages) / tableRowHeight
  )
  const needsPageBreak = totalLines >= maxLinesPerPage

  // Calculate dependents and print dependent details
  const primaryDependents = []
  const secondaryDependents = []
  let dependents = []
  if (
    data.coverage_type?.description !== 'Without dependent' &&
    data.benefits_groups &&
    data.benefits_groups.medical_benefits
  ) {
    data.benefits_groups.medical_benefits.forEach((benefit) => {
      if (
        benefit.policy &&
        Array.isArray(benefit.dependents) &&
        benefit.dependents.length > 0
      ) {
        benefit.dependents.forEach((dep) => {
          const row = [
            dep.full_name?.replace(/\t/g, '') || '',
            dep.relationship?.replace(/\t/g, '') || '',
            dep.gender?.replace(/\t/g, '') || '',
            dep.civil_status?.replace(/\t/g, '') || '',
            dep.occupation?.replace(/\t/g, '') || '',
            dep.birthdate?.replace(/\t/g, '') || '',
            calculateAge(dep.birthdate),
            formatNumberWithCommas(parseInt(dep.mbl_plan)) +
              ' MBL\n(' +
              (formatNumber(dep.flexben_points) || 0) +
              ')',
          ]
          if (String(benefit.policy).toUpperCase().includes('PRIMARY')) {
            primaryDependents.push(row)
          } else {
            secondaryDependents.push(row)
          }
        })
      }
    })
  }
  dependents = [...primaryDependents, ...secondaryDependents]

  // Calculate estimated pages needed (for reference only - we'll create pages as needed)
  const benefitsPages = needsPageBreak
    ? Math.ceil(totalLines / maxLinesPerPage)
    : 1
  const hasDependents = dependents.length > 0
  // Dependents need a new page if: benefits table is long OR benefits span multiple pages
  const dependentsNeedsNewPage =
    hasDependents &&
    (totalLines >= forceDependentsNewPageThreshold ||
      totalLines >= maxLinesPerPage ||
      benefitsPages > 1)

  // ============================================
  // PHASE 2: HELPER FUNCTIONS FOR HEADERS & FOOTERS
  // ============================================

  // Helper function to add header and logo
  const addHeaderAndLogo = (
    doc,
    pageNumber,
    logoBase64,
    imgWidth,
    imgHeight
  ) => {
    const maxLogoHeight = 20
    const aspectRatio = imgWidth / imgHeight
    const logoWidth = maxLogoHeight * aspectRatio
    const logoHeight = maxLogoHeight

    // Add logo
    doc.addImage(logoBase64, 'PNG', 15, 15, logoWidth, logoHeight)

    // Header
    doc.setFontSize(12)
    // Ensure clientName is a valid string and sanitize it
    const sanitizedClientName = String(clientName || 'Company Name')
      .replace(/\t/g, '')
      .trim()
    doc.text(sanitizedClientName, 107, 25, { align: 'center' })

    // Section Separator (only on page 1)
    if (pageNumber === 1) {
      const separatorY = 38
      const separatorText = ' DETAILS '
      doc.setFontSize(10)
      const textWidth = doc.getTextWidth(separatorText)
      const pageWidth = doc.internal.pageSize.getWidth()
      const textX = (pageWidth - textWidth) / 2
      doc.setLineWidth(0.1)
      doc.line(15, separatorY, textX - 2, separatorY)
      doc.text(separatorText, textX, separatorY, { baseline: 'middle' })
      doc.line(textX + textWidth + 2, separatorY, pageWidth - 15, separatorY)
    }
  }

  // Helper function to add footer
  const addFooter = (doc, currentPage, totalPages) => {
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const footerLineY = pageHeight - 15

    doc.setLineWidth(0.1)
    doc.line(15, footerLineY, pageWidth - 15, footerLineY)

    const pageNumText = `Page: ${currentPage}/${totalPages}`
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)
    doc.text(pageNumText, pageWidth - 15, footerLineY + 5, { align: 'right' })
  }

  // Helper function to ensure page exists and has header/footer
  const ensurePage = (
    doc,
    pageNumber,
    logoBase64,
    imgWidth,
    imgHeight,
    pageLayouts
  ) => {
    // If page doesn't exist, create it
    while (doc.internal.getNumberOfPages() < pageNumber) {
      doc.addPage()
      const newPageNum = doc.internal.getNumberOfPages()
      doc.setPage(newPageNum)
      addHeaderAndLogo(doc, newPageNum, logoBase64, imgWidth, imgHeight)
      // Footer will be updated at the end with correct total page count
      pageLayouts.push({
        pageNumber: newPageNum,
        startY: headerHeightOtherPages,
        currentY: headerHeightOtherPages,
      })
    }

    // Ensure we're on the correct page
    doc.setPage(pageNumber)

    // Ensure header and logo are on this page
    addHeaderAndLogo(doc, pageNumber, logoBase64, imgWidth, imgHeight)

    // Return or create pageLayout entry if it doesn't exist
    let layout = pageLayouts.find((p) => p.pageNumber === pageNumber)
    if (!layout) {
      layout = {
        pageNumber: pageNumber,
        startY: pageNumber === 1 ? headerHeightPage1 : headerHeightOtherPages,
        currentY: pageNumber === 1 ? headerHeightPage1 : headerHeightOtherPages,
      }
      pageLayouts.push(layout)
    }

    return layout
  }

  // Initialize page layouts array (we'll create pages as needed)
  const pageLayouts = []

  // Create first page with header and footer
  doc.setPage(1)
  addHeaderAndLogo(doc, 1, logoBase64, imgWidth, imgHeight)
  pageLayouts.push({
    pageNumber: 1,
    startY: headerHeightPage1,
    currentY: headerHeightPage1,
  })

  // ============================================
  // PHASE 3: ADD CONTENT TO EACH PAGE
  // ============================================

  // Helper function to format date
  // const formatDate = (dateString) => {
  //   if (!dateString) return 'N/A'
  //   try {
  //     const date = new Date(dateString)
  //     if (isNaN(date.getTime())) return 'N/A'

  //     const year = date.getFullYear()
  //     const month = date.toLocaleDateString('en-US', { month: 'long' })
  //     const day = date.getDate().toString().padStart(2, '0')
  //     // const time = date.toLocaleTimeString('en-US', {
  //     //   hour: '2-digit',
  //     //   minute: '2-digit',
  //     //   hour12: true,
  //     // })

  //     return `${month} ${day}, ${year}`
  //   } catch (error) {
  //     return 'N/A'
  //   }
  // }

  // Start with page 1 for personnel information
  let currentPageIndex = 1 // Use page number, not array index
  doc.setPage(1)
  const page1Layout =
    pageLayouts.find((p) => p.pageNumber === 1) || pageLayouts[0]
  let currentY = page1Layout ? page1Layout.currentY : headerHeightPage1

  // --- Personnel Information (4-column layout) ---
  doc.setFontSize(10)
  const col1Label = 15
  const col2Value = 50
  const col3Label = 115
  const col4Value = 155
  const lineHeight = 6

  // Row 1
  doc.text('Name:', col1Label, currentY)
  doc.text(data.full_name.replace(/\t/g, '').trim(), col2Value, currentY)
  doc.text('Date Enrolled:', col3Label, currentY)

  const enrolledDate = employeeFlexbenForms?.value?.data.enrolled_date
    ? employeeFlexbenForms.value.data.enrolled_date.replace(/\t/g, '').trim()
    : new Date()
  doc.text(formatDate(enrolledDate), col4Value, currentY)
  currentY += lineHeight

  // Row 2
  // doc.text('Employee Number:', col1Label, currentY)
  // doc.text(data.employee_num.replace(/\t/g, '').trim(), col2Value, currentY)
  doc.text('IPIN:', col1Label, currentY)
  doc.text(data.ipin.replace(/\t/g, '').trim(), col2Value, currentY)
  doc.text('Occupation:', col3Label, currentY)
  let occupationText = data.occupation?.replace(/\t/g, '').trim() ?? 'Not set'
  if (occupationText.length >= 22) {
    occupationText = occupationText.substring(0, 19) + '...'
  }
  doc.text(occupationText, col4Value, currentY)
  currentY += lineHeight

  // Row 3
  doc.text('Gender:', col1Label, currentY)
  doc.text(data.gender.replace(/\t/g, '').trim(), col2Value, currentY)
  doc.text('Civil Status:', col3Label, currentY, { maxWidth: 0 })
  doc.text(
    data.civil_status.description.replace(/\t/g, '').trim(),
    col4Value,
    currentY
  )
  currentY += lineHeight

  // Row 4
  doc.text('FlexBen Year:', col1Label, currentY)
  doc.text(
    String(data.flexben_year).replace(/\t/g, '').trim(),
    col2Value,
    currentY
  )
  doc.text('Available Points:', col3Label, currentY)
  doc.text(
    Number(data.total_available_flexben_points).toLocaleString(),
    col4Value,
    currentY
  )
  currentY += 15 // Add extra space before the table

  const currentFont = doc.getFont()
  doc.setFont(currentFont.fontName, 'italic')
  doc.text(
    'Note: This would serve as your confirmation of your flexible benefit enrollment.'.replace(
      /\t/g,
      ''
    ),
    15,
    currentY
  )
  doc.setFont(currentFont.fontName, 'normal')

  // Calculate reminder text height (accounting for text wrapping)
  let reminderTextHeight = 0
  if (globalSysSettings.value.is_reminder_pdf_view == '1') {
    const reminderText = globalSysSettings.value.reminder_details || ''
    const maxWidth = doc.internal.pageSize.getWidth() - 30 // 15px margin on each side
    doc.setFontSize(10)
    const lines = doc.splitTextToSize(reminderText, maxWidth)
    reminderTextHeight = lines.length * 6 // Approximate line height
    doc.text(reminderText, 15, currentY + 5, { maxWidth })
  }

  currentY += 15 + reminderTextHeight

  // Update pageLayout for page 1
  const page1LayoutUpdate =
    pageLayouts.find((p) => p.pageNumber === currentPageIndex) || pageLayouts[0]
  if (page1LayoutUpdate) {
    page1LayoutUpdate.currentY = currentY
  }

  // Check if benefits table needs a new page
  // Only move to page 2 if there's very little space left (less than 3-4 lines)
  // This ensures we always try to start the table on page 1 and let internal pagination handle overflow
  const page1StartY =
    pageLayouts.find((p) => p.pageNumber === 1)?.startY ||
    pageLayouts[0]?.startY ||
    headerHeightPage1
  const personnelInfoHeight = currentY - page1StartY
  const minSpaceNeeded = 4 * tableRowHeight // Minimum space needed for at least a few lines
  const availableSpaceOnPage1 = pageHeight - currentY - footerHeight

  // Only move to page 2 if there's less than minimum space needed
  if (availableSpaceOnPage1 < minSpaceNeeded && totalLines > 0) {
    currentPageIndex++
    ensurePage(
      doc,
      currentPageIndex,
      logoBase64,
      imgWidth,
      imgHeight,
      pageLayouts
    )
    const nextPageLayout = pageLayouts.find(
      (p) => p.pageNumber === currentPageIndex
    )
    if (nextPageLayout) {
      doc.setPage(currentPageIndex)
      currentY = nextPageLayout.currentY
    }
  }

  // Prepare data for pagination
  const allBenefitsData = []

  if (selectedCashAllowances.length > 0) {
    // Add a subheading row for Cash Allowances
    allBenefitsData.push({
      type: 'subheading',
      content: 'Cash Allowances',
      data: selectedCashAllowances,
    })
  }

  if (selectedMedicalBenefits.length > 0) {
    // Add a subheading row for Medical Benefits
    allBenefitsData.push({
      type: 'subheading',
      content: 'Medical Benefits',
      data: selectedMedicalBenefits,
    })
  }

  let normalFooterDataArray = [
    [
      {
        content: 'Available FlexBen Points:',
        styles: { halign: 'right', fontStyle: 'bold' },
      },
      {
        content: (
          Number(data.total_available_flexben_points) || 0
        ).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        styles: { halign: 'right', fontStyle: 'bold' },
      },
    ],
    [
      {
        content: 'Total Used Flex Points:',
        styles: { halign: 'right', fontStyle: 'bold' },
      },
      {
        content: (Number(data.preview_used_flex_points) || 0).toLocaleString(
          'en-US',
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }
        ),
        styles: { halign: 'right', fontStyle: 'bold' },
      },
    ],
    [
      {
        content: 'Unused Flex Points:',
        styles: { halign: 'right', fontStyle: 'bold' },
      },
      {
        content: (Number(data.unused_flex_points) || 0).toLocaleString(
          'en-US',
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        ),
        styles: { halign: 'right', fontStyle: 'bold' },
      },
    ],
    [
      {
        content: 'Excess Flex Points:',
        styles: { halign: 'right', fontStyle: 'bold' },
      },
      {
        content:
          '(' +
          (Number(data.excess_flex_points) || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }) +
          ')',
        styles: { halign: 'right', fontStyle: 'bold' },
      },
    ],
    [
      {
        content: `Important Note: ${enrollmentFormImportantNote}`,
        colSpan: 2,
        styles: {
          halign: 'right',
          fontStyle: 'italic',
          fontSize: 8,
          fillColor: false,
        },
      },
    ],
  ]

  // Combine Excess Flex Points and Total Medical Premium into one row if needed

  let totalMedicalContent
  let totalMedicalLabel

  if (data.useUnusedFlexPointsForMedicalBenefits) {
    // When using unused flex points for medical benefits, show only excess flex points
    totalMedicalLabel = 'Excess Flex Points:'
    totalMedicalContent = `(${formatNumber(data.excess_flex_points || 0)})`
  } else {
    // When NOT using unused flex points, show both total medical premium and excess flex points
    totalMedicalLabel = 'Total Medical Premium:\n\nExcess Flex Points:' // Added extra newline for spacing
    totalMedicalContent = `(${formatNumber(data.total_medical_premium || 0)})\n\n(${formatNumber(data.excess_flex_points || 0)})` // Added extra newline for spacing
  }

  const excessFlexPointsRow = [
    {
      content: totalMedicalLabel,
      styles: { halign: 'right', fontStyle: 'bold' },
    },
    {
      content: totalMedicalContent,
      styles: { halign: 'right', fontStyle: 'bold' },
    },
  ]

  // Insert the combined row before the "Important Note"
  normalFooterDataArray.splice(3, 1, excessFlexPointsRow)

  const footerArrayData = normalFooterDataArray

  // Helper function to get footer data for 2-column table
  // Label in first column (right-aligned), value in second column (right-aligned)
  const getFooterData = () => {
    return footerArrayData
  }

  // Count actual footer lines from getFooterData
  const actualFooterLines = getFooterData().length
  const totalLinesWithActualFooter =
    cashAllowancesLines + medicalBenefitsLines + actualFooterLines

  // Console log to count benefits lines including footer
  // console.log('Benefits Lines Count:', {
  //   cashAllowancesLines,
  //   medicalBenefitsLines,
  //   footerLines,
  //   actualFooterLines,
  //   totalLines,
  //   totalLinesWithActualFooter,
  // })

  // Helper function to render footer as a separate 2-column table
  const renderFooterTable = (startY, pageNumber) => {
    const footerData = getFooterData()

    autoTable(doc, {
      startY: startY,
      margin: { top: 0 },
      head: [],
      body: footerData,
      theme: 'grid',
      styles: {
        cellPadding: { top: 2, right: 0.5, bottom: 2, left: 1 },
        lineWidth: {
          right: 0,
          left: 0,
        },
      },
      columnStyles: {
        0: {
          cellWidth: '32%',
          halign: 'right',
          cellPadding: { top: 2, right: 2, bottom: 2, left: 1 }, // Reduced right padding to bring closer
        }, // Label column - narrower, right-aligned
        1: {
          cellWidth: '68%',
          halign: 'right',
          cellPadding: { top: 2, right: 1, bottom: 2, left: 0.5 }, // Reduced left padding to bring closer
        }, // Value column - wider, right-aligned
      },
      alternateRowStyles: { fillColor: [243, 244, 246] },
      headStyles: {
        fillColor: false,
        textColor: [0, 0, 0],
      },
      didParsePage: function (data) {
        data.settings.startY = startY
        data.settings.margin.top = 0
      },
      didParseCell: (data) => {
        // Ensure both columns are right-aligned
        if (data.section === 'body') {
          if (data.column.index === 0 || data.column.index === 1) {
            data.cell.styles.halign = 'right'
          }
          // Handle important note row that spans 2 columns
          if (
            data.cell?.raw &&
            typeof data.cell.raw === 'object' &&
            data.cell.raw.colSpan === 2
          ) {
            data.cell.styles.halign = 'right'
            data.cell.styles.fillColor = false // Ensure white background
          }
        }
      },
    })

    return doc.lastAutoTable.finalY
  }

  // Function to create table body with pagination
  const createTableBody = (startIndex = 0, endIndex = null) => {
    const body = []
    let currentLineCount = 0
    let dataIndex = 0
    let hasDataForThisPage = false

    for (const benefitGroup of allBenefitsData) {
      const benefitData = benefitGroup.data
      const startIdx = Math.max(0, startIndex - dataIndex)
      const endIdx = endIndex
        ? Math.min(benefitData.length, endIndex - dataIndex)
        : benefitData.length

      // Check if there's any data for this benefit group on this page
      const hasDataOnThisPage =
        endIdx > startIdx && benefitData.slice(startIdx, endIdx).length > 0

      if (hasDataOnThisPage) {
        // Only add subheading if there's actual data for this group on this page
        body.push([
          {
            content: benefitGroup.content,
            colSpan: 3,
            styles: { fontStyle: 'bold', fillColor: [243, 244, 246] },
          },
        ])
        currentLineCount++
        hasDataForThisPage = true

        // Add benefit data
        for (let i = startIdx; i < endIdx; i++) {
          if (benefitData[i]) {
            body.push(benefitData[i])
            currentLineCount++
          }
        }
      }

      dataIndex += benefitData.length

      // Check if we've reached the limit for this page
      if (endIndex && currentLineCount >= endIndex - startIndex) {
        break
      }
    }

    return body
  }

  // Calculate how many lines fit on page 1 (up to 19 lines)
  // The 18th line will show "continued on next page" when content continues
  const allowedLinesPage1 = 18
  const maxLinesPage1 = Math.min(allowedLinesPage1, maxLinesPerPage)
  // For pages 2+, 29 lines can fit, with the 30th being "continued on next page"
  const maxLinesPage2Plus = 29
  const linesForPage1 = Math.min(maxLinesPage1, totalLines)
  const excessLinesForPage2 = Math.max(0, totalLines - linesForPage1)

  // Variable to store position below excess flex points (for LIST OF DEPENDENTS positioning)
  let positionBelowExcessFlexPoints = null

  // Function to render table with pagination using pageLayouts
  // Returns: { lastPageIndex, footerNeedsNewPage, footerStartY }
  const renderTableWithPagination = (startY, pageIndex) => {
    let footerNeedsNewPage = false
    let footerStartY = null
    let lastPageIndex = pageIndex

    // Check if there will be succeeding pages based on actual footer lines
    // If totalLinesWithActualFooter > allowedLinesPage1 - 1 (17), there will be succeeding pages
    const willHaveSucceedingPages =
      totalLinesWithActualFooter > allowedLinesPage1 - 1

    // If we have excess lines or will have succeeding pages, we need special handling
    if (excessLinesForPage2 > 0 || willHaveSucceedingPages) {
      // Render page 1 with only the lines that fit (without footer - footer always goes to page 2)
      // Show 17 lines of data, then "continued on next page" as the 18th line
      const dataLinesForPage1 = Math.min(17, linesForPage1) // Show 17 data lines
      const page1Body = createTableBody(0, dataLinesForPage1)

      // Add "continued on next page" as the 18th line in italics
      // This should always show when there are succeeding pages
      page1Body.push([
        {
          content: 'continued on next page',
          colSpan: 3,
          styles: {
            fontSize: 9,
            fontStyle: 'italic',
            halign: 'right',
            fillColor: false,
          },
        },
      ])

      // Footer should always follow the benefits, so when we have excess or succeeding pages, footer goes to page 2
      footerNeedsNewPage = true

      // Check if page1Body has any actual benefit rows (not just subheadings or continuation text)
      const hasBenefitsOnPage1 = page1Body.some(
        (row) =>
          Array.isArray(row) &&
          row.length > 0 &&
          !(row[0] && typeof row[0] === 'object' && row[0].colSpan === 3)
      )

      // Render page 1
      autoTable(doc, {
        startY: startY,
        // Don't show headers if there are no benefits on this page
        head: hasBenefitsOnPage1 ? [['Benefits', 'Value', 'Points']] : [],
        body: page1Body,
        theme: 'grid',
        styles: {
          cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
          lineWidth: {
            right: 0,
            left: 0,
          },
        },
        columnStyles: {
          0: { cellWidth: '42%' },
          1: { cellWidth: '33%' },
          2: { cellWidth: '25%', halign: 'right' },
        },
        alternateRowStyles: { fillColor: [243, 244, 246] },
        headStyles: {
          fillColor: false,
          textColor: [0, 0, 0],
        },
        didParseCell: (data) => {
          if (data.section === 'head' && data.column.index === 2) {
            data.cell.styles.halign = 'right'
          }
          if (
            data.section === 'body' &&
            data.cell?.raw &&
            data.cell.raw.colSpan === 3
          ) {
            const cellText = String(data.cell.raw.content || data.cell.raw)
            // if (cellText.length > 66) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
          // Set font size to 8pt for benefit descriptions longer than stringLengthLimit characters
          if (
            data.section === 'body' &&
            data.column.index === 0 &&
            data.cell?.raw &&
            !data.cell.raw.colSpan
          ) {
            const cellText = String(data.cell.raw)
            // if (
            //   cellText.endsWith('...') ||
            //   cellText.length > stringLengthLimit
            // ) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
          // Set font size to 8pt for value column longer than stringLengthLimit characters
          if (
            data.section === 'body' &&
            data.column.index === 1 &&
            data.cell?.raw &&
            !data.cell.raw.colSpan
          ) {
            const cellText = String(data.cell.raw)
            // if (
            //   cellText.endsWith('...') ||
            //   cellText.length > stringLengthLimit
            // ) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
        },
      })

      // Update pageLayout for page 1
      const page1LayoutUpdate2 = pageLayouts.find(
        (p) => p.pageNumber === pageIndex
      )
      if (page1LayoutUpdate2) {
        page1LayoutUpdate2.currentY = doc.lastAutoTable.finalY
      }

      // Prepare page 2 for excess content
      lastPageIndex = pageIndex + 1
      ensurePage(
        doc,
        lastPageIndex,
        logoBase64,
        imgWidth,
        imgHeight,
        pageLayouts
      )
      const page2Layout = pageLayouts.find(
        (p) => p.pageNumber === lastPageIndex
      )
      if (page2Layout) {
        page2Layout.startY = 35
        page2Layout.currentY = 35
      }

      // Render excess content on page 2 starting at Y=35
      doc.setPage(lastPageIndex)
      addHeaderAndLogo(doc, lastPageIndex, logoBase64, imgWidth, imgHeight)

      // Calculate remaining lines after page 1
      const remainingLinesAfterPage1 = totalLines - dataLinesForPage1

      // Check if page 2 needs continuation (if more than 28 lines remain)
      // Show 28 data lines, continuation will be positioned above footer
      const hasMoreContentAfterPage2 = remainingLinesAfterPage1 > 28
      const dataLinesForPage2 = hasMoreContentAfterPage2
        ? 28 // Show 28 data lines
        : remainingLinesAfterPage1

      // Create page 2 body with excess benefits
      const page2EndIndex = dataLinesForPage1 + dataLinesForPage2
      const page2Body = createTableBody(dataLinesForPage1, page2EndIndex)

      // Check if page2Body has any actual benefit rows (not just subheadings)
      const hasBenefitsOnPage2 = page2Body.some(
        (row) =>
          Array.isArray(row) &&
          row.length > 0 &&
          !(row[0] && typeof row[0] === 'object' && row[0].colSpan === 3)
      )

      // Footer will be rendered separately after benefits table
      if (hasMoreContentAfterPage2) {
        footerNeedsNewPage = true
      }

      autoTable(doc, {
        startY: 35, // Start at Y=35 (below logo and company name)
        margin: { top: 0 },
        // Don't show headers if there are no benefits on this page
        head: hasBenefitsOnPage2 ? [['Benefits', 'Value', 'Points']] : [],
        body: page2Body,
        theme: 'grid',
        styles: {
          cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
          lineWidth: {
            right: 0,
            left: 0,
          },
        },
        columnStyles: {
          0: { cellWidth: '42%' },
          1: { cellWidth: '33%' },
          2: { cellWidth: '25%', halign: 'right' },
        },
        alternateRowStyles: { fillColor: [243, 244, 246] },
        headStyles: {
          fillColor: false,
          textColor: [0, 0, 0],
        },
        didParsePage: function (data) {
          // Force startY to be 35 on page 2
          if (data.pageNumber === lastPageIndex) {
            data.settings.startY = 35
            data.settings.margin.top = 0
          }
        },
        didParseCell: (data) => {
          if (data.section === 'head' && data.column.index === 2) {
            data.cell.styles.halign = 'right'
          }
          if (
            data.section === 'body' &&
            data.cell?.raw &&
            data.cell.raw.colSpan === 3
          ) {
            const cellText = String(data.cell.raw.content || data.cell.raw)
            // if (cellText.length > 66) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
          // Set font size to 8pt for benefit descriptions longer than 60 characters
          if (
            data.section === 'body' &&
            data.column.index === 0 &&
            data.cell?.raw &&
            !data.cell.raw.colSpan
          ) {
            const cellText = String(data.cell.raw)
            // if (cellText.endsWith('...') || cellText.length > 60) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
          // Set font size to 8pt for value column longer than 60 characters
          if (
            data.section === 'body' &&
            data.column.index === 1 &&
            data.cell?.raw &&
            !data.cell.raw.colSpan
          ) {
            const cellText = String(data.cell.raw)
            // if (cellText.endsWith('...') || cellText.length > 60) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
        },
      })

      // Add "continued on next page" manually above the footer line if there's more content
      // Position it with slight push downward (more spacing) to match page 1 design
      if (hasMoreContentAfterPage2) {
        const pageHeight = doc.internal.pageSize.getHeight()
        const footerLineY = pageHeight - 15 // Footer line position
        const continuationY = footerLineY - 2 // Position with slight push downward (10px above footer line)
        const currentFont = doc.getFont()
        doc.setFont(currentFont.fontName, 'italic')
        doc.setFontSize(9) // Match page 1 table row font size
        doc.setTextColor(100, 100, 100) // Grayish color to match page 1 styling
        doc.text(
          'continued on next page',
          doc.internal.pageSize.getWidth() - 15,
          continuationY,
          { align: 'right' }
        )
        doc.setFont(currentFont.fontName, 'normal')
      }

      // Update pageLayout for page 2
      const page2LayoutUpdate = pageLayouts.find(
        (p) => p.pageNumber === lastPageIndex
      )
      if (page2LayoutUpdate) {
        page2LayoutUpdate.currentY = doc.lastAutoTable.finalY
      }

      // Render footer table if page 2 is the last page
      if (!hasMoreContentAfterPage2) {
        const footerStartY = doc.lastAutoTable.finalY + 5
        const footerEndY = renderFooterTable(footerStartY, lastPageIndex)
        if (page2LayoutUpdate) {
          page2LayoutUpdate.currentY = footerEndY
          positionBelowExcessFlexPoints = footerEndY + 5
        }
      }

      // If page 2 has continuation, we need to continue rendering page 3+
      if (hasMoreContentAfterPage2) {
        // Update lastPageIndex for page 3
        lastPageIndex = lastPageIndex + 1

        // Continue rendering remaining content starting from page 3
        let remainingLines = totalLines - dataLinesForPage1 - dataLinesForPage2
        let currentStartIndex = page2EndIndex
        let currentBenefitsPageIndex = lastPageIndex

        while (remainingLines > 0) {
          // Show 28 data lines, continuation will be positioned above footer
          const hasMoreContent = remainingLines > 28
          const dataLinesForThisPage = hasMoreContent
            ? 28 // Show 28 data lines
            : remainingLines

          const currentEndIndex = currentStartIndex + dataLinesForThisPage

          // Ensure the page exists
          ensurePage(
            doc,
            currentBenefitsPageIndex,
            logoBase64,
            imgWidth,
            imgHeight,
            pageLayouts
          )
          const currentPageLayout = pageLayouts.find(
            (p) => p.pageNumber === currentBenefitsPageIndex
          )
          if (!currentPageLayout) break

          // Update startY for pages 3+ to 35 (below logo) to match page 2 behavior
          if (currentBenefitsPageIndex > 1) {
            currentPageLayout.startY = 35
            currentPageLayout.currentY = 35
          }

          // Switch to the appropriate page
          doc.setPage(currentBenefitsPageIndex)

          // Create table body for this page
          const pageBody = createTableBody(currentStartIndex, currentEndIndex)

          // Check if pageBody has any actual benefit rows (not just subheadings)
          const hasBenefitsOnCurrentPage = pageBody.some(
            (row) =>
              Array.isArray(row) &&
              row.length > 0 &&
              !(row[0] && typeof row[0] === 'object' && row[0].colSpan === 3)
          )

          // Check if this is the last page
          const isLastPage = !hasMoreContent
          // Footer will be rendered separately after benefits table

          // Ensure header is rendered on continuation pages before the table
          addHeaderAndLogo(
            doc,
            currentBenefitsPageIndex,
            logoBase64,
            imgWidth,
            imgHeight
          )

          autoTable(doc, {
            startY: 35, // Explicitly use 35 for pages 3+ to avoid logo overlap
            margin: { top: 0 },
            // Don't show headers if there are no benefits on this page
            head: hasBenefitsOnCurrentPage
              ? [['Benefits', 'Value', 'Points']]
              : [],
            body: pageBody,
            theme: 'grid',
            styles: {
              cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
              lineWidth: {
                right: 0,
                left: 0,
              },
            },
            columnStyles: {
              0: { cellWidth: '42%' },
              1: { cellWidth: '33%' },
              2: { cellWidth: '25%', halign: 'right' },
            },
            alternateRowStyles: { fillColor: [243, 244, 246] },
            headStyles: {
              fillColor: false,
              textColor: [0, 0, 0],
            },
            // Add header if autoTable creates a new page
            didAddPage: function (data) {
              const pageNum = data.pageNumber
              const totalPages = doc.internal.getNumberOfPages()
              addHeaderAndLogo(doc, pageNum, logoBase64, imgWidth, imgHeight)
              addFooter(doc, pageNum, totalPages)
            },
            // Force startY on continuation pages to avoid header overlap
            didParsePage: function (data) {
              if (data.pageNumber > 1) {
                // On page 2+, ensure we start below the logo (Y=35)
                data.settings.startY = 35
                data.settings.margin.top = 0
              }
            },
            didParseCell: (data) => {
              if (data.section === 'head' && data.column.index === 2) {
                data.cell.styles.halign = 'right'
              }
              if (data.section === 'body' && data.cell.raw.colSpan === 3) {
                const cellText = String(data.cell.raw)
                // if (cellText.length > 66) {
                //   data.cell.styles.fontSize = fontSize
                // }
                data.cell.styles.fontSize = fontSize
              }
              // Set font size to 8pt for benefit descriptions longer than 60 characters
              if (
                data.section === 'body' &&
                data.column.index === 0 &&
                !data.cell.raw.colSpan
              ) {
                const cellText = String(data.cell.raw)
                // if (cellText.endsWith('...') || cellText.length > 60) {
                //   data.cell.styles.fontSize = fontSize
                // }
                data.cell.styles.fontSize = fontSize
              }
              // Set font size to 8pt for value column longer than 60 characters
              if (
                data.section === 'body' &&
                data.column.index === 1 &&
                !data.cell.raw.colSpan
              ) {
                const cellText = String(data.cell.raw)
                // if (cellText.endsWith('...') || cellText.length > 60) {
                //   data.cell.styles.fontSize = fontSize
                // }
                data.cell.styles.fontSize = fontSize
              }
            },
          })

          // Add "continued on next page" manually above the footer line if there's more content
          // Position it with slight push downward (more spacing) to match page 1 design
          if (hasMoreContent) {
            const pageHeight = doc.internal.pageSize.getHeight()
            const footerLineY = pageHeight - 15 // Footer line position
            const continuationY = footerLineY - 2 // Position with slight push downward (10px above footer line)
            const currentFont = doc.getFont()
            doc.setFont(currentFont.fontName, 'italic')
            doc.setFontSize(9) // Match page 1 table row font size
            doc.setTextColor(100, 100, 100) // Grayish color to match page 1 styling
            doc.text(
              'continued on next page',
              doc.internal.pageSize.getWidth() - 15,
              continuationY,
              { align: 'right' }
            )
            doc.setFont(currentFont.fontName, 'normal')
          }

          // Update pageLayout
          if (currentPageLayout) {
            currentPageLayout.currentY = doc.lastAutoTable.finalY
          }

          // Render footer table if this is the last page
          if (isLastPage) {
            const footerStartY = doc.lastAutoTable.finalY + 5
            const footerEndY = renderFooterTable(
              footerStartY,
              currentBenefitsPageIndex
            )
            if (currentPageLayout) {
              currentPageLayout.currentY = footerEndY
              positionBelowExcessFlexPoints = footerEndY + 5
            }
          }

          currentStartIndex = currentEndIndex
          remainingLines -= dataLinesForThisPage
          currentBenefitsPageIndex++
        }

        // Update lastPageIndex
        lastPageIndex = currentBenefitsPageIndex - 1
      } else {
        // Add text below excess flex points and store the position (only if page 2 is last)
        const footerTableEndY = doc.lastAutoTable.finalY
        const textBelowFooterY = footerTableEndY + 5
        doc.setFontSize(10)
        positionBelowExcessFlexPoints = textBelowFooterY
      }

      return { lastPageIndex, footerNeedsNewPage, footerStartY: null }
    }

    if (!needsPageBreak) {
      // Single page - check if footer fits
      // But if totalLinesWithActualFooter > allowedLinesPage1 - 1, we need to show "continued on next page"
      let summaryBody = createTableBody()

      // Check if we need to show "continued on next page" due to actual footer lines
      if (willHaveSucceedingPages) {
        // Limit to 17 data lines and add "continued on next page" as 18th line
        const dataLinesForPage1 = Math.min(17, summaryBody.length)
        summaryBody = createTableBody(0, dataLinesForPage1)
        summaryBody.push([
          {
            content: 'continued on next page',
            colSpan: 3,
            styles: {
              fontSize: 9,
              fontStyle: 'italic',
              halign: 'right',
              fillColor: false,
            },
          },
        ])
        footerNeedsNewPage = true
      }

      // Check if summaryBody has any actual benefit rows (not just subheadings)
      const hasBenefitsOnSinglePage = summaryBody.some(
        (row) =>
          Array.isArray(row) &&
          row.length > 0 &&
          !(row[0] && typeof row[0] === 'object' && row[0].colSpan === 3)
      )

      // Footer will be rendered separately after benefits table
      autoTable(doc, {
        startY: startY,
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
          0: { cellWidth: '42%' },
          1: { cellWidth: '33%' },
          2: { cellWidth: '25%', halign: 'right' },
        },
        alternateRowStyles: { fillColor: [243, 244, 246] },
        headStyles: {
          fillColor: false,
          textColor: [0, 0, 0],
        },
        didParseCell: (data) => {
          if (data.section === 'head' && data.column.index === 2) {
            data.cell.styles.halign = 'right'
          }
          if (
            data.section === 'body' &&
            data.cell?.raw &&
            data.cell.raw.colSpan === 3
          ) {
            const cellText = String(data.cell.raw.content || data.cell.raw)
            // if (cellText.length > 66) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
          // Set font size to 8pt for benefit descriptions longer than 60 characters
          if (
            data.section === 'body' &&
            data.column.index === 0 &&
            data.cell?.raw &&
            !data.cell.raw.colSpan
          ) {
            const cellText = String(data.cell.raw)
            // if (cellText.endsWith('...') || cellText.length > 60) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
          // Set font size to 8pt for value column longer than 60 characters
          if (
            data.section === 'body' &&
            data.column.index === 1 &&
            data.cell?.raw &&
            !data.cell.raw.colSpan
          ) {
            const cellText = String(data.cell.raw)
            // if (cellText.endsWith('...') || cellText.length > 60) {
            //   data.cell.styles.fontSize = fontSize
            // }
            data.cell.styles.fontSize = fontSize
          }
        },
      })

      // Update pageLayout and render footer table
      const singlePageLayout = pageLayouts.find(
        (p) => p.pageNumber === pageIndex
      )
      if (singlePageLayout) {
        // Render footer table after benefits table (only if footer doesn't need a new page)
        if (!footerNeedsNewPage) {
          const footerStartY = doc.lastAutoTable.finalY + 5
          const footerEndY = renderFooterTable(footerStartY, pageIndex)
          singlePageLayout.currentY = footerEndY
          positionBelowExcessFlexPoints = footerEndY + 5
        } else {
          // Footer will be rendered on next page
          singlePageLayout.currentY = doc.lastAutoTable.finalY
        }
      }
    } else {
      // Multiple pages needed - render across multiple pages from pageLayouts
      let remainingLines = totalLines
      let currentStartIndex = 0
      let currentBenefitsPageIndex = pageIndex

      while (remainingLines > 0) {
        // For page 1: 19 data lines + 1 continuation = 20 total
        // For pages 2+: 28 data lines, continuation positioned above footer
        const maxDataLinesForPage =
          currentBenefitsPageIndex === 1
            ? 19 // Page 1: 19 data lines
            : 28 // Pages 2+: 28 data lines

        // Check if there's more content after this page
        const hasMoreContent = remainingLines > maxDataLinesForPage
        const dataLinesForThisPage = hasMoreContent
          ? maxDataLinesForPage // Show max data lines, continuation will be added
          : remainingLines

        const currentEndIndex = currentStartIndex + dataLinesForThisPage

        // Ensure the page exists
        ensurePage(
          doc,
          currentBenefitsPageIndex,
          logoBase64,
          imgWidth,
          imgHeight,
          pageLayouts
        )
        const currentPageLayout = pageLayouts.find(
          (p) => p.pageNumber === currentBenefitsPageIndex
        )
        if (!currentPageLayout) break

        // Update startY for pages 2+ to 35 (below logo) to match page 2 behavior
        if (currentBenefitsPageIndex > 1) {
          currentPageLayout.startY = 35
          currentPageLayout.currentY = 35
        }

        // Switch to the appropriate page
        doc.setPage(currentBenefitsPageIndex)

        // Create table body for this page
        const pageBody = createTableBody(currentStartIndex, currentEndIndex)

        // Check if pageBody has any actual benefit rows (not just subheadings)
        const hasBenefitsOnCurrentPage = pageBody.some(
          (row) =>
            Array.isArray(row) &&
            row.length > 0 &&
            !(row[0] && typeof row[0] === 'object' && row[0].colSpan === 3)
        )

        // Check if this is the last page
        const isLastPage = !hasMoreContent
        // Footer will be rendered separately after benefits table

        // Ensure header is rendered on continuation pages before the table
        if (currentBenefitsPageIndex > 1) {
          addHeaderAndLogo(
            doc,
            currentBenefitsPageIndex,
            logoBase64,
            imgWidth,
            imgHeight
          )
        }

        // For page 1, use currentY position. For pages 2+, use 35 (below logo which ends at Y=35)
        // Logo: Y=15, height=20, ends at Y=35. Company name: Y=25
        const pageStartY =
          currentBenefitsPageIndex === 1 ? currentPageLayout.currentY : 35 // Explicitly use 35 for pages 2+ to avoid logo overlap (same as page 2)

        autoTable(doc, {
          startY: pageStartY,
          margin: { top: 0 }, // Let startY handle positioning
          // Don't show headers if there are no benefits on this page
          head: hasBenefitsOnCurrentPage
            ? [['Benefits', 'Value', 'Points']]
            : [],
          body: pageBody,
          theme: 'grid',
          styles: {
            cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
            lineWidth: {
              right: 0,
              left: 0,
            },
          },
          columnStyles: {
            0: { cellWidth: '42%' },
            1: { cellWidth: '33%' },
            2: { cellWidth: '25%', halign: 'right' },
          },
          alternateRowStyles: { fillColor: [243, 244, 246] },
          headStyles: {
            fillColor: false,
            textColor: [0, 0, 0],
          },
          // Add header if autoTable creates a new page
          didAddPage: function (data) {
            const pageNum = data.pageNumber
            const totalPages = doc.internal.getNumberOfPages()
            // Add header and logo to the new page
            addHeaderAndLogo(doc, pageNum, logoBase64, imgWidth, imgHeight)
            // Add footer to the new page
            addFooter(doc, pageNum, totalPages)
          },
          // Force startY on continuation pages to avoid header overlap
          // Logo ends at Y=35, so use 35 for all pages 2+ (same as page 2)
          didParsePage: function (data) {
            if (currentBenefitsPageIndex > 1 || data.pageNumber > 1) {
              // On page 2+, ensure we start below the logo (Y=35)
              data.settings.startY = 35
              data.settings.margin.top = 0
            }
          },
          didParseCell: (data) => {
            if (data.section === 'head' && data.column.index === 2) {
              data.cell.styles.halign = 'right'
            }
            if (data.section === 'body' && data.cell.raw.colSpan === 3) {
              const cellText = String(data.cell.raw)
              // if (cellText.length > 66) {
              //   data.cell.styles.fontSize = fontSize
              // }
              data.cell.styles.fontSize = fontSize
            }
            // Set font size to 8pt for benefit descriptions longer than 60 characters
            if (
              data.section === 'body' &&
              data.column.index === 0 &&
              !data.cell.raw.colSpan
            ) {
              const cellText = String(data.cell.raw)
              // if (cellText.endsWith('...') || cellText.length > 60) {
              //   data.cell.styles.fontSize = fontSize
              // }
              data.cell.styles.fontSize = fontSize
            }
            // Set font size to 8pt for value column longer than 60 characters
            if (
              data.section === 'body' &&
              data.column.index === 1 &&
              !data.cell.raw.colSpan
            ) {
              const cellText = String(data.cell.raw)
              // if (cellText.endsWith('...') || cellText.length > 60) {
              //   data.cell.styles.fontSize = fontSize
              // }
              data.cell.styles.fontSize = fontSize
            }
          },
        })

        // Add "continued on next page" manually above the footer line if there's more content
        // Position it with slight push downward (more spacing) to match page 1 design
        if (hasMoreContent) {
          const pageHeight = doc.internal.pageSize.getHeight()
          const footerLineY = pageHeight - 15 // Footer line position
          const continuationY = footerLineY - 2 // Position with slight push downward (10px above footer line)
          const currentFont = doc.getFont()
          doc.setFont(currentFont.fontName, 'italic')
          doc.setFontSize(9) // Match page 1 table row font size
          doc.setTextColor(100, 100, 100) // Grayish color to match page 1 styling
          doc.text(
            'continued on next page',
            doc.internal.pageSize.getWidth() - 15,
            continuationY,
            { align: 'right' }
          )
          doc.setFont(currentFont.fontName, 'normal')
        }

        // Update pageLayout and render footer table if this is the last page
        if (currentPageLayout) {
          const finalY = doc.lastAutoTable.finalY
          currentPageLayout.currentY = finalY

          // Render footer table if this is the last page
          if (isLastPage) {
            const footerStartY = finalY + 5
            const footerEndY = renderFooterTable(
              footerStartY,
              currentBenefitsPageIndex
            )
            currentPageLayout.currentY = footerEndY
            positionBelowExcessFlexPoints = footerEndY + 5
          }
        }

        currentStartIndex = currentEndIndex
        remainingLines -= dataLinesForThisPage
        currentBenefitsPageIndex++
      }

      // Update lastPageIndex
      lastPageIndex = currentBenefitsPageIndex - 1

      // If footer needs new page, ensure it exists and set start position
      if (footerNeedsNewPage) {
        const nextPageIndex = lastPageIndex + 1
        ensurePage(
          doc,
          nextPageIndex,
          logoBase64,
          imgWidth,
          imgHeight,
          pageLayouts
        )
        // Add extra spacing to ensure footer doesn't overlap header
        // Use calculated header bottom + generous padding (header ends at Y=35, so 90 is safe)
        footerStartY = 90 // Conservative value: 35 (header end) + 55 (padding) = 90
        lastPageIndex = nextPageIndex
      }
    }

    return { lastPageIndex, footerNeedsNewPage, footerStartY }
  }

  // Render the table with pagination (this will update currentPageIndex internally)
  const { lastPageIndex, footerNeedsNewPage, footerStartY } =
    renderTableWithPagination(currentY, currentPageIndex)

  // Render footer separately if it needs a new page
  if (footerNeedsNewPage && footerStartY !== null) {
    // Ensure we're on the correct page
    const footerPageNumber = lastPageIndex
    const currentPageNum = doc.internal.getCurrentPageInfo().pageNumber

    // If we're not on the right page, switch to it
    if (currentPageNum !== footerPageNumber) {
      doc.setPage(footerPageNumber)
    }

    currentPageIndex = lastPageIndex

    // Ensure header is properly rendered on this page BEFORE rendering footer
    addHeaderAndLogo(doc, footerPageNumber, logoBase64, imgWidth, imgHeight)

    // Use a very conservative start position to ensure footer is well below header
    // Header ends at Y=35, so start at Y=90 (35 + 55 padding for extra safety)
    const safeFooterStartY = Math.max(footerStartY, 90) // At least 90 to be absolutely safe

    // Render footer as separate 4-column table
    const footerEndY = renderFooterTable(safeFooterStartY, footerPageNumber)

    // Update pageLayout
    const footerLayout = pageLayouts.find((p) => p.pageNumber === lastPageIndex)
    if (footerLayout) {
      footerLayout.currentY = footerEndY
      positionBelowExcessFlexPoints = footerEndY + 5
    }
  } else {
    // Update currentPageIndex to the last page where benefits were rendered
    currentPageIndex = lastPageIndex
  }

  // Handle dependents table
  if (dependents.length > 0) {
    // Calculate actual lines needed for dependents section
    // Separator (1 line) + Table header (1 line) + Subheadings + Dependent rows
    let actualDependentsLines = 2 // Separator (1) + Table header (1)

    // Add subheading for Primary Dependents if exists
    if (primaryDependents.length > 0) {
      actualDependentsLines += 1 // Subheading
      actualDependentsLines += primaryDependents.length // Dependent rows
    }

    // Add subheading for Secondary Dependents if exists
    if (secondaryDependents.length > 0) {
      actualDependentsLines += 1 // Subheading
      actualDependentsLines += secondaryDependents.length // Dependent rows
    }

    // Calculate total lines including benefits and dependents
    const totalLinesWithDependents =
      totalLinesWithActualFooter + actualDependentsLines

    // Check if dependents would fit on page 1
    // Page 1 can fit max (allowedLinesPage1 - 1) lines (17 lines, as allowedLinesPage1 is 18)
    // If totalLinesWithDependents is equal to or less than (allowedLinesPage1 - 1), it's safe to place on page 1
    const wouldDependentsFitOnPage1 =
      totalLinesWithDependents <= allowedLinesPage1 - 1

    // Console log to debug dependents page calculation
    // console.log('Dependents Page Calculation:', {
    //   totalLinesWithActualFooter,
    //   actualDependentsLines,
    //   totalLinesWithDependents,
    //   allowedLinesPage1,
    //   allowedLinesPage1Minus1: allowedLinesPage1 - 1,
    //   wouldDependentsFitOnPage1,
    //   positionBelowExcessFlexPoints,
    //   currentPageIndex,
    // })

    // Determine which page to use for dependents
    // If positionBelowExcessFlexPoints is set, we have space on the current page - use it!
    // Otherwise, check if benefits span multiple pages or are long, then dependents go on a new page
    // Also check if dependents won't fit on page 1 even if there's space
    const useNewPageForDependents =
      positionBelowExcessFlexPoints === null &&
      (!wouldDependentsFitOnPage1 ||
        totalLinesWithActualFooter >= forceDependentsNewPageThreshold ||
        totalLinesWithActualFooter >= maxLinesPerPage ||
        benefitsPages > 1 ||
        footerNeedsNewPage) // If footer is on a new page, dependents should also be on a new page

    // If we have positionBelowExcessFlexPoints, use the current page (where footer ended)
    // However, if we're on page 1 and dependents won't fit, we must move to page 2
    // Otherwise, use new page logic
    let dependentsPageIndex
    if (positionBelowExcessFlexPoints !== null) {
      // Check if we're on page 1 and dependents won't fit
      if (currentPageIndex === 1 && !wouldDependentsFitOnPage1) {
        // Force dependents to page 2 even though footer is on page 1
        dependentsPageIndex = currentPageIndex + 1
      } else {
        // Use the page where positionBelowExcessFlexPoints was set (currentPageIndex)
        dependentsPageIndex = currentPageIndex
      }
    } else {
      dependentsPageIndex = useNewPageForDependents
        ? currentPageIndex + 1
        : currentPageIndex
    }

    // Make sure we have enough pages
    ensurePage(
      doc,
      dependentsPageIndex,
      logoBase64,
      imgWidth,
      imgHeight,
      pageLayouts
    )
    const dependentsLayout = pageLayouts.find(
      (p) => p.pageNumber === dependentsPageIndex
    )
    // If dependents are on a new page (either via useNewPageForDependents or forced due to space),
    // set the layout to start below header
    const isDependentsOnNewPage =
      dependentsPageIndex > currentPageIndex ||
      (positionBelowExcessFlexPoints === null && useNewPageForDependents)
    if (dependentsLayout && isDependentsOnNewPage) {
      dependentsLayout.startY = headerHeightOtherPages
      dependentsLayout.currentY = headerHeightOtherPages
    }

    doc.setPage(dependentsPageIndex)

    // Ensure header is rendered on the dependents page before calculating positions
    addHeaderAndLogo(doc, dependentsPageIndex, logoBase64, imgWidth, imgHeight)

    // Calculate starting Y position
    // Logo ends at Y=35, so we need to ensure dependents start well below that
    // Use more conservative values: logo ends at Y=35, so separator should be at least Y=60 (25px gap), table at Y=70 (35px gap)
    // This accounts for text baseline 'middle' which centers the text vertically
    const minSafeSeparatorY =
      dependentsPageIndex === 1 ? 60 : headerHeightOtherPages - 10 // 60 for page 1 (25px below logo), 80 for other pages
    const minSafeStartY =
      dependentsPageIndex === 1 ? 70 : headerHeightOtherPages // 70 for page 1 (35px below logo), 90 for other pages

    let separatorY
    let dependentsStartY

    // isDependentsOnNewPage is already declared above, reuse it here
    if (positionBelowExcessFlexPoints !== null && !isDependentsOnNewPage) {
      // Use the position below excess flex points + spacing for separator
      // Only if dependents are actually on the same page as the footer
      // Separator will be at positionBelowExcessFlexPoints + 10
      // Table will start after separator + spacing
      separatorY = positionBelowExcessFlexPoints + 10
      // Ensure separator is not too high (especially on page 1)
      separatorY = Math.max(separatorY, minSafeSeparatorY)
      // Table starts after separator with spacing
      dependentsStartY = separatorY + 8
      // Ensure table start is also not too high
      dependentsStartY = Math.max(dependentsStartY, minSafeStartY)
      // If table was adjusted, adjust separator accordingly
      if (dependentsStartY > separatorY + 8) {
        separatorY = dependentsStartY - 8
        // Re-check separator minimum
        separatorY = Math.max(separatorY, minSafeSeparatorY)
      }
    } else if (isDependentsOnNewPage || useNewPageForDependents) {
      // Start below header (logo + company name) to avoid overlap
      // Use headerHeightOtherPages (90) to ensure we're well below logo (ends at Y=35)
      separatorY = headerHeightOtherPages - 10
      separatorY = Math.max(separatorY, minSafeSeparatorY)
      dependentsStartY = separatorY + 8
      dependentsStartY = Math.max(dependentsStartY, minSafeStartY)
    } else {
      // Fallback to current page position
      const fallbackLayout = pageLayouts.find(
        (p) => p.pageNumber === currentPageIndex
      )
      if (fallbackLayout) {
        dependentsStartY = fallbackLayout.currentY + 15
        // Ensure it's not too high
        dependentsStartY = Math.max(dependentsStartY, minSafeStartY)
        separatorY = dependentsStartY - 8
        separatorY = Math.max(separatorY, minSafeSeparatorY)
        // Re-adjust startY if separator was adjusted
        if (separatorY > dependentsStartY - 8) {
          dependentsStartY = separatorY + 8
        }
      } else {
        separatorY = headerHeightOtherPages - 10
        separatorY = Math.max(separatorY, minSafeSeparatorY)
        dependentsStartY = separatorY + 8
        dependentsStartY = Math.max(dependentsStartY, minSafeStartY)
      }
    }

    // --- Section Separator for Dependents ---
    const separatorText = ' LIST OF DEPENDENTS '
    doc.setFontSize(10)
    const textWidth = doc.getTextWidth(separatorText)
    const pageWidth = doc.internal.pageSize.getWidth()
    const textX = (pageWidth - textWidth) / 2

    doc.setLineWidth(0.1)
    doc.line(15, separatorY, textX - 2, separatorY)
    doc.text(separatorText, textX, separatorY, { baseline: 'middle' })
    doc.line(textX + textWidth + 2, separatorY, pageWidth - 15, separatorY)

    // Track the starting page for dependents
    const dependentsStartPage = doc.internal.getCurrentPageInfo().pageNumber

    const dependentsBody = []
    if (primaryDependents.length > 0) {
      dependentsBody.push([
        {
          content: 'Primary Dependents',
          colSpan: 8,
          styles: { fontStyle: 'bold', fillColor: [243, 244, 246] },
        },
      ])
      primaryDependents.forEach((row) => dependentsBody.push(row))
    }
    if (secondaryDependents.length > 0) {
      dependentsBody.push([
        {
          content: 'Secondary Dependents',
          colSpan: 8,
          styles: { fontStyle: 'bold', fillColor: [243, 244, 246] },
        },
      ])
      secondaryDependents.forEach((row) => dependentsBody.push(row))
    }

    autoTable(doc, {
      startY: dependentsStartY, // Use calculated start position
      // Set margin top for continuation pages to start below header
      // If dependents are on a new page, use headerHeightOtherPages, otherwise 0
      margin: {
        top: isDependentsOnNewPage ? headerHeightOtherPages : 0,
      },
      head: [
        [
          'Full Name',
          'Relationship',
          'Gender',
          'Civil Status',
          'Occupation',
          'Birthday',
          'Age',
          'MBL Plan',
        ],
      ],
      body: dependentsBody,
      theme: 'grid',
      styles: {
        cellPadding: { top: 2, right: 1, bottom: 2, left: 1 },
        lineWidth: {
          right: 0,
          left: 0,
        },
        fontSize: fontSize,
      },
      headStyles: {
        fillColor: false,
        textColor: [0, 0, 0],
        fontSize: fontSize,
      },
      alternateRowStyles: { fillColor: [229, 231, 235] },
      columnStyles: {
        0: { overflow: 'ellipsize' }, // Full Name - single line only
        6: { halign: 'right' }, // Right align Age column
        7: { halign: 'right', overflow: 'ellipsize' }, // MBL Plan - single line only
      },
      // Add header and footer when autoTable creates a new page
      didAddPage: function (data) {
        const pageNum = data.pageNumber
        const totalPages = doc.internal.getNumberOfPages()

        // Add header and logo to the new page
        addHeaderAndLogo(doc, pageNum, logoBase64, imgWidth, imgHeight)

        // Add footer to the new page
        addFooter(doc, pageNum, totalPages)
      },
      // Adjust startY on continuation pages to be below header
      didParsePage: function (data) {
        // On the first page, use the calculated dependentsStartY
        if (data.pageNumber === dependentsStartPage) {
          data.settings.startY = dependentsStartY
          data.settings.margin.top = isDependentsOnNewPage
            ? headerHeightOtherPages
            : 0
          // Ensure startY is not too high (logo ends at Y=35)
          // Use same conservative values: 70 for page 1, 90 for other pages
          const minSafeY = data.pageNumber === 1 ? 70 : headerHeightOtherPages
          if (data.settings.startY < minSafeY) {
            data.settings.startY = minSafeY
          }
        } else {
          // On continuation pages (after the first dependents page), start below header
          // Use consistent header spacing to avoid overlap with logo and company name
          // Logo ends at Y=35, so use headerHeightOtherPages (90) for safety
          const continuationStartY = headerHeightOtherPages
          data.settings.startY = continuationStartY
          data.settings.margin.top = continuationStartY
        }
      },
      didParseCell: function (hookData) {
        // Set fontSize for all cells in the dependents table
        hookData.cell.styles.fontSize = fontSize

        if (
          hookData.section === 'body' &&
          hookData.cell &&
          hookData.cell.raw &&
          hookData.cell.raw.colSpan === 8
        ) {
          hookData.cell.styles.halign = 'left'
        }
        // Right align header text for Age (column 6) and MBL Plan (column 7)
        if (
          hookData.section === 'head' &&
          (hookData.column.index === 6 || hookData.column.index === 7)
        ) {
          hookData.cell.styles.halign = 'right'
        }
        // Ensure Full Name (column 0) and MBL Plan (column 7) stay on one line
        if (
          hookData.section === 'body' &&
          (hookData.column.index === 0 || hookData.column.index === 7)
        ) {
          hookData.cell.styles.overflow = 'ellipsize'
        }
      },
    })

    // Update pageLayout
    const dependentsLayoutUpdate = pageLayouts.find(
      (p) => p.pageNumber === dependentsPageIndex
    )
    if (dependentsLayoutUpdate) {
      dependentsLayoutUpdate.currentY = doc.lastAutoTable.finalY
    }
  }

  // ============================================
  // FINAL PASS: Re-apply headers and footers to all pages
  // This ensures they're visible and not covered by content
  // ============================================
  const finalPageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= finalPageCount; i++) {
    doc.setPage(i)

    // Re-add header and logo
    addHeaderAndLogo(doc, i, logoBase64, imgWidth, imgHeight)

    // Re-add footer
    addFooter(doc, i, finalPageCount)
  }

  // Store the generated document
  pdfDoc.value = doc

  // Generate a data URI for the iframe preview
  pdfPreviewUrl.value = doc.output('datauristring')
  isLoadingPreview.value = false

  const pdfBlob = doc.output('blob')
  // temporary wag muna
  emit('pdf-generated', pdfBlob)
}

const handlePDFDownload = async () => {
  if (!pdfDoc.value) {
    return
  }
  // Save the PDF
  pdfDoc.value.save(`Enrollment_Summary_${props.enrollmentData.full_name}.pdf`)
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

const isUserAdmin = ref(false)

onMounted(async () => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'
  await sysStore.fetchSysSettings()

  await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()

  // for identifying if user is admin
  try {
    // Check if user has user_id before proceeding
    if (!user.value?.user_id) {
      // Wait a bit for the user data to be loaded
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    const userStoreRes = await userStore.fetchUserById(user.value?.user_id)

    // Check if the response has the expected structure
    if (userStoreRes && userStoreRes.data) {
      isUserAdmin.value = userStoreRes.data.user.is_admin == '1' ? true : false
    } else {
      isUserAdmin.value = false
    }
  } catch (error) {
    isUserAdmin.value = false
  }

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
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[864px] my-[64px] flex flex-col h-[90vh]"
    >
      <div
        id="submitted-enrollment-form-pdf-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-sm">
            Enrollment Submitted
          </div>
          <div class="text-gray-600 text-xs">
            Your enrollment form has been submitted. You can download a copy for
            your records.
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
          class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors transition-transform duration-200 ease-in-out active:translate-y-1"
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
            v-if="isUserAdmin"
            :bgColor="'bg-red-500'"
            :textColor="'text-white'"
            :label="'Reset'"
            @click="handleRequestReset"
          />
          <AnimatedFormButton
            v-if="sysStore.is_allow_reset_forms && !isUserAdmin"
            :bgColor="'bg-red-500'"
            :textColor="'text-white'"
            :label="'Request Reset'"
            @click="handleRequestReset"
          />
          <AnimatedFormButton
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
