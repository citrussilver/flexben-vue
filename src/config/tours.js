/**
 * User Guide Tours Configuration
 *
 * Define all your application tours here.
 * Each tour should have a unique ID and an array of steps.
 */

/**
 * Dashboard Tour
 * Guides users through the main dashboard features
 */
export const dashboardTour = {
  id: 'dashboard-tour',
  steps: [
    {
      target: null, // No specific target - will center the tooltip
      title: 'Welcome to FlexBen Dashboard!',
      content:
        'This is your main dashboard where you can view all enrollment statistics, employee data, and benefit information at a glance.',
      placement: 'center',
    },
    {
      target: '.enrollment-status-card',
      title: 'FlexBen Enrollment Status',
      content:
        'This card shows the current enrollment status, period dates, year, and current date/time. You can see if enrollment is open or closed and the filing period details.',
      placement: 'bottom',
    },
    {
      target: '.stats-card-enrolled',
      title: 'Enrolled',
      content:
        'This card shows the total number of employees who have enrolled in the FlexBen program. Click on it to see detailed enrollment information.',
      placement: 'bottom',
      autoClick: true,
    },
    {
      target: '.dashboard-table-container',
      title: 'Enrolled Employees Details',
      content:
        'This table shows the detailed information for enrolled employees. You can see all the data, search, and navigate through the results.',
      placement: 'top',
    },
    {
      target: '.stats-card-categories',
      title: 'Not Enrolled',
      content:
        'This card shows the total number of employees who have not enrolled in the FlexBen program. Click to see detailed Employee Enrollment by Category breakdown showing both Enrolled and Not Enrolled statistics.',
      placement: 'bottom',
      autoClick: true,
    },
    {
      target: '.dashboard-table-container',
      title: 'FlexBen Categories Details',
      content:
        'This table shows the FlexBen categories with enrollment breakdown. You can see which categories are most popular among employees.',
      placement: 'top',
      autoAdvance: true,
    },
    {
      target: '.stats-card-active',
      title: 'Active',
      content:
        'Total number of active employees in the system. Click to see the complete list of active employees.',
      placement: 'bottom',
      autoClick: true,
    },
    {
      target: '.dashboard-table-container',
      title: 'Active Employees Details',
      content:
        'This table shows the complete list of active employees with their enrollment status and other details.',
      placement: 'top',
    },
    {
      target: '.stats-card-benefits',
      title: 'Benefits',
      content:
        'Shows all FlexBen benefits available in the system. Click to view detailed benefit information and enrollment numbers.',
      placement: 'bottom',
      autoClick: true,
    },
    {
      target: '.dashboard-table-container',
      title: 'FlexBen Benefits Details',
      content:
        'This table shows all available FlexBen benefits with enrollment numbers and detailed information.',
      placement: 'top',
    },
    {
      target: '.enrollment-rate-widget',
      title: 'Enrollment Rate',
      content:
        'This widget shows the current enrollment rate percentage and progress. It displays how many employees have enrolled out of the total eligible employees.',
      placement: 'left',
    },
    {
      target: '.dependents-chart',
      title: 'Dependents Information',
      content:
        'View statistics about employees with and without dependents enrolled in the benefit plans.',
      placement: 'top',
    },
    {
      target: '.marital-status-chart',
      title: 'Marital Status Distribution',
      content:
        'Breakdown of employees by marital status, which can help with benefit planning and analysis.',
      placement: 'top',
    },
    {
      target: '.flexben-categories-summary',
      title: 'FlexBen Categories Summary',
      content:
        'View the breakdown of FlexBen benefit categories with enrollment statistics. This shows which categories are most popular among employees.',
      placement: 'top',
    },
    {
      target: '.quick-stats-chart',
      title: 'Quick Stats',
      content:
        'Overview of key statistics including total employees, enrollment rates, and benefit distribution at a glance.',
      placement: 'top',
    },
  ],
}

/**
 * Sidebar Navigation Tour
 * Helps users understand the navigation menu
 */
export const sidebarTour = {
  id: 'sidebar-tour',
  steps: [
    {
      target: '#logo-sidebar',
      title: 'Navigation Menu',
      content:
        'Use this sidebar to navigate between different sections of the application. Each menu item takes you to a different page.',
      placement: 'right',
    },
    {
      target: '[data-menu="dashboard"]',
      title: 'Dashboard',
      content:
        'Click here to return to the main dashboard anytime. This is your home page with all key statistics.',
      placement: 'right',
    },
    {
      target: '[data-menu="user-management"]',
      title: 'User Management',
      content:
        'Manage all users in the system. Add, edit, or deactivate user accounts and assign roles.',
      placement: 'right',
    },
    {
      target: '[data-menu="role-management"]',
      title: 'Role Management',
      content:
        'Configure user roles and permissions. Control what different types of users can access.',
      placement: 'right',
    },
    {
      target: '[data-menu="forms"]',
      title: 'Forms & Configuration',
      content:
        'Access various configuration forms for benefits, categories, policies, and other system settings.',
      placement: 'right',
    },
  ],
}

