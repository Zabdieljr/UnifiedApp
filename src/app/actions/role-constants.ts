// src/app/actions/role-constants.ts
// Shared role types and default configurations

// Permission types
export interface Permission {
    view: boolean;
    edit: boolean;
    delete: boolean;
}

// Granular community action permissions
export interface CommunityActions {
    post: boolean;       // Create new posts
    comment: boolean;    // Add comments to posts
    reply: boolean;      // Reply to comments
    react: boolean;      // Add reactions to posts/comments
    viewProfiles: boolean; // View other user profiles
    bookmark: boolean;   // Save/bookmark content
    follow: boolean;     // Follow other users
    message: boolean;    // Send direct messages
    report: boolean;     // Report content/users
}

export interface RolePermissions {
    // Core features
    Dashboard: Permission;
    Settings: Permission;

    // Community & Social
    Community: Permission;
    Messages: Permission;       // Chat/DMs
    Notifications: Permission;  // Alerts & notifications
    Bookmarks: Permission;      // Saved items
    Members: Permission;        // Member directory

    // Content Management
    Contents: Permission;
    Topics: Permission;
    Media: Permission;

    // Live Features
    LiveStreaming: Permission;
    VideoCalls: Permission;     // 1-on-1 video consultations
    Rooms: Permission;          // Audio rooms (Clubhouse/Twitter Spaces style)

    // Learning & Commerce
    Academy: Permission;
    Library: Permission;    // Document Library access
    Shop: Permission;
    Credits: Permission;

    // Agricultural Features
    'Moon Phase': Permission;
    Pests: Permission;
    'Pest ID': Permission;
    Consultations: Permission;
    Advisors: Permission;
    Sponsors: Permission;

    // Admin Features
    CRM: Permission;
    Users: Permission;
    UserAnalysis: Permission;   // User analytics & behaviour insights
    SecurityCenter: Permission; // Security audit log & alerts
    Engagement: Permission;     // Engagement & campaign tools
    Moderation: Permission;     // Reports & moderation queue
    Analytics: Permission;      // Dashboard analytics
    AI: Permission;             // AI features (Consultant, Feed Summary)
    MyPlan: Permission;         // Personal subscription plan management
    ChatBox: Permission;        // Global chat features
    InstantCall: Permission;    // Admin instant call feature
    Branding: Permission;       // Brand Studio customization
    LegalStudio: Permission;    // Legal disclaimer management
    Billing: Permission;        // Billing & user cost dashboard
    InvestorsHub: Permission;   // Private investors dashboard

    // Granular community actions (sub-permissions)
    communityActions?: CommunityActions;
}

export interface Role {
    id?: string;
    name: string;
    description: string;
    permissions: RolePermissions;
    isSystem?: boolean; // System roles cannot be deleted
    createdAt?: any;
    updatedAt?: any;
}

// Helper to create a full permission object with all keys set to false
const noAccess: Permission = { view: false, edit: false, delete: false };
const viewOnly: Permission = { view: true, edit: false, delete: false };
const viewEdit: Permission = { view: true, edit: true, delete: false };
const fullAccess: Permission = { view: true, edit: true, delete: true };

// Helper for community actions
const allCommunityActions: CommunityActions = {
    post: true, comment: true, reply: true, react: true,
    viewProfiles: true, bookmark: true, follow: true, message: true, report: true,
};
const noCommunityActions: CommunityActions = {
    post: false, comment: false, reply: false, react: false,
    viewProfiles: false, bookmark: false, follow: false, message: false, report: false,
};

