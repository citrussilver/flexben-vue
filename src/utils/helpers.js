export const objPushToArray = (array_param) => {
  let new_array = []
  for (let key in array_param) {
    if (array_param.hasOwnProperty(key)) {
      new_array.push(array_param[key])
    }
  }

  return new_array
}

export const findElement = (oParam) => {
  // arrayRef, paramId, targetId='id', targetDesc='description'

  const foundObject = oParam.arrayRef.find(
    (item) => parseInt(item[oParam.targetId]) == parseInt(oParam.paramId)
  )

  if (!foundObject) {
    // If not found, return a safe, default object.
    return { id: oParam.paramId, description: 'Not set' }
  }

  return {
    id: parseInt(foundObject[oParam.targetId]),
    description: foundObject[oParam.targetDesc],
  }
}

export const findByDescription = (arrayRef, sDescription) => {
  const foundObject = arrayRef.find((item) => item.description === sDescription)

  if (!foundObject) {
    return { id: 0, description: 'Not set' }
  }

  return foundObject
}

export const formatNumber = (num) => {
  return Number(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export const formatNumberWithCommas = (num) => {
  return Number(num).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

export const replaceSpacesWithUnderscores = (text) => {
  if (text == null) return ''
  return String(text).trim().replace(/\s+/g, '_')
}

export const formatDate = (dateString) => {
  if (!dateString) return 'N/A'

  let parsedDate = ''

  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return 'N/A'

    const year = date.getFullYear()
    const month = date.toLocaleDateString('en-US', { month: 'long' })
    const day = date.getDate().toString().padStart(2, '0')
    // const time = date.toLocaleTimeString('en-US', {
    //   hour: '2-digit',
    //   minute: '2-digit',
    //   hour12: true,
    // })

    parsedDate = `${month} ${day}, ${year}`
  } catch (error) {
    parsedDate = 'N/A'
  }

  return parsedDate
}

/**
 * Converts UTC datetime string to Philippine Standard Time (PST/Asia/Manila) timezone
 * @param {string} utcDateString - UTC datetime string (e.g., '2025-12-10 06:13:28')
 * @returns {string} - Formatted date and time in PST (e.g., 'Dec 10, 2025, 2:13 PM')
 */
export const formatDateUTCToPST = (utcDateString) => {
  if (!utcDateString || utcDateString === 'N/A') return 'N/A'

  try {
    // Parse the UTC datetime string
    // If the string doesn't have 'Z' or timezone info, assume it's UTC
    let dateString = String(utcDateString).trim()

    // Convert MySQL datetime format (YYYY-MM-DD HH:MM:SS) to ISO format with UTC indicator
    if (dateString.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
      // Replace space with 'T' and add 'Z' to indicate UTC
      dateString = dateString.replace(' ', 'T') + 'Z'
    } else if (
      dateString.includes(' ') &&
      !dateString.includes('Z') &&
      !dateString.includes('+') &&
      !dateString.includes('-', 10)
    ) {
      // Replace space with 'T' and add 'Z' for UTC
      dateString = dateString.replace(' ', 'T') + 'Z'
    }

    // Create Date object - JavaScript will parse UTC correctly when 'Z' is present
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return 'N/A'

    // Format the date and time in Asia/Manila (Philippine Standard Time) using timeZone option
    const formattedDate = date.toLocaleDateString('en-US', {
      timeZone: 'Asia/Manila',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })

    const formattedTime = date.toLocaleTimeString('en-US', {
      timeZone: 'Asia/Manila',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })

    return `${formattedDate}, ${formattedTime}`
  } catch (error) {
    console.error('Error formatting UTC to PST:', error)
    return 'N/A'
  }
}