/**
 * User Menu Tour
 * Explains the user menu options
 */
export const userMenuTour = {
  id: 'user-menu-tour',
  steps: [
    {
      target: '[data-user-menu]',
      title: 'User Menu',
      content:
        'Click here to access your profile settings, change password, and logout options.',
      placement: 'left',
    },
  ],
}

/**
 * Employee Enrollment Tour
 * Guides through the benefit enrollment process
 */
export const enrollmentTour = {
  id: 'enrollment-tour',
  steps: [
    {
      target: '.enrollment-form',
      title: 'Benefit Enrollment Form',
      content:
        'Use this form to enroll in benefit programs. Fill in all required information carefully.',
      placement: 'top',
    },
    {
      target: '.civil-status-section',
      title: 'Civil Status',
      content:
        'Select your current civil status. This affects your benefit eligibility and dependent coverage.',
      placement: 'right',
    },
    {
      target: '.coverage-type-section',
      title: 'Coverage Type',
      content:
        'Choose between Individual, Employee + Spouse, Employee + Children, or Family coverage based on your needs.',
      placement: 'right',
    },
    {
      target: '.dependents-section',
      title: 'Dependents',
      content:
        'Add your dependents here. Make sure to provide accurate information for each dependent.',
      placement: 'right',
    },
    {
      target: '.benefits-selection',
      title: 'Select Benefits',
      content:
        'Browse and select the benefits you want to enroll in. Keep track of your available points.',
      placement: 'top',
    },
    {
      target: '.points-indicator',
      title: 'Available Points',
      content:
        "Monitor your remaining FlexBen points. Make sure you don't exceed your allocation.",
      placement: 'left',
    },
  ],
}

/**
 * Reports Tour
 * Explains the reports and analytics features
 */
export const reportsTour = {
  id: 'reports-tour',
  steps: [
    {
      target: '.reports-filters',
      title: 'Report Filters',
      content:
        'Use these filters to customize your reports. Filter by year, benefit type, department, and more.',
      placement: 'bottom',
    },
    {
      target: '.reports-table',
      title: 'Report Data',
      content:
        'View detailed report data in this table. You can sort, search, and export the data.',
      placement: 'top',
    },
    {
      target: '.export-button',
      title: 'Export Reports',
      content:
        'Export your reports to Excel or PDF format for offline analysis and sharing.',
      placement: 'left',
    },
  ],
}

/**
 * User Information Tour
 * Guides users through the User Information management features
 */
export const userInformationTour = {
  id: 'user-information-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to User Information Management!',
      content:
        'This section allows you to manage all user accounts in the FlexBen system. You can add, edit, view, and sync users with PATHS.',
      placement: 'center',
    },
    {
      target: '.user-info-search',
      title: 'Search Users',
      content:
        'Use this search box to quickly find users by name, employee number, or username. Results update in real-time as you type.',
      placement: 'bottom',
    },
    {
      target: '.user-info-sort-dropdown',
      title: 'Sort Options',
      content:
        'Click here to sort the user list by different columns like name, employee number, or status. Choose ascending or descending order.',
      placement: 'bottom',
    },
    {
      target: '.user-info-add-button',
      title: 'Add New User',
      content:
        'Click this button to manually add a new user to the system. Fill in all required information including personal and employment details.',
      placement: 'left',
    },
    {
      target: '.user-info-import-button',
      title: 'Import Users',
      content:
        'Use this feature to import multiple users at once from an Excel file. Download the template first, then upload your completed file.',
      placement: 'left',
    },
    {
      target: '.user-info-sync-button',
      title: 'Sync with PATHS',
      content:
        'Synchronize user data with the PATHS system. This updates employee information automatically and keeps data consistent.',
      placement: 'left',
    },
    {
      target: '.user-info-table table',
      title: 'User Information Table',
      content:
        'View all users in the system with their employee number, username, full name, and active status. Click on any row to view, edit, or delete.',
      placement: 'top',
    },
    {
      target: '.user-info-table table thead th:last-child',
      title: 'User Actions',
      content:
        'Each row has action buttons: View (eye icon) to see full details, Edit (pencil) to modify information, and Delete (trash) to remove the user.',
      placement: 'left',
    },
    {
      target: '.user-info-table nav',
      title: 'Pagination Controls',
      content:
        'Navigate through pages if you have many users. You can also change how many users are displayed per page using the dropdown.',
      placement: 'top',
    },
  ],
}