// Default roles configuration
export const DEFAULT_ROLES: Role[] = [
    {
        name: 'Admin',
        description: 'Has unrestricted access to all features, including user management and system settings.',
        isSystem: true,
        permissions: {
            Dashboard: fullAccess,
            Settings: fullAccess,
            Community: fullAccess,
            Messages: fullAccess,
            Notifications: fullAccess,
            Bookmarks: fullAccess,
            Members: fullAccess,
            Contents: fullAccess,
            Topics: fullAccess,
            Media: fullAccess,
            LiveStreaming: fullAccess,
            VideoCalls: fullAccess,
            Rooms: fullAccess,
            Academy: fullAccess,
            Library: fullAccess,
            Shop: fullAccess,
            Credits: fullAccess,
            'Moon Phase': fullAccess,
            Pests: fullAccess,
            'Pest ID': fullAccess,
            Consultations: fullAccess,
            Advisors: fullAccess,
            Sponsors: fullAccess,
            CRM: fullAccess,
            Users: fullAccess,
            UserAnalysis: fullAccess,
            SecurityCenter: fullAccess,
            Engagement: fullAccess,
            Moderation: fullAccess,
            Analytics: fullAccess,
            AI: fullAccess,
            MyPlan: fullAccess,
            ChatBox: fullAccess,
            InstantCall: fullAccess,
            Branding: fullAccess,
            LegalStudio: fullAccess,
            Billing: fullAccess,
            InvestorsHub: fullAccess,
            communityActions: allCommunityActions,
        },
    },
    {
        name: 'Investor',
        description: 'Access to the private Investors Hub dashboard, share certificates, and project status.',
        isSystem: true,
        permissions: {
            Dashboard: viewOnly,
            Settings: viewEdit,
            Community: viewOnly,
            Messages: viewEdit,
            Notifications: viewOnly,
            Bookmarks: noAccess,
            Members: noAccess,
            Contents: noAccess,
            Topics: noAccess,
            Media: noAccess,
            LiveStreaming: noAccess,
            VideoCalls: noAccess,
            Rooms: noAccess,
            Academy: noAccess,
            Library: noAccess,
            Shop: noAccess,
            Credits: noAccess,
            'Moon Phase': noAccess,
            Pests: noAccess,
            'Pest ID': noAccess,
            Consultations: noAccess,
            Advisors: noAccess,
            Sponsors: noAccess,
            CRM: noAccess,
            Users: noAccess,
            UserAnalysis: noAccess,
            SecurityCenter: noAccess,
            Engagement: noAccess,
            Moderation: noAccess,
            Analytics: noAccess,
            AI: noAccess,
            MyPlan: viewEdit,
            ChatBox: noAccess,
            InstantCall: noAccess,
            Branding: noAccess,
            LegalStudio: noAccess,
            Billing: noAccess,
            InvestorsHub: viewOnly,
            communityActions: noCommunityActions,
        },
    },
    {
        name: 'Advisor',
        description: 'Can manage CRM, consultations, and the content library. Cannot manage users or system-level settings.',
        isSystem: true,
        permissions: {
            Dashboard: viewOnly,
            Settings: viewEdit,
            Community: fullAccess,
            Messages: viewEdit,
            Notifications: viewOnly,
            Bookmarks: viewEdit,
            Members: viewOnly,
            Contents: fullAccess,
            Topics: fullAccess,
            Media: noAccess,
            LiveStreaming: viewEdit,
            VideoCalls: viewEdit,
            Rooms: viewEdit,
            Academy: viewEdit,
            Library: viewEdit,
            Shop: viewOnly,
            Credits: noAccess,
            'Moon Phase': viewOnly,
            Pests: fullAccess,
            'Pest ID': viewOnly,
            Consultations: viewEdit,
            Advisors: noAccess,
            Sponsors: noAccess,
            CRM: viewEdit,
            Users: noAccess,
            UserAnalysis: noAccess,
            SecurityCenter: noAccess,
            Engagement: noAccess,
            Moderation: viewEdit,
            Analytics: viewOnly,
            AI: viewOnly,
            MyPlan: viewEdit,
            ChatBox: viewEdit,
            InstantCall: noAccess,
            Branding: noAccess,
            LegalStudio: noAccess,
            Billing: noAccess,
            InvestorsHub: noAccess,
            communityActions: allCommunityActions,
        },
    },
    {
        name: 'Moderator',
        description: 'Can manage and moderate content like Topics and Contents. Cannot manage users or CRM.',
        isSystem: true,
        permissions: {
            Dashboard: viewOnly,
            Settings: viewEdit,
            Community: fullAccess,
            Messages: viewEdit,
            Notifications: viewOnly,
            Bookmarks: viewEdit,
            Members: viewOnly,
            Contents: fullAccess,
            Topics: fullAccess,
            Media: fullAccess,
            LiveStreaming: fullAccess,
            VideoCalls: viewEdit,
            Rooms: fullAccess,
            Academy: fullAccess,
            Library: fullAccess,
            Shop: fullAccess,
            Credits: noAccess,
            'Moon Phase': viewOnly,
            Pests: fullAccess,
            'Pest ID': viewOnly,
            Consultations: viewEdit,
            Advisors: noAccess,
            Sponsors: noAccess,
            CRM: noAccess,
            Users: noAccess,
            UserAnalysis: noAccess,
            SecurityCenter: noAccess,
            Engagement: noAccess,
            Moderation: fullAccess,
            Analytics: noAccess,
            AI: viewOnly,
            MyPlan: viewEdit,
            ChatBox: viewEdit,
            InstantCall: noAccess,
            Branding: noAccess,
            LegalStudio: noAccess,
            Billing: noAccess,
            InvestorsHub: noAccess,
            communityActions: allCommunityActions,
        },
    },
    {
        name: 'Farmer',
        description: 'Can view the library, submit consultations, and manage their own profile and settings.',
        isSystem: true,
        permissions: {
            Dashboard: viewOnly,
            Settings: viewEdit,  // Everyone gets Settings
            Community: viewEdit,
            Messages: viewEdit,
            Notifications: viewOnly,
            Bookmarks: viewEdit,
            Members: viewOnly,
            Contents: noAccess,
            Topics: noAccess,
            Media: noAccess,
            LiveStreaming: viewOnly,
            VideoCalls: viewEdit,
            Rooms: viewEdit,
            Academy: viewOnly,
            Library: viewOnly,
            Shop: viewOnly,
            Credits: viewOnly,
            'Moon Phase': viewOnly,
            Pests: noAccess,
            'Pest ID': viewOnly,
            Consultations: viewEdit,
            Advisors: noAccess,
            Sponsors: noAccess,
            CRM: noAccess,
            Users: noAccess,
            UserAnalysis: noAccess,
            SecurityCenter: noAccess,
            Engagement: noAccess,
            Moderation: noAccess,
            Analytics: noAccess,
            AI: viewOnly,
            MyPlan: viewEdit,
            ChatBox: viewEdit,
            InstantCall: noAccess,
            Branding: noAccess,
            LegalStudio: noAccess,
            Billing: noAccess,
            InvestorsHub: noAccess,
            communityActions: allCommunityActions,
        },
    },
    {
        name: 'Regular',
        description: 'Can view the library, submit consultations, and manage their own profile and settings.',
        isSystem: true,
        permissions: {
            Dashboard: viewOnly,
            Settings: viewEdit,  // Everyone gets Settings
            Community: viewEdit,
            Messages: viewEdit,
            Notifications: viewOnly,
            Bookmarks: viewEdit,
            Members: viewOnly,
            Contents: noAccess,
            Topics: noAccess,
            Media: noAccess,
            LiveStreaming: viewOnly,
            VideoCalls: viewEdit,
            Rooms: viewEdit,
            Academy: viewOnly,
            Library: viewOnly,
            Shop: viewOnly,
            Credits: viewOnly,
            'Moon Phase': viewOnly,
            Pests: noAccess,
            'Pest ID': viewOnly,
            Consultations: viewEdit,
            Advisors: noAccess,
            Sponsors: noAccess,
            CRM: noAccess,
            Users: noAccess,
            UserAnalysis: noAccess,
            SecurityCenter: noAccess,
            Engagement: noAccess,
            Moderation: noAccess,
            Analytics: noAccess,
            AI: viewOnly,
            MyPlan: viewEdit,
            ChatBox: viewEdit,
            InstantCall: noAccess,
            Branding: noAccess,
            LegalStudio: noAccess,
            Billing: noAccess,
            InvestorsHub: noAccess,
            communityActions: allCommunityActions,
        },
    },
    {
        name: 'Sponsor',
        description: 'Can view dashboard analytics and manage sponsor information.',
        isSystem: true,
        permissions: {
            Dashboard: viewOnly,
            Settings: viewEdit,  // Everyone gets Settings
            Community: viewOnly,
            Messages: viewEdit,
            Notifications: viewOnly,
            Bookmarks: viewEdit,
            Members: viewOnly,
            Contents: noAccess,
            Topics: noAccess,
            Media: noAccess,
            LiveStreaming: viewOnly,
            VideoCalls: noAccess,
            Rooms: viewOnly,
            Academy: viewOnly,
            Library: viewOnly,
            Shop: viewOnly,
            Credits: noAccess,
            'Moon Phase': noAccess,
            Pests: noAccess,
            'Pest ID': noAccess,
            Consultations: noAccess,
            Advisors: noAccess,
            Sponsors: fullAccess,
            CRM: noAccess,
            Users: noAccess,
            UserAnalysis: noAccess,
            SecurityCenter: noAccess,
            Engagement: noAccess,
            Moderation: noAccess,
            Analytics: viewOnly,
            AI: noAccess,
            MyPlan: viewEdit,
            ChatBox: viewEdit,
            InstantCall: noAccess,
            Branding: noAccess,
            LegalStudio: noAccess,
            Billing: noAccess,
            InvestorsHub: noAccess,
            communityActions: {
                post: false, comment: false, reply: false, react: true,
                viewProfiles: true, bookmark: true, follow: false, message: false, report: false,
            },
        },
    },
    {
        name: 'pending',
        description: 'Default role for new users. Limited access until an admin assigns a role.',
        isSystem: true,
        permissions: {
            Dashboard: noAccess,
            Settings: viewEdit,  // Pending users can still access their settings
            Community: noAccess,
            Messages: noAccess,
            Notifications: noAccess,
            Bookmarks: noAccess,
            Members: noAccess,
            Contents: noAccess,
            Topics: noAccess,
            Media: noAccess,
            LiveStreaming: noAccess,
            VideoCalls: noAccess,
            Rooms: noAccess,
            Academy: noAccess,
            Library: noAccess,
            Shop: noAccess,
            Credits: noAccess,
            'Moon Phase': noAccess,
            Pests: noAccess,
            'Pest ID': noAccess,
            Consultations: noAccess,
            Advisors: noAccess,
            Sponsors: noAccess,
            CRM: noAccess,
            Users: noAccess,
            UserAnalysis: noAccess,
            SecurityCenter: noAccess,
            Engagement: noAccess,
            Moderation: noAccess,
            Analytics: noAccess,
            AI: noAccess,
            MyPlan: noAccess,
            ChatBox: noAccess,
            InstantCall: noAccess,
            Branding: noAccess,
            LegalStudio: noAccess,
            Billing: noAccess,
            InvestorsHub: noAccess,
            communityActions: noCommunityActions,
        },
    },
];

// Centralized ordered list of all feature permission keys (excludes communityActions).
// Used by role UI components to ensure every feature is always rendered as a row,
// even when a Firestore role document is missing newly-added keys.
export const FEATURES_LIST: (keyof Omit<RolePermissions, 'communityActions'>)[] = [
    // Core
    'Dashboard',
    'Settings',
    // Community & Social
    'Community',
    'Messages',
    'Notifications',
    'Bookmarks',
    'Members',
    // Content Management
    'Contents',
    'Topics',
    'Media',
    // Live Features
    'LiveStreaming',
    'VideoCalls',
    'Rooms',
    // Learning & Commerce
    'MyPlan',
    'ChatBox',
    'Academy',
    'Library',
    'Shop',
    'Credits',
    // Agricultural
    'Moon Phase',
    'Pests',
    'Pest ID',
    'Consultations',
    'Advisors',
    'Sponsors',
    // Admin
    'CRM',
    'Users',
    'UserAnalysis',
    'SecurityCenter',
    'Engagement',
    'Moderation',
    'Analytics',
    'AI',
    'InstantCall',
    'Branding',
    'LegalStudio',
    'Billing',
    'InvestorsHub',
];
