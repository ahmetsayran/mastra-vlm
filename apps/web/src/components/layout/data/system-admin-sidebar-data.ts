import {
  IconArticle,
  IconBrowserCheck,
  IconBuilding,
  IconChecklist,
  IconFiles,
  IconHelp,
  IconHistory,
  IconLayoutDashboard,
  IconMapPin,
  IconMessages,
  IconNotification,
  IconPackages,
  IconPalette,
  IconPhotoScan,
  IconSettings,
  IconShield,
  IconTool,
  IconUserCog,
  IconUsers,
} from '@tabler/icons-react';
import type { SidebarData } from '../types';

// Başlıklar çeviri anahtarıdır (locales/*.ts → sidebar)
export const systemAdminSidebarData: SidebarData = {
  navGroups: [
    {
      title: 'sidebar.systemAdministration',
      items: [
        {
          title: 'sidebar.dashboard',
          url: '/',
          icon: IconLayoutDashboard,
        },
        {
          title: 'sidebar.companies',
          url: '/companies',
          icon: IconBuilding,
        },
        {
          title: 'sidebar.users',
          url: '/users',
          icon: IconUsers,
        },
        {
          title: 'sidebar.posts',
          url: '/posts',
          icon: IconArticle,
        },
        {
          title: 'sidebar.globalRoles',
          url: '/global-roles',
          icon: IconShield,
        },
        {
          title: 'sidebar.auditLogs',
          url: '/audit-logs',
          icon: IconHistory,
        },
        {
          title: 'sidebar.locations',
          url: '/locations',
          icon: IconMapPin,
        },
        {
          title: 'sidebar.fileLibrary',
          url: '/file-library',
          icon: IconFiles,
        },
        {
          title: 'sidebar.vlmAnalyses',
          url: '/vlm-analyses',
          icon: IconPhotoScan,
        },
      ],
    },
    {
      title: 'sidebar.demo',
      items: [
        {
          title: 'sidebar.tasks',
          url: '/demo/tasks',
          icon: IconChecklist,
        },
        {
          title: 'sidebar.apps',
          url: '/demo/apps',
          icon: IconPackages,
        },
        {
          title: 'sidebar.chats',
          url: '/demo/chats',
          icon: IconMessages,
        },
        {
          title: 'sidebar.users',
          url: '/demo/users',
          icon: IconUsers,
        },
        {
          title: 'sidebar.settings',
          icon: IconSettings,
          items: [
            {
              title: 'sidebar.profile',
              url: '/demo/settings',
              icon: IconUserCog,
            },
            {
              title: 'sidebar.account',
              url: '/demo/settings/account',
              icon: IconTool,
            },
            {
              title: 'sidebar.appearance',
              url: '/demo/settings/appearance',
              icon: IconPalette,
            },
            {
              title: 'sidebar.notifications',
              url: '/demo/settings/notifications',
              icon: IconNotification,
            },
            {
              title: 'sidebar.display',
              url: '/demo/settings/display',
              icon: IconBrowserCheck,
            },
          ],
        },
        {
          title: 'sidebar.helpCenter',
          url: '/demo/help-center',
          icon: IconHelp,
        },
      ],
    },
  ],
};