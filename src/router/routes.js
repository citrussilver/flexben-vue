const routes = [
  {
    path: '/',
    component: () => import('@/pages/Dashboard.vue'),
    name: 'root',
    meta: {
      auth: true,
    },
  },
  {
    path: '/dashboard',
    component: () => import('@/pages/Dashboard.vue'),
    name: 'dashboard',
    meta: {
      auth: true,
    },
  },
  {
    path: '/redirect',
    component: () => import('@/pages/auth/RedirectPage.vue'),
    name: 'redirect',
    meta: { requiresRedirectFlag: true },
  },
  {
    path: '/user-management',
    component: () => import('@/pages/UserManagement.vue'),
    name: 'user-management',
    meta: {
      auth: true,
      adminOnly: true,
    },
  },
  {
    path: '/flexben-maintenance',
    component: () => import('@/pages/Maintenance.vue'),
    name: 'flexben-maintenance',
    meta: {
      auth: true,
    },
  },
  {
    path: '/flexben-benefit-forms',
    component: () => import('@/pages/Forms.vue'),
    name: 'flexben-benefit-forms',
    meta: {
      auth: true,
    },
  },
  // {
  //   path: '/flexben-enrollment',
  //   component: () => import('@/pages/EnrollmentForms.vue'),
  //   name: 'flexben-enrollment',
  //   meta: {
  //     auth: true,
  //   },
  // },
  {
    path: '/reports',
    component: () => import('@/pages/Reports.vue'),
    name: 'reports',
    meta: {
      auth: true,
    },
  },
  {
    path: '/flexben-employee-enrollment',
    component: () =>
      import('@/pages/EmployeePages/EmployeeEnrollmentForms.vue'),
    name: 'flexben-employee-enrollment',
    meta: {
      auth: true,
    },
  },
  {
    path: '/role-management',
    component: () => import('@/pages/RoleManagement.vue'),
    name: 'role-management',
    meta: {
      auth: true,
      adminOnly: true,
    },
  },
  {
    path: '/signin',
    component: () => import('@/pages/auth/SignInPage.vue'),
    name: 'signin',
    meta: {
      guest: true,
    },
  },
  {
    path: '/register',
    component: () => import('@/pages/auth/RegisterPage.vue'),
    name: 'register',
    meta: {
      guest: true,
    },
  },
  // Pam Special routes
  {
    path: '/pam-redirect',
    component: () => import('@/pages/auth/PamRedirect.vue'),
    name: 'pam-redirect',
    meta: { requirePamObject: true },
  },
  {
    path: '/pam-signin',
    component: () => import('@/pages/auth/PamSignIn.vue'),
    name: 'pam-signin',
    meta: { requirePamUser: true },
  },
  {
    path: '/reset-password',
    component: () => import('@/pages/ResetPasswordPage.vue'),
    name: 'reset-password',
    meta: {
      guest: true,
    },
  },
  {
    path: '/fgpass-redir',
    component: () => import('@/pages/ForgotPassRedirect.vue'),
    name: 'fgpass-redir',
    meta: { requireResetLinkToken: true },
  },
  {
    path: '/reset-link-expired',
    component: () => import('@/pages/errors/ResetPasswordLinkExpired.vue'),
    name: 'reset-link-expired',
  },
  {
    path: '/change-password/:subdomain/:token',
    component: () => import('@/pages/ChangePassword/ChangePasswordPage.vue'),
    name: 'change-password',
    meta: {
      requiresPasswordResetFlow: true,
    },
  },
  {
    path: '/:notFound(.*)',
    name: 'error.404',
    component: () => import('@/pages/errors/NotFoundErrorPage.vue'),
  },
]

export default routes