/**
 * User Roles Tour
 * Guides users through the User Roles management features
 */
export const userRolesTour = {
  id: 'user-roles-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to User Roles Management!',
      content:
        'User roles define what permissions and access levels users have in the system. You can create custom roles with specific rights and permissions.',
      placement: 'center',
    },
    {
      target: '.user-roles-search',
      title: 'Search Roles',
      content:
        'Search for specific roles by name or description. This helps you quickly find the role you need to edit or review.',
      placement: 'bottom',
    },
    {
      target: '.user-roles-sort-dropdown',
      title: 'Sort Roles',
      content:
        'Sort roles by name, description, or status. This helps organize and manage your roles more efficiently.',
      placement: 'bottom',
    },
    {
      target: '.user-roles-add-button',
      title: 'Add New Role',
      content:
        'Create a new user role with custom permissions. You can specify which modules and features this role can access in the system.',
      placement: 'left',
    },
    {
      target: '.user-roles-table table',
      title: 'Roles Table',
      content:
        'View all configured roles with their names, descriptions, and active status. Each role can be assigned to user groups.',
      placement: 'top',
    },
    {
      target: '.user-roles-table table thead th:last-child',
      title: 'Role Actions',
      content:
        'Edit existing roles to modify permissions or delete roles that are no longer needed. Be careful - deleting a role affects all users assigned to it.',
      placement: 'left',
    },
  ],
}

/**
 * User Groups Tour
 * Guides users through the User Groups management features
 */
export const userGroupsTour = {
  id: 'user-groups-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to User Groups Management!',
      content:
        'User groups help organize users by department, team, or function. Assign roles to groups to manage permissions efficiently.',
      placement: 'center',
    },
    {
      target: '.user-groups-search',
      title: 'Search Groups',
      content:
        'Search for user groups by name. Quickly locate specific groups to view members or modify settings.',
      placement: 'bottom',
    },
    {
      target: '.user-groups-sort-dropdown',
      title: 'Sort Groups',
      content:
        'Sort groups by name or status. Keep your groups organized for easier management.',
      placement: 'bottom',
    },
    {
      target: '.user-groups-add-button',
      title: 'Add New Group',
      content:
        'Create a new user group. Assign a role to the group and add members. You can also set a default group for new users.',
      placement: 'left',
    },
    {
      target: '.user-groups-table table',
      title: 'Groups Table',
      content:
        'View all user groups with their assigned roles and active status. Default groups are specially marked with a badge.',
      placement: 'top',
    },
    {
      target: '.user-groups-table table thead th:last-child',
      title: 'Group Actions',
      content:
        'Edit groups to change names, roles, or members. Delete groups that are no longer needed. Groups with active members cannot be deleted.',
      placement: 'left',
    },
  ],
}

/**
 * Other Settings Tour
 * Guides users through the authentication and security settings
 */
export const otherSettingsTour = {
  id: 'other-settings-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Other Settings!',
      content:
        'Configure authentication methods, password policies, and security settings for the FlexBen system.',
      placement: 'center',
    },
    {
      target: '.setting-paths-login',
      title: 'PATHS Sign-In',
      content:
        'Enable or disable PATHS authentication. When enabled, users can log in using their PATHS credentials for single sign-on.',
      placement: 'bottom',
    },
    {
      target: '.setting-password-management',
      title: 'Manage Passwords',
      content:
        'Configure password policies including expiration periods and format requirements to ensure strong, secure passwords.',
      placement: 'bottom',
    },
    {
      target: '.setting-password-expiration',
      title: 'Password Expiration',
      content:
        'Set how often users must update their passwords. Default is 30 days. Click the link to customize this period.',
      placement: 'right',
    },
    {
      target: '.setting-password-format',
      title: 'Password Format Rules',
      content:
        'Define password complexity requirements like minimum length, uppercase letters, numbers, and special characters.',
      placement: 'right',
    },
    {
      target: '.setting-login-attempts',
      title: 'Login Attempt Limits',
      content:
        'Configure how many failed login attempts are allowed before an account is locked. This protects against brute force attacks.',
      placement: 'bottom',
    },
    {
      target: '.setting-forgot-password',
      title: 'Forgot Password',
      content:
        'Enable or disable the forgot password feature. When enabled, users can reset their passwords via email verification.',
      placement: 'bottom',
    },
    {
      target: '.setting-reset-forms',
      title: 'Allow Reset Forms',
      content:
        'Let employees submit reset request forms for their FlexBen enrollment. This is useful when corrections are needed.',
      placement: 'bottom',
    },
    {
      target: '.setting-buttons',
      title: 'Save Your Changes',
      content:
        'Use "Restore Default Settings" to reset all options to defaults, or "Apply Changes" to save your current configuration.',
      placement: 'top',
    },
  ],
}

