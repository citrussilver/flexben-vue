// src\utils\ExcelImportTemplates\pointImportTemplate.js

import ExcelJS from 'exceljs'

export const downloadPointTemplate = async () => {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Points Template')

  sheet.mergeCells('A1:C1')
  const instructionCell = sheet.getCell('A1')
  instructionCell.value = `Instructions for uploading:
1. The first row serves as a guide when creating an upload file and should be removed before you upload this file.
2. The second row in this file will be used as a column header which should always be present in your upload file.
   Please note that it is required that you select either the employee_number or the tmp_employee_number column header in your upload file.
3. The third row in this file serves as the description of the column header and should be removed before you upload this file.
4. The fourth row in this file will tell you what type of data should be entered in the field. If invalid data type is entered, you will get an error when you upload this file. This row should also be removed before uploading this file.

Note: When you are ready, just save this file as CSV (Comma delimited) (.csv) and upload it by clicking the Browse button.`

  instructionCell.alignment = { vertical: 'top', wrapText: true }
  instructionCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'CCFFFF' },
  }

  sheet.getRow(1).height = 320

  sheet.addRow([
    'emp_num',
    'last_name',
    'first_name',
    // "empr_amount",
  ])
  sheet.getRow(2).font = {}

  sheet.addRow([
    'Employee No.',
    'Last Name',
    'First Name',
    // "Middle Name",
  ])

  sheet.addRow([
    '[Required] Accepts number only',
    '[Required]',
    '[Required]',
    // "[Optional]",
  ])

  ;[2].forEach((rowNum) => {
    sheet.getRow(rowNum).eachCell((cell) => {
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'left',
        wrapText: true,
      }
    })
  })

  sheet.columns = [{ width: 20 }, { width: 25 }, { width: 20 }]

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'flexben_user_template.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}
