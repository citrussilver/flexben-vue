import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  loginAPI,
  registerAPI,
  logoutAPI,
  getUserAPI,
  getPamUserAPI,
} from '@/https/auth-api.js'
import { getSysModulesAPI } from '@/https/sys-api.js'
import { useGenericWrapper } from '@/composables/useGenericWrapper.js'
import { useCrudWrapper } from '@/composables/useCrudWrapper.js'
import { useUserStore } from '@/stores/userStore.js'

export const useAuthStore = defineStore('authStore', () => {
  const user = ref(null)
  const oLogin = ref({})
  const isPam = ref(false)
  const pamUser = ref(null)
  const userPermittedMenus = ref([])
  const isLoggedIn = computed(() => !!user.value)
  const isAdmin = computed(() => {
    return user.value?.is_admin == '1' || user.value?.is_admin == 1
  })
  const isFirstLogin = ref(false)
  const isUserLoaded = ref(false)
  const sysRights = ref([])
  const sessionCleanup = ref(null) // Store cleanup function for session monitoring

  // *** THE FIX ***
  // We deliberately reset this flag to false every time the app is loaded.
  // This forces the router guard to ALWAYS re-validate the user session on a page refresh,
  // ignoring any potentially stale state from session storage.
  isUserLoaded.value = false

  // Helper function to get cookie value (robust implementation)
  // Best practice: Handles edge cases like spaces, encoding, and multiple cookies
  const getCookieValue = (name) => {
    if (typeof document === 'undefined') return null

    try {
      // Get all cookies
      const cookies = document.cookie

      // If no cookies exist, return null
      if (!cookies || cookies.trim() === '') {
        return null
      }

      // Split cookies by semicolon and space
      const cookieArray = cookies.split(';')

      // Search for the cookie by name (case-insensitive for name matching)
      for (let i = 0; i < cookieArray.length; i++) {
        let cookie = cookieArray[i].trim()

        // Check if this cookie starts with the name we're looking for
        if (cookie.startsWith(`${name}=`)) {
          // Extract the value (everything after the '=')
          const value = cookie.substring(name.length + 1)

          // Decode URI component in case the value is encoded
          try {
            return decodeURIComponent(value)
          } catch (e) {
            // If decoding fails, return the raw value
            return value
          }
        }
      }

      // Cookie not found
      console.warn(
        `>>getCookieValue: Cookie "${name}" not found. Available cookies:`,
        cookieArray.map((c) => c.trim().split('=')[0]).join(', ')
      )
      return null
    } catch (error) {
      console.error(`>>getCookieValue: Error reading cookie "${name}":`, error)
      return null
    }
  }

  // Helper function to extract subdomain from hostname
  // Handles multiple hostname formats:
  // - bbspi-flexben-uat.companyinc.com -> extracts 'bbspi'
  // - bbspi_dev.companyinc.com -> extracts 'bbspi_dev'
  // - bbspi-dev.companyinc.com -> extracts 'bbspi-dev' or 'bbspi' depending on format
  const extractSubdomainFromHostname = () => {
    if (typeof window === 'undefined') return null

    try {
      const hostname = window.location.hostname
      const parts = hostname.split('.')

      if (parts.length === 0) return null

      const firstPart = parts[0]
      if (!firstPart) return null

      // Check if hostname contains underscore (e.g., bbspi_dev.companyinc.com)
      // In this case, we want to preserve the underscore format to match cookie format
      if (firstPart.includes('_')) {
        // Extract everything before the first dot, preserving underscores
        // This handles formats like: bbspi_dev, bbspi_dev_uat, etc.
        return firstPart
      }

      // For hyphenated formats (e.g., aaspi-flexben-uat.companyinc.com)
      // Extract just the base subdomain (before first hyphen)
      // This matches the logic in SignInPage.vue
      const subdomainValue = firstPart.split('-')[0]
      return subdomainValue
    } catch (error) {
      console.error(
        '>>extractSubdomainFromHostname: Error extracting from hostname:',
        error
      )
    }
    return null
  }

  // Helper function to get subdomain with multiple fallback strategies
  // Since HttpOnly cookies cannot be accessed via JavaScript, we use multiple fallbacks
  const getSubdomain = () => {
    // Strategy 1: Try to get from cookie (works for non-HttpOnly cookies only)
    // Note: This will fail if cookie is HttpOnly, which is a security best practice
    let subdomain = getCookieValue('subdomain')

    // Strategy 2: If not found, try case-insensitive cookie search
    if (!subdomain && typeof document !== 'undefined' && document.cookie) {
      const cookies = document.cookie
      const cookieArray = cookies.split(';')
      for (let i = 0; i < cookieArray.length; i++) {
        let cookie = cookieArray[i].trim()
        // Case-insensitive match
        if (cookie.toLowerCase().startsWith('subdomain=')) {
          const value = cookie.substring('subdomain'.length + 1)
          try {
            subdomain = decodeURIComponent(value)
            break
          } catch (e) {
            subdomain = value
            break
          }
        }
      }
    }

    // Strategy 3: Check sessionStorage (if we stored it previously from API or hostname)
    if (!subdomain && typeof sessionStorage !== 'undefined') {
      const stored = sessionStorage.getItem('subdomain')
      if (stored) {
        subdomain = stored
      }
    }

    // Strategy 4: Check if it's in user data or oLogin (from API response)
    // This is the BEST approach - backend should include subdomain in API responses
    if (!subdomain && user.value?.subdomain) {
      subdomain = user.value.subdomain
      // Store it for future use
      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem('subdomain', subdomain)
        } catch (e) {
          // Storage quota exceeded or other error
        }
      }
    } else if (!subdomain && oLogin.value?.subdomain) {
      subdomain = oLogin.value.subdomain
      // Store it for future use
      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem('subdomain', subdomain)
        } catch (e) {
          // Storage quota exceeded or other error
        }
      }
    }

    // Strategy 5: Extract from hostname (like SignInPage.vue does)
    // This is a reliable fallback since hostname is always available
    if (!subdomain) {
      subdomain = extractSubdomainFromHostname()
      if (subdomain) {
        // Store it for future use
        if (typeof sessionStorage !== 'undefined') {
          try {
            sessionStorage.setItem('subdomain', subdomain)
          } catch (e) {
            // Storage quota exceeded or other error
          }
        }
      }
    }

    // Debug logging
    if (!subdomain) {
      console.warn(
        '>>getSubdomain: Could not retrieve subdomain from any source.'
      )
      // console.warn('>>getSubdomain: document.cookie:', typeof document !== 'undefined' ? document.cookie : 'N/A (SSR)')
      if (typeof document !== 'undefined' && document.cookie) {
        console.warn(
          '>>getSubdomain: Available cookie names:',
          document.cookie
            .split(';')
            .map((c) => c.trim().split('=')[0])
            .join(', ')
        )
      }
    }

    return subdomain
  }

  const { postApi: loginAction, isLoading: isLoginLoading } =
    useGenericWrapper(loginAPI)

  const { postApi: fetchPamUserAction, isLoading: isfetchPamUserLoading } =
    useGenericWrapper(getPamUserAPI)

  const { postApi: registerAction, isLoading: isRegisterLoading } =
    useGenericWrapper(registerAPI)

  const { postApi: logoutAction, isLoadingNoPayload: isLogoutLoading } =
    useGenericWrapper(logoutAPI)

  const { fetchAll: fetchUserAction, isLoading: isFetchUserLoading } =
    useCrudWrapper({
      fetchAll: getUserAPI,
    })

  const {
    fetchAll: fetchSysModulesAction,
    isLoading: isfetchSysModulesLoading,
  } = useCrudWrapper({
    fetchAll: getSysModulesAPI,
  })
  const fetchUser = async () => {
    // We set this to true at the end, so we don't check again during this session.
    try {
      const res = await fetchUserAction()
      if (res && res.data) {
        // Map role_id to is_admin for compatibility
        const userData = {
          ...res.data,
          is_admin: res.data.role_id === '1' ? '1' : '0',
        }
        user.value = userData
        sysRights.value = res.data.sys_rights || []

        // Store subdomain if available in user data (from API response)
        // This is the preferred method since it comes from the backend
        if (userData.subdomain && typeof sessionStorage !== 'undefined') {
          try {
            sessionStorage.setItem('subdomain', userData.subdomain)
          } catch (e) {
            // Storage quota exceeded or other error
          }
        } else if (
          typeof sessionStorage !== 'undefined' &&
          !sessionStorage.getItem('subdomain')
        ) {
          // If subdomain not in API response, extract from hostname and store it
          const hostnameSubdomain = extractSubdomainFromHostname()
          if (hostnameSubdomain) {
            try {
              sessionStorage.setItem('subdomain', hostnameSubdomain)
            } catch (e) {
              // Storage quota exceeded or other error
            }
          }
        }

        // Validate originalAdminSession from localStorage
        // Only keep it if current user is NOT an admin (meaning we're viewing as employee)
        const isCurrentUserAdmin =
          userData.is_admin == '1' ||
          userData.is_admin == 1 ||
          userData.role_id === '1' ||
          userData.role_id == 1

        // Check if there's a stored session in localStorage (might be in the process of switching)
        const storedSessionInStorage = getStoredSession(STORAGE_KEY)

        // CRITICAL: If we're switching to employee, NEVER clear the session
        if (isSwitchingToEmployee.value && storedSessionInStorage) {
          if (!originalAdminSession.value) {
            originalAdminSession.value = storedSessionInStorage
          }
          setStoredSession(
            STORAGE_KEY,
            originalAdminSession.value || storedSessionInStorage
          )
          // Don't process further - we're in the middle of a switch
        } else if (originalAdminSession.value) {
          if (isCurrentUserAdmin) {
            // Current user is admin, but we might be in the process of switching
            // CRITICAL: NEVER clear the session if it exists in localStorage
            // This means we're in the middle of switching to an employee
            if (storedSessionInStorage) {
              // We have a stored session, so we're in the process of switching
              // Keep it in memory and storage - DO NOT CLEAR
              setStoredSession(STORAGE_KEY, originalAdminSession.value)
            } else {
              // No stored session and current user is admin - this is a real admin login
              // Only clear if there's truly no stored session
              originalAdminSession.value = null
              removeStoredSession(STORAGE_KEY)
            }
          } else {
            // If current user is NOT admin, keep the originalAdminSession (they're viewing as employee)
            // Ensure it's saved to localStorage
            setStoredSession(STORAGE_KEY, originalAdminSession.value)
          }
        } else {
          // If we don't have originalAdminSession in memory, check localStorage
          if (
            storedSessionInStorage &&
            storedSessionInStorage.username &&
            storedSessionInStorage.password
          ) {
            if (!isCurrentUserAdmin) {
              // Current user is NOT admin, restore the session
              originalAdminSession.value = storedSessionInStorage
            }
          }
        }

        // Start session monitoring if user is successfully loaded and not already monitoring
        if (!isSessionMonitoringActive()) {
          updateLastActivity()
          startSessionMonitoring()
        }
      } else {
        user.value = null
        oLogin.value = {}
        // Clear originalAdminSession if user fetch fails
        if (originalAdminSession.value) {
          originalAdminSession.value = null
          removeStoredSession(STORAGE_KEY)
        }
      }
    } catch (error) {
      user.value = null
      oLogin.value = {}
      // Clear originalAdminSession if user fetch fails
      if (originalAdminSession.value) {
        originalAdminSession.value = null
        removeStoredSession(STORAGE_KEY)
      }
    } finally {
      isUserLoaded.value = true
    }
  }

  const handleSessionExpired = () => {
    // Clean up session monitoring
    if (sessionCleanup.value) {
      sessionCleanup.value()
      sessionCleanup.value = null
    }

    user.value = null
    oLogin.value = {}
    pamUser.value = null
    userPermittedMenus.value = []
    sysRights.value = []
    isUserLoaded.value = false
    originalAdminSession.value = null
    sessionStorage.removeItem('userStore')
    sessionStorage.removeItem('sysStore')
    sessionStorage.removeItem('lastActivity')
    sessionStorage.removeItem('adminPassword') // Clear stored admin password
    sessionStorage.removeItem('subdomain') // Clear stored subdomain
    // Clear the storage for original admin session
    removeStoredSession(STORAGE_KEY)
  }

  const handleLogin = async (creds) => {
    // Normalize and validate credentials to avoid backend 500s on null payload
    const email = creds?.email?.trim?.()
    const password = creds?.password?.trim?.() ?? ''
    const isPamFlag = creds?.isPam == 1 ? 1 : 0

    if (!email || (!password && isPamFlag === 0)) {
      return {
        success: false,
        error: {
          message: 'Missing credentials. Please provide email and password.',
        },
      }
    }

    let res
    try {
      res = await loginAction({ email, password, isPam: isPamFlag })
    } catch (e) {
      return {
        success: false,
        error: {
          message: 'Sign in failed due to a server error. Please try again.',
        },
      }
    }

    if (res.success) {
      await fetchUser()
      isPam.value = creds.isPam == 1

      // Combine login response data with user data for oLogin
      oLogin.value = {
        ...res.data,
        user_id: user.value?.user_id, // Add user_id from fetched user data
        ...user.value, // Include all user data in oLogin
      }

      // Store subdomain if available in login response or user data
      // This ensures we have it available even if cookie is HttpOnly
      if (res.data?.subdomain && typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem('subdomain', res.data.subdomain)
        } catch (e) {
          // Storage quota exceeded or other error
        }
      } else if (
        user.value?.subdomain &&
        typeof sessionStorage !== 'undefined'
      ) {
        try {
          sessionStorage.setItem('subdomain', user.value.subdomain)
        } catch (e) {
          // Storage quota exceeded or other error
        }
      } else if (
        typeof sessionStorage !== 'undefined' &&
        !sessionStorage.getItem('subdomain')
      ) {
        // If subdomain not in API response, extract from hostname and store it
        const hostnameSubdomain = extractSubdomainFromHostname()
        if (hostnameSubdomain) {
          try {
            sessionStorage.setItem('subdomain', hostnameSubdomain)
          } catch (e) {
            // Storage quota exceeded or other error
          }
        }
      }

      isFirstLogin.value = res.data.isFirstLogin == 1 ? true : false

      // Store password in sessionStorage for admin users to enable session restoration
      // This is only stored temporarily for the current session and is cleared on logout
      if (user.value?.is_admin == '1' || user.value?.is_admin == 1) {
        if (password && password.trim()) {
          sessionStorage.setItem('adminPassword', password.trim())
        }
      }

      // Start session monitoring after successful login
      updateLastActivity()
      if (!isSessionMonitoringActive()) {
        startSessionMonitoring()
      }
    }
    return res
  }

  const handleLogout = async (router) => {
    await logoutAction()
    handleSessionExpired()
    if (router) {
      await router.push({ name: 'signin', query: { loggedOut: 'true' } })
    }
  }

  const handlePamLogin = async (oPam) => {
    const res = await fetchPamUserAction(oPam)

    if (res.success && res.data) {
      pamUser.value = res.data
    }
    return res
  }

  const handleRegister = async (newUser, router) => {
    await registerAction(newUser)
    await handleLogin({
      email: newUser.email,
      password: newUser.password,
    })
    if (router) {
      const landingPage = getLandingPage()
      router.push(landingPage)
    }
  }

  const handleModules = async () => {
    // If we're in the process of restoring admin session, skip fetching
    // to prevent overwriting the restored admin modules with employee modules
    if (isRestoringAdminSession.value) {
      return {
        success: true,
        data: userPermittedMenus.value || [],
      }
    }

    const res = await fetchSysModulesAction()
    userPermittedMenus.value = res.data || []
    return res
  }

  const hasRight = (subCategoryId, permissionId = null) => {
    return sysRights.value.some(
      (r) =>
        String(r.module_sub_category_id) === String(subCategoryId) &&
        (permissionId ? String(r.permission_id) === String(permissionId) : true)
    )
  }

  const allowedCategories = computed(
    () => new Set(sysRights.value.map((r) => String(r.module_category_id)))
  )

  const allowedSubCategories = computed(
    () => new Set(sysRights.value.map((r) => String(r.module_sub_category_id)))
  )

  // Helper function to get the correct landing page based on user role
  const getLandingPage = () => {
    if (isAdmin.value) {
      return { name: 'dashboard' }
    } else {
      return { name: 'flexben-benefit-forms' }
    }
  }

  // Session monitoring
  const updateLastActivity = () => {
    sessionStorage.setItem('lastActivity', Date.now().toString())
  }

  const checkSessionValidity = () => {
    const lastActivity = sessionStorage.getItem('lastActivity')
    if (!lastActivity) return true

    const SESSION_TIMEOUT = 60 * 60 * 1000 // 60 minutes (1 hour) - matches refresh token expiry
    const timeSinceLastActivity = Date.now() - parseInt(lastActivity)

    if (timeSinceLastActivity > SESSION_TIMEOUT) {
      handleSessionExpired()
      return false
    }
    return true
  }

  const startSessionMonitoring = () => {
    // Clean up any existing session monitoring
    if (sessionCleanup.value) {
      sessionCleanup.value()
    }

    // Update activity on user interactions
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ]
    const updateActivity = () => updateLastActivity()

    events.forEach((event) => {
      document.addEventListener(event, updateActivity, true)
    })

    // Check session validity every 5 minutes
    const sessionCheckInterval = setInterval(
      () => {
        if (!checkSessionValidity()) {
          clearInterval(sessionCheckInterval)
          // Use router navigation instead of hard refresh
          try {
            import('@/router').then(({ default: router }) => {
              router.push({
                name: 'signin',
                query: { sessionExpired: 'true' },
              })
            })
          } catch (error) {
            window.location.href = '/signin?sessionExpired=true'
          }
        }
      },
      5 * 60 * 1000
    ) // Check every 5 minutes

    // Store cleanup function
    sessionCleanup.value = () => {
      events.forEach((event) => {
        document.removeEventListener(event, updateActivity, true)
      })
      clearInterval(sessionCheckInterval)
    }

    return sessionCleanup.value
  }

  // Initialize session monitoring on app start
  const initializeSessionMonitoring = () => {
    // Check if user is already logged in (from session storage or previous state)
    const lastActivity = sessionStorage.getItem('lastActivity')
    if (lastActivity && !isSessionMonitoringActive()) {
      // Check if session is still valid before starting monitoring
      const timeSinceLastActivity = Date.now() - parseInt(lastActivity)
      const SESSION_TIMEOUT = 60 * 60 * 1000 // 60 minutes

      if (timeSinceLastActivity < SESSION_TIMEOUT) {
        // Session is still valid, start monitoring
        updateLastActivity()
        startSessionMonitoring()
      } else {
        // Session expired, clear it
        handleSessionExpired()
      }
    }
  }

  // Check if session monitoring is already active
  const isSessionMonitoringActive = () => {
    return sessionCleanup.value !== null
  }

  // Debug function to check session monitoring status
  const getSessionMonitoringStatus = () => {
    const lastActivity = sessionStorage.getItem('lastActivity')
    const timeSinceLastActivity = lastActivity
      ? Date.now() - parseInt(lastActivity)
      : null
    const timeUntilExpiry = timeSinceLastActivity
      ? 60 * 60 * 1000 - timeSinceLastActivity
      : null

    return {
      isMonitoring: isSessionMonitoringActive(),
      hasLastActivity: !!lastActivity,
      timeSinceLastActivity: timeSinceLastActivity
        ? Math.round(timeSinceLastActivity / 1000) + 's'
        : null,
      timeUntilExpiry: timeUntilExpiry
        ? Math.round(timeUntilExpiry / 1000) + 's'
        : null,
      isSessionValid: timeUntilExpiry ? timeUntilExpiry > 0 : false,
    }
  }

  // Store the original admin session to restore later
  const originalAdminSession = ref(null)
  // Flag to indicate we're in the process of restoring admin session
  const isRestoringAdminSession = ref(false)
  // Flag to indicate we're in the process of switching to employee session
  const isSwitchingToEmployee = ref(false)

  // localStorage helper functions for persisting originalAdminSession
  // Using localStorage instead of cookies because the session data is too large (>25KB)
  // localStorage has a much larger limit (typically 5-10MB)
  const setStoredSession = (name, value) => {
    try {
      if (typeof localStorage !== 'undefined') {
        const serialized = JSON.stringify(value)
        localStorage.setItem(name, serialized)
      }
    } catch (error) {
      // If localStorage is full, try to clear old data or use sessionStorage as fallback
      if (error.name === 'QuotaExceededError') {
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem(name, JSON.stringify(value))
          }
        } catch (e) {
          // Failed to save to sessionStorage
        }
      }
    }
  }

  const getStoredSession = (name) => {
    try {
      if (typeof localStorage !== 'undefined') {
        const value = localStorage.getItem(name)
        if (value) {
          return JSON.parse(value)
        }
      }
    } catch (error) {
      // Try sessionStorage as fallback
      try {
        if (typeof sessionStorage !== 'undefined') {
          const value = sessionStorage.getItem(name)
          if (value) {
            return JSON.parse(value)
          }
        }
      } catch (e) {
        // Failed to read from sessionStorage
      }
    }
    return null
  }

  const removeStoredSession = (name) => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(name)
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(name)
      }
    } catch (error) {
      // Failed to remove from storage
    }
  }

  // Restore originalAdminSession from localStorage on store initialization
  // Only restore if user is logged in and not currently an admin (meaning they're viewing as employee)
  const STORAGE_KEY = 'originalAdminSession'
  if (typeof window !== 'undefined') {
    try {
      const storedSession = getStoredSession(STORAGE_KEY)
      if (storedSession && storedSession.username && storedSession.password) {
        // Only restore if we have a valid stored session with required fields
        // We'll validate it later when fetchUser completes
        originalAdminSession.value = storedSession
      } else if (storedSession) {
        // Invalid session data, clear it
        removeStoredSession(STORAGE_KEY)
      }
    } catch (error) {
      // If parsing fails, clear it
      removeStoredSession(STORAGE_KEY)
    }
  }

  // Function to temporarily log in as an employee account
  const switchToUserSession = async (employeeData) => {
    // Set flag to indicate we're switching (prevents fetchUser from clearing session)
    isSwitchingToEmployee.value = true
    try {
      // Validate employee data
      if (!employeeData) {
        isSwitchingToEmployee.value = false
        return {
          success: false,
          message: 'Employee data is required to switch session.',
        }
      }

      // Get username from employee data
      const username = employeeData.username
      const email = employeeData.email

      // For testing: use username with subdomain domain appended
      // Format: username@subdomain (e.g., test@bbspimvc_dev)
      const subdomain = getSubdomain()

      const loginIdentifier = username ? `${username}@${subdomain}` : email

      if (!loginIdentifier) {
        return {
          success: false,
          message: 'Username is required to switch session.',
        }
      }

      // Store the current admin session before switching
      // Only update originalAdminSession if we're currently logged in as admin
      // If we already have an originalAdminSession (from cookie or previous switch), preserve it
      // Check both computed property and direct user value for reliability
      const isCurrentlyAdmin =
        isAdmin.value ||
        user.value?.is_admin == '1' ||
        user.value?.is_admin == 1 ||
        user.value?.role_id === '1' ||
        user.value?.role_id == 1
      const shouldSaveAdminSession = isLoggedIn.value && isCurrentlyAdmin

      if (shouldSaveAdminSession) {
        // Fetch admin username if not available in user object
        let adminUsername = user.value?.username || oLogin.value?.username

        // If username is not available, fetch it from user details
        if (!adminUsername && user.value?.user_id) {
          try {
            const userStore = useUserStore()
            const userRes = await userStore.fetchUserById(user.value.user_id)
            if (userRes.success && userRes.data?.user?.username) {
              adminUsername = userRes.data.user.username
            }
          } catch (error) {}
        }

        // Get stored admin password from sessionStorage or from existing originalAdminSession
        // This handles cases where we're switching away multiple times
        let adminPassword = sessionStorage.getItem('adminPassword') || ''

        // If not in sessionStorage, check if we have it in the existing originalAdminSession
        // (this can happen if we're switching away multiple times)
        if (!adminPassword && originalAdminSession.value?.password) {
          adminPassword = originalAdminSession.value.password
          // Also restore it to sessionStorage for consistency
          sessionStorage.setItem('adminPassword', adminPassword)
        }

        // CRITICAL: Validate that we have a password before saving
        // If password is missing, we cannot restore the session later
        if (!adminPassword || !adminPassword.trim()) {
          console.error(
            '>>switchToUserSession: Admin password not found! Cannot save session for restoration.'
          )
          console.error(
            '>>switchToUserSession: sessionStorage.adminPassword:',
            sessionStorage.getItem('adminPassword') ? 'EXISTS' : 'NOT FOUND'
          )
          console.error(
            '>>switchToUserSession: originalAdminSession.password:',
            originalAdminSession.value?.password ? 'EXISTS' : 'NOT FOUND'
          )

          // Don't proceed without password - user needs to log in again
          isSwitchingToEmployee.value = false
          return {
            success: false,
            message:
              'Cannot switch session: Admin password not available. Please log out and log in again as admin.',
          }
        }

        originalAdminSession.value = {
          user: JSON.parse(JSON.stringify(user.value)),
          oLogin: JSON.parse(JSON.stringify(oLogin.value)),
          isPam: isPam.value,
          userPermittedMenus: JSON.parse(
            JSON.stringify(userPermittedMenus.value)
          ),
          sysRights: JSON.parse(JSON.stringify(sysRights.value)),
          // Store username and password for login restoration
          username: adminUsername,
          password: adminPassword,
        }
        // Persist to localStorage so it survives page refresh
        setStoredSession(STORAGE_KEY, originalAdminSession.value)
      } else if (originalAdminSession.value) {
        // If we're already viewing as employee but have an originalAdminSession,
        // ensure it's saved to localStorage (might have been lost on refresh)
        setStoredSession(STORAGE_KEY, originalAdminSession.value)
      }

      // Attempt to log in as the employee
      // Use username with @subdomain format and set isPam = 1 for permission testing
      // For admin impersonation, we bypass handleLogin validation and call API directly
      let loginResult

      try {
        // Directly call login API for admin impersonation (bypasses password validation in handleLogin)
        // Try with regular login first (isPam: 1) for permission testing
        // If it fails, we can try PAM login as a fallback
        let loginResponse = await loginAction({
          email: loginIdentifier,
          password: '', // Empty password for admin impersonation - backend should handle this
          isPam: 1, // Set is_pam = 1 for permission testing
        })

        // If regular login fails, try PAM login as fallback (may allow passwordless)
        if (
          !loginResponse.success &&
          loginResponse.error?.message?.includes('Invalid credentials')
        ) {
          loginResponse = await loginAction({
            email: loginIdentifier,
            password: '',
            isPam: 1, // Try PAM login which might allow passwordless for testing
          })
        }

        if (loginResponse.success) {
          // IMPORTANT: First, ensure we have the session in localStorage
          // It should already be there from when we saved it before the login attempt
          const storedSession = getStoredSession(STORAGE_KEY)
          if (
            storedSession &&
            storedSession.username &&
            storedSession.password
          ) {
            // Restore it to memory if it's not already there
            if (!originalAdminSession.value) {
              originalAdminSession.value = storedSession
            } else {
              // Ensure it's saved (in case it was modified)
              setStoredSession(STORAGE_KEY, originalAdminSession.value)
            }
          } else if (originalAdminSession.value) {
            // We have it in memory but not in storage, save it
            setStoredSession(STORAGE_KEY, originalAdminSession.value)
          }

          // Fetch user data after successful login
          await fetchUser()

          // CRITICAL: Always restore from localStorage after fetchUser if it's missing
          // fetchUser() might have cleared it during validation
          if (!originalAdminSession.value) {
            const restored = getStoredSession(STORAGE_KEY)
            if (restored && restored.username && restored.password) {
              originalAdminSession.value = restored
            }
          } else {
            // Ensure it's still saved after fetchUser
            setStoredSession(STORAGE_KEY, originalAdminSession.value)
          }

          // Set isPam based on which login method worked
          isPam.value =
            loginResponse.data?.isPam === 1 || loginResponse.data?.is_pam === 1

          // Combine login response data with user data for oLogin
          oLogin.value = {
            ...loginResponse.data,
            user_id: user.value?.user_id,
            ...user.value,
          }

          isFirstLogin.value =
            loginResponse.data.isFirstLogin == 1 ? true : false

          // Start session monitoring after successful login
          updateLastActivity()
          if (!isSessionMonitoringActive()) {
            startSessionMonitoring()
          }

          loginResult = loginResponse
        } else {
          loginResult = loginResponse
        }
      } catch (error) {
        loginResult = {
          success: false,
          error: {
            message:
              error.response?.data?.message ||
              'Sign in failed due to a server error. Please try again.',
          },
        }
      }

      if (loginResult.success) {
        // Load modules after successful login
        await handleModules()

        // Ensure originalAdminSession is saved to localStorage after successful employee login
        // This handles cases where the session was stored but wasn't saved yet
        if (originalAdminSession.value) {
          setStoredSession(STORAGE_KEY, originalAdminSession.value)
        } else {
          // Try to restore from localStorage one more time
          const restored = getStoredSession(STORAGE_KEY)
          if (restored && restored.username && restored.password) {
            originalAdminSession.value = restored
          }
        }

        // Clear the switching flag after successful switch
        isSwitchingToEmployee.value = false

        const employeeName = employeeData.first_name
          ? `${employeeData.first_name} ${employeeData.last_name || ''}`
          : loginIdentifier

        // Check if user has access to Enrollment module (module_category_id: "4")
        // and navigate to that module if available
        const enrollmentModule = userPermittedMenus.value.find(
          (module) => String(module.module_category_id) === '4'
        )

        if (enrollmentModule && enrollmentModule.path) {
          try {
            // Dynamically import router to avoid circular dependencies
            const { default: router } = await import('@/router')
            router.push({ name: enrollmentModule.path })
          } catch (error) {}
        }

        // Dispatch event to notify other components
        window.dispatchEvent(
          new CustomEvent('sessionSwitched', {
            detail: {
              employeeName,
              isAdminSession: false,
            },
          })
        )

        return {
          success: true,
          message: `${employeeName}'s session has been activated.`,
        }
      } else {
        // Clear the switching flag on failure
        isSwitchingToEmployee.value = false

        // Restore original session if login failed
        if (originalAdminSession.value) {
          user.value = originalAdminSession.value.user
          oLogin.value = originalAdminSession.value.oLogin
          isPam.value = originalAdminSession.value.isPam
          originalAdminSession.value = null
          // Clear the storage since we're restoring the original session
          removeStoredSession(STORAGE_KEY)
        }

        return {
          success: false,
          message:
            loginResult.error?.message ||
            'Failed to switch to employee session.',
        }
      }
    } catch (error) {
      // Clear the switching flag on error
      isSwitchingToEmployee.value = false

      // Restore original session on error
      if (originalAdminSession.value) {
        user.value = originalAdminSession.value.user
        oLogin.value = originalAdminSession.value.oLogin
        isPam.value = originalAdminSession.value.isPam
        originalAdminSession.value = null
        // Clear the storage since we're restoring the original session
        removeStoredSession(STORAGE_KEY)
      }

      return {
        success: false,
        message: 'An unexpected error occurred while switching sessions.',
      }
    }
  }

  // Function to restore the original admin session
  const restoreAdminSession = async () => {
    // CRITICAL: First try to restore from localStorage if not in memory
    // This handles page refreshes where originalAdminSession.value might be null
    if (!originalAdminSession.value) {
      const storedSession = getStoredSession(STORAGE_KEY)
      if (storedSession && storedSession.username && storedSession.password) {
        originalAdminSession.value = storedSession
      } else if (storedSession) {
        // Try to restore what we can
        originalAdminSession.value = storedSession
      }
    }

    if (!originalAdminSession.value) {
      console.error(
        '>>restoreAdminSession: No admin session found in memory or localStorage'
      )
      return {
        success: false,
        message: 'No admin session found to restore.',
      }
    }

    try {
      // Get admin username from stored session
      const adminUsername = originalAdminSession.value.username
      if (!adminUsername) {
        console.error(
          '>>restoreAdminSession: Admin username not found in stored session'
        )
        return {
          success: false,
          message: 'Admin username not found in stored session.',
        }
      }

      // Get subdomain from cookies
      const subdomain = getSubdomain()

      const loginIdentifier = `${adminUsername}@${subdomain}`

      // Get admin password from stored session
      let adminPassword = originalAdminSession.value.password || ''

      // Fallback: check sessionStorage if not in originalAdminSession
      // This handles cases where originalAdminSession might have been cleared but password is still in sessionStorage
      if (!adminPassword) {
        adminPassword = sessionStorage.getItem('adminPassword') || ''
        if (adminPassword) {
          // Also update originalAdminSession with the password for consistency
          originalAdminSession.value.password = adminPassword
          // Save it back to localStorage
          setStoredSession(STORAGE_KEY, originalAdminSession.value)
        }
      }

      if (!adminPassword) {
        return {
          success: false,
          message:
            'Admin password not found in stored session. Please log out and log in again as admin.',
        }
      }

      // Use the login endpoint to restore admin session
      // Call loginAction directly to bypass handleLogin validation (similar to employee switch)
      const isPamFlag = originalAdminSession.value.isPam ? 1 : 0
      let loginResponse

      try {
        loginResponse = await loginAction({
          email: loginIdentifier, // Use username@subdomain format for login
          password: adminPassword, // Use stored password for admin restore
          isPam: isPamFlag,
        })
      } catch (error) {
        return {
          success: false,
          message:
            error.response?.data?.message ||
            'Sign in failed due to a server error. Please try again.',
        }
      }

      if (!loginResponse.success) {
        return {
          success: false,
          message:
            loginResponse.error?.message ||
            'Failed to login with admin credentials.',
        }
      }

      // Fetch user data after successful login
      await fetchUser()
      isPam.value = isPamFlag === 1

      // Combine login response data with user data for oLogin
      oLogin.value = {
        ...loginResponse.data,
        user_id: user.value?.user_id,
        ...user.value,
      }

      isFirstLogin.value = loginResponse.data.isFirstLogin == 1 ? true : false

      // Restore password to sessionStorage after successful login for future session switches
      if (adminPassword && adminPassword.trim()) {
        sessionStorage.setItem('adminPassword', adminPassword.trim())
      }

      // Start session monitoring after successful login
      updateLastActivity()
      if (!isSessionMonitoringActive()) {
        startSessionMonitoring()
      }

      // After successful login, fetch modules
      await handleModules()

      // Set flag to indicate we're restoring admin session
      isRestoringAdminSession.value = true

      // Set isUserLoaded to true to prevent router guard from calling fetchUser() again
      isUserLoaded.value = true

      // Clear the restoring flag after a short delay
      setTimeout(() => {
        isRestoringAdminSession.value = false
      }, 1000)

      // Dispatch event to notify other components

      window.dispatchEvent(
        new CustomEvent('sessionSwitched', {
          detail: {
            isAdminSession: true,
          },
        })
      )

      originalAdminSession.value = null
      // Clear the storage since we've successfully restored the session
      removeStoredSession(STORAGE_KEY)

      return {
        success: true,
        message: 'Admin session has been restored.',
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to restore admin session.',
      }
    }
  }

  return {
    user,
    oLogin,
    isPam,
    pamUser,
    userPermittedMenus,
    sysRights,
    isLoggedIn,
    isAdmin,
    isFirstLogin,
    isUserLoaded,
    isFetchUserLoading,
    fetchUser,
    isLoginLoading,
    handleLogin,
    isfetchPamUserLoading,
    handlePamLogin,
    isfetchSysModulesLoading,
    handleModules,
    isRegisterLoading,
    handleRegister,
    isLogoutLoading,
    handleLogout,
    handleSessionExpired,
    hasRight, // 👈 helper
    allowedCategories, // 👈 helper
    allowedSubCategories, // 👈 helper
    getLandingPage, // 👈 helper for role-based redirection
    updateLastActivity, // 👈 session monitoring
    checkSessionValidity, // 👈 session monitoring
    startSessionMonitoring, // 👈 session monitoring
    initializeSessionMonitoring, // 👈 initialize session monitoring
    isSessionMonitoringActive, // 👈 check if monitoring is active
    getSessionMonitoringStatus, // 👈 debug session monitoring
    switchToUserSession, // 👈 switch to employee session for testing
    restoreAdminSession, // 👈 restore original admin session
    originalAdminSession, // 👈 reference to stored admin session
  }
})