/**
 * FlexBen Category Tour
 * Guides users through the FlexBen Category management features
 */
export const flexbenCategoryTour = {
  id: 'flexben-category-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to FlexBen Category Management!',
      content:
        'This section allows you to manage FlexBen categories. You can add, edit, and configure different benefit categories for employee enrollment.',
      placement: 'center',
    },
    {
      target: '.flexben-category-search',
      title: 'Search Categories',
      content:
        'Use this search box to quickly find specific FlexBen categories by name or description.',
      placement: 'bottom',
    },
    {
      target: '.flexben-category-sort-dropdown',
      title: 'Sort Categories',
      content:
        'Sort categories by name, description, or status to organize your view.',
      placement: 'bottom',
    },
    {
      target: '.flexben-category-add-button',
      title: 'Add New Category',
      content:
        'Create a new FlexBen category. Define the category name, description, and configuration settings.',
      placement: 'left',
    },
    {
      target: '.flexben-category-table table',
      title: 'Categories Table',
      content:
        'View all FlexBen categories with their details. Each category can be edited or deleted as needed.',
      placement: 'top',
    },
    {
      target: '.flexben-category-table table thead th:last-child',
      title: 'Category Actions',
      content:
        'Edit existing categories to modify settings or delete categories that are no longer needed.',
      placement: 'left',
    },
  ],
}

/**
 * Benefits Groups Tour
 * Guides users through the Benefits Groups management features
 */
export const benefitsGroupsTour = {
  id: 'benefits-groups-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Benefits Groups Management!',
      content:
        'Manage benefit groups that organize related benefits together. This helps employees understand which benefits belong to the same category and ensures proper benefit administration.',
      placement: 'center',
    },
    {
      target: '.benefits-groups-search',
      title: 'Search Groups',
      content:
        'Search for specific benefit groups by Benefits Code or Benefits Name. Use this to quickly find existing groups when managing multiple benefit configurations.',
      placement: 'bottom',
    },
    {
      target: '.benefits-groups-sort-dropdown',
      title: 'Sort Groups',
      content:
        'Sort benefit groups by Benefits Code, Benefits Name, or Status. This helps organize your view when managing many benefit groups.',
      placement: 'bottom',
    },
    {
      target: '.benefits-groups-add-button',
      title: 'Add New Benefit Group',
      content:
        'Create a comprehensive benefit group with detailed configuration. This opens a modal with multiple sections: Basic Info, Allowance Settings, Dependent Requirements, Job Categories, and Benefit Categories.',
      placement: 'left',
      autoClick: true,
    },
    {
      target: '.benefits-groups-modal',
      title: 'Add New Benefit Group Modal - Overview',
      content:
        'The Add New Benefit Group modal is a comprehensive form with 6 main sections: Basic Information, Allowance Configuration, Dependent Requirements, Job Position Categories, Benefit Group Categories, and Allowed Relationships.',
      placement: 'center',
    },
    {
      target: '.benefits-groups-basic-info',
      title: 'Basic Information Section',
      content:
        'Enter the Benefit Code (unique identifier) and Benefit Name (display name). These are required fields that identify the benefit group throughout the system.',
      placement: 'bottom',
    },
    {
      target: '.benefits-groups-allowance-config',
      title: 'Allowance Configuration',
      content:
        'Configure three key settings: Allowance Type (Cash/Non-Cash), Required Dependent (Yes/No), and Benefit Type. Cash allowances show different benefit categories than non-cash ones.',
      placement: 'bottom',
    },
    {
      target: '.benefits-groups-dependent-form-settings',
      title: 'Dependent Type, Form Placement & Activation',
      content:
        'If dependents are required, select Dependent Type (Primary/Secondary). Form Placement determines the order this benefit appears in enrollment forms (auto-calculated). Toggle to activate/deactivate the benefit group.',
      placement: 'bottom',
    },
    {
      target: '.benefits-groups-job-categories .grid',
      title: 'Job Position Categories',
      content:
        'Select which job position categories this benefit group applies to. Employees in selected categories will see this benefit during enrollment. Multiple categories can be selected.',
      placement: 'top',
      autoAdvance: true,
    },
    {
      target: '.benefits-groups-benefit-categories',
      title: 'Benefit Group Categories',
      content:
        'For Cash Allowances: Choose Clothing Allowance, Life Insurance, Meal Allowance, or Accident Insurance. For Non-Cash: Select HMO Employee coverage. Only one can be selected per group.',
      placement: 'top',
    },
    {
      target: '.benefits-groups-modal button[type="button"]',
      title: 'Close Modal',
      content:
        'Click the X button to close the modal and return to the Benefits Groups table.',
      placement: 'left',
      autoClick: true,
    },
    {
      target: '.benefits-groups-table table',
      title: 'Benefits Groups Table',
      content:
        'View all benefit groups with their Benefits Code, Benefits Name, and Status. Each group represents a complete benefit package that employees can enroll in.',
      placement: 'top',
    },
    {
      target: '.benefits-groups-table table thead th:last-child',
      title: 'Group Actions',
      content:
        'Edit existing benefit groups to modify their configuration or delete groups that are no longer needed. Changes affect employee enrollment options.',
      placement: 'left',
    },
  ],
}

