import Maintenance from '../pages/Maintenance.vue'
import AppIcon from '@/assets/abstract_shape_4010.jpg'
import AppIconAlt from '@/assets/abstract_shape_logo.jpg'

export default {
  // In Vite, environment variables must be prefixed with VITE_ to be exposed to client-side code.
  APP_NAME: import.meta.env.VITE_APP_NAME,
  APP_ICON: AppIcon,
  APP_ICON_ALT: AppIconAlt,
  APP_SHORT_NAME: import.meta.env.VITE_APP_SHORT_NAME,
  CLIENT_NAME: import.meta.env.VITE_CLIENT_NAME,
  ENROLLMENT_FORM_IMPORTANT_NOTE:
    'Excess Flex Points is the total deductible amount to be processed by Payroll through salary deduction.',

  SIDEBAR_MENU_ICONS: [
    {
      id: 1,
      svgIcon:
        '<svg class="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M5 3a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5Zm14 18a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h4ZM5 11a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H5Zm14 2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h4Z"/></svg>',
      menuString: 'Dashboard',
      svgName: 'dashboard',
    },
    {
      id: 2,
      svgIcon:
        '<svg class="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 6a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm-1.5 8a4 4 0 0 0-4 4 2 2 0 0 0 2 2h7a2 2 0 0 0 2-2 4 4 0 0 0-4-4h-3Zm6.82-3.096a5.51 5.51 0 0 0-2.797-6.293 3.5 3.5 0 1 1 2.796 6.292ZM19.5 18h.5a2 2 0 0 0 2-2 4 4 0 0 0-4-4h-1.1a5.503 5.503 0 0 1-.471.762A5.998 5.998 0 0 1 19.5 18ZM4 7.5a3.5 3.5 0 0 1 5.477-2.889 5.5 5.5 0 0 0-2.796 6.293A3.501 3.501 0 0 1 4 7.5ZM7.1 12H6a4 4 0 0 0-4 4 2 2 0 0 0 2 2h.5a5.998 5.998 0 0 1 3.071-5.238A5.505 5.505 0 0 1 7.1 12Z" clip-rule="evenodd"/></svg>',
      menuString: 'User Management',
      svgName: 'user-management',
    },
    {
      id: 3,
      svgIcon:
        '<svg class="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M9 2.221V7H4.221a2 2 0 0 1 .365-.5L8.5 2.586A2 2 0 0 1 9 2.22ZM11 2v5a2 2 0 0 1-2 2H4v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2h-7ZM8 16a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H9a1 1 0 0 1-1-1Zm1-5a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2H9Z" clip-rule="evenodd"/></svg>',
      menuString: 'Flexible Benefits Form',
      svgName: 'dashboard',
    },
    {
      id: 4,
      svgIcon:
        '<svg class="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M5 13.17a3.001 3.001 0 0 0 0 5.66V20a1 1 0 1 0 2 0v-1.17a3.001 3.001 0 0 0 0-5.66V4a1 1 0 0 0-2 0v9.17ZM11 20v-9.17a3.001 3.001 0 0 1 0-5.66V4a1 1 0 1 1 2 0v1.17a3.001 3.001 0 0 1 0 5.66V20a1 1 0 1 1-2 0Zm6-1.17V20a1 1 0 1 0 2 0v-1.17a3.001 3.001 0 0 0 0-5.66V4a1 1 0 1 0-2 0v9.17a3.001 3.001 0 0 0 0 5.66Z"/></svg>',
      menuString: 'Maintenance',
      svgName: 'dashboard',
    },
    {
      id: 5,
      svgIcon:
        '<svg class="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M9 7V2.221a2 2 0 0 0-.5.365L4.586 6.5a2 2 0 0 0-.365.5H9Zm2 0V2h7a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9h5a2 2 0 0 0 2-2Zm2-2a1 1 0 1 0 0 2h3a1 1 0 1 0 0-2h-3Zm0 3a1 1 0 1 0 0 2h3a1 1 0 1 0 0-2h-3Zm-6 4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-6Zm8 1v1h-2v-1h2Zm0 3h-2v1h2v-1Zm-4-3v1H9v-1h2Zm0 3H9v1h2v-1Z" clip-rule="evenodd"/></svg>',
      menuString: 'Reports',
      svgName: 'dashboard',
    },
    {
      id: 6,
      svgIcon:
        '<svg class="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 3a1 1 0 0 1 .78.375l4 5a1 1 0 1 1-1.56 1.25L13 6.85V14a1 1 0 1 1-2 0V6.85L8.78 9.626a1 1 0 1 1-1.56-1.25l4-5A1 1 0 0 1 12 3ZM9 14v-1H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-4v1a3 3 0 1 1-6 0Zm8 2a1 1 0 1 0 0 2h.01a1 1 0 1 0 0-2H17Z" clip-rule="evenodd"/></svg>',
      menuString: 'Uploading',
      svgName: 'dashboard',
    },
    {
      id: 7,
      // svgIcon: '<svg class="shrink-0 w-5 h-5 text-gray-500 transition duration-75 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 18 16"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M1 8h11m0 0L8 4m4 4-4 4m4-11h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3"/></svg>',
      menuString: 'PATHS',
      svgName: 'login',
      isLast: true,
    },
  ],

  // Most DataTable UI Components use this format to have cleaner, more flexible,
  // doable custom render logic per column
  // sortable: true / false
  // class: Tailwind compatible utility class - for setting widths of column headers / data
  TEST_TABLE_1_COLS: [
    {
      label: '#',
      key: 'id',
      sortable: true,
      class: 'min-w-[5px] whitespace-nowrap',
    },
    {
      label: 'Username',
      key: 'name',
      sortable: true,
      class: 'whitespace-nowrap',
    },
    {
      label: 'Name',
      key: 'category',
      sortable: false,
      class: 'whitespace-nowrap',
    },
  ],
  TEST_TABLE_1_DATA: [
    {
      id: 1,
      name: 'Albert Wesker',
      category: 'Manager',
      points: 118.27,
      status: 'Deceased',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/4/4b/Albert_RE5.png',
    },
    {
      id: 2,
      name: 'Jill Valentine',
      category: 'Agent',
      points: 102.45,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/e/e2/Jill_RE3Remake.png',
    },
    {
      id: 3,
      name: 'Leon S. Kennedy',
      category: 'Field Operative',
      points: 110.9,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/6/61/Leon_RE4Remake.png',
    },
    {
      id: 4,
      name: 'Chris Redfield',
      category: 'Commander',
      points: 115.32,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/f/f7/Chris_RE8.png',
    },
    {
      id: 5,
      name: 'Claire Redfield',
      category: 'Support',
      points: 98.75,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/d/d9/Claire_RE2Remake.png',
    },
    {
      id: 6,
      name: 'Ada Wong',
      category: 'Spy',
      points: 120.1,
      status: 'Unknown',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/0/03/Ada_RE4Remake.png',
    },
    {
      id: 7,
      name: 'Rebecca Chambers',
      category: 'Medic',
      points: 87.65,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/e/e7/Rebecca_Chambers_RE0.png',
    },
    {
      id: 8,
      name: 'Carlos Oliveira',
      category: 'Mercenary',
      points: 92.5,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/f/f8/Carlos_RE3Remake.png',
    },
    {
      id: 9,
      name: 'HUNK',
      category: 'Umbrella Operative',
      points: 109.4,
      status: 'Unknown',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/7/70/HUNK_RE2Remake.png',
    },
    {
      id: 10,
      name: 'Barry Burton',
      category: 'Weapons Specialist',
      points: 95.3,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/9/94/Barry_RE_Revelations2.png',
    },
    {
      id: 11,
      name: 'Sherry Birkin',
      category: 'Research Subject',
      points: 82.15,
      status: 'Alive',
      avatar:
        'https://static.wikia.nocookie.net/residentevil/images/0/0d/Sherry_RE6.png',
    },
  ],
  TEST_TABLE_2_COLS: [
    {
      label: '#',
      key: 'user_group_id',
      sortable: true,
      class: 'min-w-[5px] whitespace-nowrap',
    },
    { label: 'Group Name', key: 'group_name', sortable: true },
    { label: 'Status', key: 'is_active', sortable: true },
  ],
  TEST_TABLE_2_DATA: [
    { user_group_id: 1, group_name: 'ADMINISTRATOR', is_active: 'Active' },
    { user_group_id: 2, group_name: 'EMPLOYEES', is_active: 'Active' },
    { user_group_id: 3, group_name: 'FLEXBEN ADMIN', is_active: 'Active' },
  ],
  TEST_TABLE_3_COLS: [
    {
      label: 'No.',
      key: 'role_id',
      sortable: true,
      class: 'min-w-[5px] whitespace-nowrap',
    },
    { label: 'Role Name', key: 'name', sortable: true },
    { label: 'Description', key: 'description', sortable: true },
    { label: 'Status', key: 'status', sortable: true },
  ],
  TEST_TABLE_3_DATA: [
    {
      role_id: 1,
      name: 'ADMIN ROLE',
      description: 'Full Control',
      status: 'Active',
    },
    {
      role_id: 2,
      name: 'FLEXBEN ADMIN',
      description: 'FLEXBEN ADMIN ACCESS',
      status: 'Active',
    },
    {
      role_id: 3,
      name: 'FLEXBEN EMPLOYEE',
      description: 'FLEXBEN EMPLOYEE ACCESS',
      status: 'Active',
    },
  ],
  USER_MGMT_TAB_MENUS: [
    {
      id: 'info',
      label: 'User Information',
      // icon: '<svg class="w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 11h2v5m-2 0h4m-2.592-8.5h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>',
    },
    {
      id: 'roles',
      label: 'User Roles',
    },
    {
      id: 'group',
      label: 'User Group',
    },
  ],
}
