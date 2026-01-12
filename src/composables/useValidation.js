/**
 * useValidation.js - A composable for common validation logic.
 * Made stoic by Lan Nachor 😹
 * Oct. 02, 2025 - create email validation
 */

export function useValidation() {
  /**
   * Validates if a given string is in a proper email format.
   * @param {string} email - The email string to validate.
   * @returns {boolean} - True if the email is valid, false otherwise.
   */
  const validateEmail = (email) => {
    if (!email || typeof email !== 'string') return false
    // This regex is a widely used standard for email validation.
    return !!String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|.(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      )
  }

  return { validateEmail }
}