/**
 * Civil Status Tour
 * Guides users through the Civil Status management features
 */
export const civilStatusTour = {
  id: 'civil-status-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Civil Status Management!',
      content:
        'Manage civil status options for employees. This affects benefit eligibility and dependent coverage options.',
      placement: 'center',
    },
    {
      target: '.civil-status-search',
      title: 'Search Civil Status',
      content: 'Search for specific civil status options by name.',
      placement: 'bottom',
    },
    {
      target: '.civil-status-sort-dropdown',
      title: 'Sort Options',
      content: 'Sort civil status options alphabetically or by status.',
      placement: 'bottom',
    },
    {
      target: '.civil-status-add-button',
      title: 'Add New Status',
      content:
        'Add new civil status options like Single, Married, Divorced, etc.',
      placement: 'left',
    },
    {
      target: '.civil-status-table table',
      title: 'Civil Status Table',
      content:
        'View all available civil status options with their descriptions and active status.',
      placement: 'top',
    },
    {
      target: '.civil-status-table table thead th:last-child',
      title: 'Status Actions',
      content:
        'Edit civil status options or deactivate those no longer in use.',
      placement: 'left',
    },
  ],
}

/**
 * Dependent Relationship Tour
 * Guides users through the Dependent Relationship management features
 */
export const dependentRelationshipTour = {
  id: 'dependent-relationship-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Dependent Relationship Management!',
      content:
        'Define the types of relationships employees can have with their dependents (Spouse, Child, Parent, etc.).',
      placement: 'center',
    },
    {
      target: '.dependent-relationship-search',
      title: 'Search Relationships',
      content: 'Search for specific dependent relationship types.',
      placement: 'bottom',
    },
    {
      target: '.dependent-relationship-sort-dropdown',
      title: 'Sort Relationships',
      content: 'Sort relationship types for easier management.',
      placement: 'bottom',
    },
    {
      target: '.dependent-relationship-add-button',
      title: 'Add New Relationship',
      content:
        'Add new dependent relationship types like Spouse, Child, Parent, Sibling, etc.',
      placement: 'left',
    },
    {
      target: '.dependent-relationship-table table',
      title: 'Relationships Table',
      content:
        'View all dependent relationship types with their descriptions and eligibility rules.',
      placement: 'top',
    },
    {
      target: '.dependent-relationship-table table thead th:last-child',
      title: 'Relationship Actions',
      content:
        'Edit relationship types or modify their eligibility requirements.',
      placement: 'left',
    },
  ],
}

/**
 * FlexBen Policy Tour
 * Guides users through the FlexBen Policy management features
 */
export const flexbenPolicyTour = {
  id: 'flexben-policy-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to FlexBen Policy Management!',
      content:
        'Configure FlexBen policies and rules that govern how benefits are administered and calculated.',
      placement: 'center',
    },
    {
      target: '.flexben-policy-search',
      title: 'Search Policies',
      content: 'Search for specific FlexBen policies by name or description.',
      placement: 'bottom',
    },
    {
      target: '.flexben-policy-sort-dropdown',
      title: 'Sort Policies',
      content: 'Sort policies by name, effective date, or status.',
      placement: 'bottom',
    },
    {
      target: '.flexben-policy-add-button',
      title: 'Add New Policy',
      content:
        'Create new FlexBen policies. Define rules, limits, and conditions for benefit administration.',
      placement: 'left',
    },
    {
      target: '.flexben-policy-table table',
      title: 'Policies Table',
      content:
        'View all FlexBen policies with their effective dates, rules, and current status.',
      placement: 'top',
    },
    {
      target: '.flexben-policy-table table thead th:last-child',
      title: 'Policy Actions',
      content: 'Edit policies to modify rules or deactivate outdated policies.',
      placement: 'left',
    },
  ],
}

