// Crisp, minimal icon set with consistent stroke weight

const iconProps = (className = 'w-4 h-4') => ({
  className,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const IconEye = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const IconGrave = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M6 21V10a6 6 0 0 1 12 0v11" />
    <path d="M3 21h18" />
    <path d="M12 8v6" />
    <path d="M9.5 10.5h5" />
  </svg>
);

export const IconVampire = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M5 4h14v16H5z" />
    <path d="M9 9h6" />
    <path d="M9 13h6" />
    <path d="M9 17l1.5-2 1.5 2 1.5-2 1.5 2" />
  </svg>
);

export const IconLantern = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M9 3h6" />
    <path d="M12 3v3" />
    <path d="M7 9l2-3h6l2 3-1 9H8L7 9Z" />
    <path d="M12 11v4" />
    <path d="M7 21h10" />
  </svg>
);

export const IconToolbox = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
    <path d="M12 12l8-4.5" />
    <path d="M12 12v9" />
    <path d="M12 12L4 7.5" />
  </svg>
);

export const IconSettings = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.42 1.09H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </svg>
);

export const IconPlus = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconSearch = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const IconX = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

export const IconChevronDown = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const IconChevronRight = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const IconArrowLeft = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
);

export const IconExternal = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

export const IconTrash = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);

export const IconEdit = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
  </svg>
);

export const IconClock = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const IconCheck = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m5 12 5 5L20 7" />
  </svg>
);

export const IconGrid = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);

export const IconList = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </svg>
);

export const IconBoard = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="4" width="5" height="16" rx="1" />
    <rect x="10" y="4" width="5" height="11" rx="1" />
    <rect x="17" y="4" width="4" height="14" rx="1" />
  </svg>
);

export const IconDownload = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m7 10 5 5 5-5" />
    <path d="M12 15V3" />
  </svg>
);

export const IconUpload = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m17 8-5-5-5 5" />
    <path d="M12 3v12" />
  </svg>
);

export const IconMenu = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

export const IconSpark = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3Z" />
  </svg>
);

export const IconMoon = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
  </svg>
);

export const IconBook = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
  </svg>
);

export const IconLayers = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m12 2 10 5-10 5L2 7l10-5Z" />
    <path d="m2 12 10 5 10-5" />
    <path d="m2 17 10 5 10-5" />
  </svg>
);

export const IconArchiveBox = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="2" y="4" width="20" height="5" rx="1" />
    <path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9" />
    <path d="M10 13h4" />
  </svg>
);

export const IconSidebar = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M9 4v16" />
  </svg>
);

export const IconTable = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 10h18" />
    <path d="M9 10v10" />
  </svg>
);

export const IconColumns = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M9 4v16M15 4v16" />
  </svg>
);

export const IconSort = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m7 15 5 5 5-5" />
    <path d="m7 9 5-5 5 5" />
  </svg>
);

export const IconRestore = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const IconCalendar = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M16 3v4M8 3v4M3 10h18" />
  </svg>
);

export const IconArrowUpRight = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

export const IconBuilding = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="4" y="3" width="16" height="18" rx="1.5" />
    <path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3" />
  </svg>
);

export const IconLogOut = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </svg>
);

export const IconUser = ({ className }) => (
  <svg {...iconProps(className)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20a8 8 0 0 1 16 0" />
  </svg>
);

export const IconCode = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m8 9-4 3 4 3M16 9l4 3-4 3M14 5l-4 14" />
  </svg>
);

export const IconLink = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);

export const IconCheckSquare = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="m8 12 3 3 5-6" />
  </svg>
);

export const IconStar = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1L3.2 9.4l6.1-.9L12 3Z" />
  </svg>
);

export const IconShield = ({ className }) => (
  <svg {...iconProps(className)}>
    <path d="M12 3 4 6v6c0 5 3.4 8.5 8 9 4.6-.5 8-4 8-9V6l-8-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const IconLock = ({ className }) => (
  <svg {...iconProps(className)}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);
