import { createRouter, createWebHistory } from 'vue-router'
import routes from './routes'
import { useAuthStore } from '@/stores/authStore.js'

const router = createRouter({
  routes,
  history: createWebHistory(),
})

router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore()

  // STEP 1: Ensure the user's session status is known before making ANY routing decisions.
  if (!auth.isUserLoaded) {
    await auth.fetchUser()
  }

  // STEP 1.5: Check session validity for authenticated users
  if (auth.isLoggedIn && !auth.checkSessionValidity()) {
    return next({
      name: 'signin',
      query: { sessionExpired: 'true', redirect: to.fullPath },
    })
  }

  // STEP 2: Now that authentication state is resolved, run the guards.
  const requiresAuth = to.meta.auth
  const isGuestRoute = to.meta.guest

  // Guard for authenticated pages
  if (requiresAuth && !auth.isLoggedIn) {
    if (to.name !== 'signin') {
      return next({
        name: 'signin',
        query: { redirect: to.fullPath },
      })
    }
  }

  // Guard for guest-only pages
  if (isGuestRoute && auth.isLoggedIn) {
    const landingPage = auth.getLandingPage()
    return next(landingPage)
  }

  if (to.meta.requireResetLinkToken) {
    if (to.query.subdomain && to.query.token) {
      return next()
    } else {
      return next({ name: 'signin' })
    }
  }

  if (to.meta.requiresPasswordResetFlow) {
    const canAccess = sessionStorage.getItem('canAccessChangePassword')
    if (canAccess === 'true') {
      sessionStorage.removeItem('canAccessChangePassword')
      return next()
    } else {
      return next({ name: 'signin' })
    }
  }

  if (
    to.meta.requirePamObject &&
    !to.query.employee_number &&
    !to.query.subdomain
  ) {
    const landingPage = auth.getLandingPage()
    return next(landingPage)
  }

  if (to.meta.requirePamUser && auth.pamUser === null) {
    return next({
      name: 'pam-redirect',
      query: { employee_number: to.query.employee_number },
    })
  }

  // Handle role-based redirection for root path
  if (to.path === '/' && auth.isLoggedIn) {
    const landingPage = auth.getLandingPage()
    return next(landingPage)
  }

  // Guard for admin-only pages
  if (to.meta.adminOnly && auth.isLoggedIn && !auth.isAdmin) {
    return next({ name: 'flexben-benefit-forms' })
  }

  // If no guards have redirected, proceed.
  return next()
})

export default router