/**
 * Benefits Enrollment Form Tour
 * Guides employees through the Benefits Enrollment Form features
 */
export const benefitsEnrollmentFormTour = {
  id: 'benefits-enrollment-form-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Your Benefits Enrollment Form!',
      content:
        'This is your personal benefits enrollment form where you can select and customize your flexible benefits for the year. You can choose from cash allowances and medical benefits based on your available Flex Points.',
      placement: 'center',
    },
    {
      target: '.enrollment-status-bar',
      title: 'Enrollment Status and Period',
      content:
        'This status bar shows important enrollment information: enrollment status (Open/Closed), period start date, current year, date, and time. This helps you stay informed about the active enrollment window and deadlines.',
      placement: 'bottom',
    },
    {
      target: '.personnel-information',
      title: 'Your Personnel Information',
      content:
        'This section shows your personal details including employee number, name, gender, civil status, cost center, and coverage type. You can update your civil status and coverage type if needed.',
      placement: 'bottom',
    },
    {
      target: '.flex-points-summary',
      title: 'Your Flex Points Summary',
      content:
        'Track your Flex Points allocation here. You can see your total available points, used points, unused points, and any excess points that may require salary deduction.',
      placement: 'bottom',
    },
    {
      target: '.benefit-tabs',
      title: 'Benefit Categories',
      content:
        'You have two main benefit categories to choose from: Cash Allowances and Medical Benefits. Click on each tab to explore your options. You can mix and match benefits from both categories based on your needs and available Flex Points.',
      placement: 'bottom',
    },
    {
      target: '.cash-allowances-section',
      title: 'Cash Allowances - Flexible Spending',
      content:
        'Cash Allowances give you flexibility in how you spend your benefits. Choose from: Christmas Gift, Clothing Allowance, Laundry Allowance, Medical/Optical/Dental Allowance, and Rice Subsidy. Each allowance offers different point values - select the amount that works best for your budget. You can choose multiple allowances or skip some entirely.',
      placement: 'top',
    },
    {
      target: '.medical-benefits-tab',
      title: 'Switch to Medical Benefits',
      content:
        "Now let's explore the Medical Benefits tab. Click here to switch to medical coverage options.",
      placement: 'bottom',
      autoClick: true,
    },
    {
      target: '.medical-benefits-section',
      title: 'Medical Benefits - Health Coverage',
      content:
        'Medical Benefits provide essential health coverage for you and your family. You MUST select an HMO Employee plan (required). If you have dependents, you can also choose Primary Dependent and Secondary Dependent coverage. Remember: if you select dependent benefits, you must add family members who will be covered. Each benefit shows different coverage levels and point costs.',
      placement: 'top',
    },
    {
      target: '.save-draft-button',
      title: 'Save as Draft',
      content:
        'Save your current selections as a draft so you can continue working on your enrollment later. Your progress will be saved and you can return to complete it.',
      placement: 'left',
    },
    {
      target: '.submit-button',
      title: 'Submit Your Enrollment',
      content:
        "When you're ready, submit your enrollment form. Make sure you've selected an HMO plan and added dependents if you chose dependent coverage. You'll see a summary before final submission.",
      placement: 'left',
    },
    {
      target: null,
      title: 'Congratulations! 🎉',
      content:
        'Once you submit your enrollment form, you\'re officially enrolled in your selected benefits! Your choices will be reviewed and processed by HR. You can view your enrollment status anytime in the "History" tab. Remember, you can save as draft and come back later if you need more time to decide. Good luck with your benefits selection!',
      placement: 'center',
    },
  ],
}

/**
 * Dependents Tour
 * Guides users through the Dependents management features
 */
export const dependentsTour = {
  id: 'dependents-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Dependents Records!',
      content:
        'Manage your dependents for benefit enrollment. Add family members who will be covered under your benefits.',
      placement: 'center',
    },
    {
      target: '.dependents-search',
      title: 'Search Dependents',
      content: 'Search for specific dependents by name or relationship type.',
      placement: 'bottom',
    },
    {
      target: '.dependents-year-filter',
      title: 'Filter by Year',
      content:
        'Select a specific year to view dependents enrolled during that period. This helps you track enrollment history and see which dependents were added in different years.',
      placement: 'bottom',
    },
    {
      target: '.dependents-add-button',
      title: 'Update / Add Dependent',
      content:
        'Update existing or add new dependents to your enrollment. Include your spouse, children, or other eligible family members who will be covered under your benefits.',
      placement: 'left',
    },
    {
      target: '.dependents-table',
      title: 'Dependents List',
      content:
        'View all your enrolled dependents with their details and benefit coverage status.',
      placement: 'top',
    },
  ],
}

