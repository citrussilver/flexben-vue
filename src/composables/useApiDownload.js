// A composable specifically for handling file downloads.
import { ref } from 'vue'

/**
 * @param {Function} apiDownloadFunction The API function that initiates the download.
 */
export const useApiDownload = (apiDownloadFunction) => {
  const isLoading = ref(false)
  const error = ref(null)

  /**
   * Triggers the download.
   * @param {string} defaultFileName - The fallback filename if not provided by the server.
   */
  const download = async (defaultFileName = 'download') => {
    isLoading.value = true
    error.value = null

    try {
      // The API function is called. It's configured to receive a 'blob'.
      const response = await apiDownloadFunction()

      // --- Browser-side file download logic ---

      // 1. Determine the filename. Best practice is to get it from the
      //    'Content-Disposition' header from the server response.
      const contentDisposition = response.headers['content-disposition']
      let fileName = defaultFileName
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename="?(.+?)"?$/)
        if (fileNameMatch && fileNameMatch.length > 1) {
          fileName = fileNameMatch[1]
        }
      }

      // 2. Create a Blob from the response data. A Blob is a file-like object
      //    of immutable, raw data; they can be read as text or binary data.
      const blob = new Blob([response.data], {
        type: response.headers['content-type'],
      })

      // 3. Create a temporary URL for the Blob. This URL is unique and can be
      //    used as a source for links, images, etc.
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.setAttribute('download', fileName)

      // 4. Programmatically trigger the download by appending the link to the
      //    DOM and simulating a click.
      document.body.appendChild(link)
      link.click()

      // 5. Clean up by removing the link and revoking the temporary URL to free up memory.
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)

      return { success: true }
    } catch (err) {
      // Handle any errors during the API call or download process.
      const errorMessage =
        "Failed to download file. The server might be down or the file doesn't exist."
      error.value = {
        status: err.response?.status || 500,
        message: errorMessage,
        raw: err,
      }
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  return {
    download,
    isLoading,
    error,
  }
}