/**
 * Default Points Tour
 * Guides users through the Default Points management features
 */
export const defaultPointsTour = {
  id: 'default-points-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Default Points Management!',
      content:
        'Manage default points for various allowance types. Configure point values for Christmas Gift, Clothing Allowance, Laundry Allowance, Medical Allowance, and Rice Subsidy.',
      placement: 'center',
    },
    {
      target: '.default-points-rate-dropdown',
      title: 'Rate Selection',
      content:
        'Select between Default Points or Life Insurance rate to view different point configurations.',
      placement: 'bottom',
    },
    {
      target: '.default-points-category-dropdown',
      title: 'FlexBen Category',
      content:
        'Choose the FlexBen category to filter allowances by job position (Managerial, Non-Managerial, etc.).',
      placement: 'bottom',
    },
    {
      target: '.default-points-search',
      title: 'Search Allowances',
      content:
        'Search for specific allowances by name or type to quickly find what you need.',
      placement: 'bottom',
    },
    {
      target: '.default-points-table',
      title: 'Default Points Table',
      content:
        'View all allowances with their current Amount and Points values. Edit individual allowances to update their point values.',
      placement: 'top',
    },
    {
      target: '.default-points-table table thead th:last-child',
      title: 'Allowance Actions',
      content:
        'Edit allowance amounts and points, or manage allowance configurations for different categories.',
      placement: 'left',
    },
  ],
}

/**
 * FlexBen Years Tour
 * Guides users through the FlexBen Years management features
 */
export const flexbenYearsTour = {
  id: 'flexben-years-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to FlexBen Years Management!',
      content:
        'Manage FlexBen years and their configurations. Set up different years for benefit administration and enrollment periods.',
      placement: 'center',
    },
    {
      target: '.flexben-years-search',
      title: 'Search Years',
      content: 'Search for specific FlexBen years by year number or status.',
      placement: 'bottom',
    },
    {
      target: '.flexben-years-add-button',
      title: 'Add New Year',
      content:
        'Create a new FlexBen year with specific configurations and settings.',
      placement: 'left',
    },
    {
      target: '.flexben-years-table',
      title: 'Years Table',
      content:
        'View all FlexBen years with their configurations, status, and enrollment periods.',
      placement: 'top',
    },
    {
      target: '.flexben-years-table table thead th:last-child',
      title: 'Year Actions',
      content:
        'Edit year configurations, activate/deactivate years, or manage year-specific settings.',
      placement: 'left',
    },
  ],
}

/**
 * Uploading of Points Tour
 * Guides users through the Points Upload features
 */
export const uploadingOfPointsTour = {
  id: 'uploading-of-points-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Points Upload!',
      content:
        'Upload and manage points data for employees. Import point allocations from external sources or bulk update point values.',
      placement: 'center',
    },
    {
      target: '.uploading-points-import',
      title: 'Import Points File',
      content:
        'Upload a file containing points data to bulk update employee point allocations.',
      placement: 'left',
    },
    {
      target: '.uploading-points-search',
      title: 'Search Points',
      content:
        'Search for specific employee points or filter by department, category, or point value.',
      placement: 'bottom',
    },
    {
      target: '.uploading-points-table',
      title: 'Points Upload Table',
      content:
        'View uploaded points data with employee details, point allocations, and upload status.',
      placement: 'top',
    },
    {
      target: '.uploading-points-table table thead th:last-child',
      title: 'Points Actions',
      content:
        'Edit individual point allocations, approve uploads, or manage point upload history.',
      placement: 'left',
    },
  ],
}

/**
 * Enrolled Dependents Tour
 * Guides users through the Enrolled Dependents management features
 */
export const enrolledDependentsTour = {
  id: 'enrolled-dependents-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Enrolled Dependents!',
      content:
        'View and manage all enrolled dependents across the organization. Track dependent enrollments and their benefit coverage.',
      placement: 'center',
    },
    {
      target: '.enrolled-dependents-search',
      title: 'Search Dependents',
      content:
        'Search for specific dependents by name, employee, or relationship type.',
      placement: 'bottom',
    },
    {
      target: '.enrolled-dependents-filters',
      title: 'Filter Dependents',
      content:
        'Filter dependents by enrollment status, relationship type, or benefit coverage.',
      placement: 'bottom',
    },
    {
      target: '.enrolled-dependents-table',
      title: 'Enrolled Dependents Table',
      content:
        'View all enrolled dependents with their details, coverage status, and enrollment information.',
      placement: 'top',
    },
    {
      target: '.enrolled-dependents-table table thead th:last-child',
      title: 'Dependent Actions',
      content:
        'View dependent details, edit enrollment information, or manage dependent coverage.',
      placement: 'left',
    },
  ],
}

/**
 * Enrolled Employees Tour
 * Guides users through the Enrolled Employees management features
 */
export const enrolledEmployeesTour = {
  id: 'enrolled-employees-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to Enrolled Employees!',
      content:
        'View and manage all enrolled employees and their benefit selections. Track employee enrollments and benefit allocations.',
      placement: 'center',
    },
    {
      target: '.enrolled-employees-search',
      title: 'Search Employees',
      content:
        'Search for specific employees by name, employee ID, or department.',
      placement: 'bottom',
    },
    {
      target: '.enrolled-employees-filters',
      title: 'Filter Employees',
      content:
        'Filter employees by enrollment status, department, or benefit category.',
      placement: 'bottom',
    },
    {
      target: '.enrolled-employees-table',
      title: 'Enrolled Employees Table',
      content:
        'View all enrolled employees with their benefit selections, enrollment status, and point allocations.',
      placement: 'top',
    },
    {
      target: '.enrolled-employees-table table thead th:last-child',
      title: 'Employee Actions',
      content:
        'View employee enrollment details, edit benefit selections, or manage employee enrollments.',
      placement: 'left',
    },
  ],
}

/**
 * FlexBen History Tour
 * Guides users through the FlexBen History features
 */
export const flexbenHistoryTour = {
  id: 'flexben-history-tour',
  steps: [
    {
      target: null,
      title: 'Welcome to FlexBen History!',
      content:
        'View historical data and changes in FlexBen configurations. Track modifications, enrollment history, and system changes.',
      placement: 'center',
    },
    {
      target: '.flexben-history-search',
      title: 'Search History',
      content:
        'Search for specific historical records by date, user, or change type.',
      placement: 'bottom',
    },
    {
      target: '.flexben-history-filters',
      title: 'Filter History',
      content:
        'Filter history by date range, change type, or user who made the changes.',
      placement: 'bottom',
    },
    {
      target: '.flexben-history-year-filter',
      title: 'Filter by Year',
      content:
        'Select a specific year to view enrollment history for that period. This helps you track FlexBen activities and changes by year.',
      placement: 'bottom',
    },
    {
      target: '.flexben-history-table',
      title: 'History Table',
      content:
        'View all historical changes with timestamps, user information, and change details.',
      placement: 'top',
    },
    {
      target: '.flexben-history-table table thead th:last-child',
      title: 'History Actions',
      content:
        'View detailed change information or export history data for reporting purposes.',
      placement: 'left',
    },
  ],
}

/**
 * Get tour by ID
 */
export function getTourById(tourId) {
  const tours = {
    'dashboard-tour': dashboardTour,
    'sidebar-tour': sidebarTour,
    'user-menu-tour': userMenuTour,
    'enrollment-tour': enrollmentTour,
    'reports-tour': reportsTour,
    'user-information-tour': userInformationTour,
    'user-roles-tour': userRolesTour,
    'user-groups-tour': userGroupsTour,
    'other-settings-tour': otherSettingsTour,
    'flexben-category-tour': flexbenCategoryTour,
    'benefits-groups-tour': benefitsGroupsTour,
    'civil-status-tour': civilStatusTour,
    'dependent-relationship-tour': dependentRelationshipTour,
    'flexben-policy-tour': flexbenPolicyTour,
    'benefits-enrollment-form-tour': benefitsEnrollmentFormTour,
    'dependents-tour': dependentsTour,
    'default-points-tour': defaultPointsTour,
    'flexben-years-tour': flexbenYearsTour,
    'uploading-of-points-tour': uploadingOfPointsTour,
    'enrolled-dependents-tour': enrolledDependentsTour,
    'enrolled-employees-tour': enrolledEmployeesTour,
    'flexben-history-tour': flexbenHistoryTour,
  }

  return tours[tourId] || null
}

/**
 * Get all available tours
 */
export function getAllTours() {
  return [
    dashboardTour,
    sidebarTour,
    userMenuTour,
    enrollmentTour,
    reportsTour,
    userInformationTour,
    userRolesTour,
    userGroupsTour,
    otherSettingsTour,
    flexbenCategoryTour,
    benefitsGroupsTour,
    civilStatusTour,
    dependentRelationshipTour,
    flexbenPolicyTour,
    benefitsEnrollmentFormTour,
    dependentsTour,
    defaultPointsTour,
    flexbenYearsTour,
    uploadingOfPointsTour,
    enrolledDependentsTour,
    enrolledEmployeesTour,
    flexbenHistoryTour,
  ]
}
