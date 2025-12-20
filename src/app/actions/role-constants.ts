// src/app/actions/role-constants.ts
// Shared role types and default configurations

// Permission types
export interface Permission {
    view: boolean;
    edit: boolean;
    delete: boolean;
}

export interface RolePermissions {
    Dashboard: Permission;
    CRM: Permission;
    Contents: Permission;
    Topics: Permission;
    'Moon Phase': Permission;
    Pests: Permission;
    'Pest ID': Permission;
    Consultations: Permission;
    Advisors: Permission;
    Sponsors: Permission;
    Media: Permission;
    Users: Permission;
    Settings: Permission;
    Community: Permission;
    // New features
    LiveStreaming: Permission;
    Academy: Permission;
    Shop: Permission;
    Credits: Permission;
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

// Default roles configuration
export const DEFAULT_ROLES: Role[] = [
    {
        name: 'Admin',
        description: 'Has unrestricted access to all features, including user management and system settings.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: true, delete: true },
            CRM: { view: true, edit: true, delete: true },
            Contents: { view: true, edit: true, delete: true },
            Topics: { view: true, edit: true, delete: true },
            'Moon Phase': { view: true, edit: true, delete: true },
            Pests: { view: true, edit: true, delete: true },
            'Pest ID': { view: true, edit: true, delete: true },
            Consultations: { view: true, edit: true, delete: true },
            Advisors: { view: true, edit: true, delete: true },
            Sponsors: { view: true, edit: true, delete: true },
            Media: { view: true, edit: true, delete: true },
            Users: { view: true, edit: true, delete: true },
            Settings: { view: true, edit: true, delete: true },
            Community: { view: true, edit: true, delete: true },
            LiveStreaming: { view: true, edit: true, delete: true },
            Academy: { view: true, edit: true, delete: true },
            Shop: { view: true, edit: true, delete: true },
            Credits: { view: true, edit: true, delete: true },
        },
    },
    {
        name: 'Advisor',
        description: 'Can manage CRM, consultations, and the content library. Cannot manage users or system-level settings.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: true, edit: true, delete: false },
            Contents: { view: true, edit: true, delete: true },
            Topics: { view: true, edit: true, delete: true },
            'Moon Phase': { view: true, edit: false, delete: false },
            Pests: { view: true, edit: true, delete: true },
            'Pest ID': { view: true, edit: false, delete: false },
            Consultations: { view: true, edit: true, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: true, delete: true },
            LiveStreaming: { view: true, edit: true, delete: false },
            Academy: { view: true, edit: true, delete: false },
            Shop: { view: true, edit: false, delete: false },
            Credits: { view: false, edit: false, delete: false },
        },
    },
    {
        name: 'Moderator',
        description: 'Can manage and moderate content like Topics and Contents. Cannot manage users or CRM.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: true, edit: true, delete: true },
            Topics: { view: true, edit: true, delete: true },
            'Moon Phase': { view: true, edit: false, delete: false },
            Pests: { view: true, edit: true, delete: true },
            'Pest ID': { view: true, edit: false, delete: false },
            Consultations: { view: true, edit: true, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: true, edit: true, delete: true },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: true, delete: true },
            LiveStreaming: { view: true, edit: true, delete: true },
            Academy: { view: true, edit: true, delete: true },
            Shop: { view: true, edit: true, delete: true },
            Credits: { view: false, edit: false, delete: false },
        },
    },
    {
        name: 'Regular',
        description: 'Can view the library, submit consultations, and manage their own profile and settings.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: false, edit: false, delete: false },
            Topics: { view: false, edit: false, delete: false },
            'Moon Phase': { view: true, edit: false, delete: false },
            Pests: { view: false, edit: false, delete: false },
            'Pest ID': { view: true, edit: false, delete: false },
            Consultations: { view: true, edit: true, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: true, delete: false },
            LiveStreaming: { view: true, edit: false, delete: false },
            Academy: { view: true, edit: false, delete: false },
            Shop: { view: true, edit: false, delete: false },
            Credits: { view: true, edit: false, delete: false },
        },
    },
    {
        name: 'Sponsor',
        description: 'Can view dashboard analytics and manage sponsor information.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: false, edit: false, delete: false },
            Topics: { view: false, edit: false, delete: false },
            'Moon Phase': { view: false, edit: false, delete: false },
            Pests: { view: false, edit: false, delete: false },
            'Pest ID': { view: false, edit: false, delete: false },
            Consultations: { view: false, edit: false, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: true, edit: true, delete: true },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: false, delete: false },
            LiveStreaming: { view: true, edit: false, delete: false },
            Academy: { view: true, edit: false, delete: false },
            Shop: { view: true, edit: false, delete: false },
            Credits: { view: false, edit: false, delete: false },
        },
    },
    {
        name: 'pending',
        description: 'Default role for new users. No access until an admin assigns a role.',
        isSystem: true,
        permissions: {
            Dashboard: { view: false, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: false, edit: false, delete: false },
            Topics: { view: false, edit: false, delete: false },
            'Moon Phase': { view: false, edit: false, delete: false },
            Pests: { view: false, edit: false, delete: false },
            'Pest ID': { view: false, edit: false, delete: false },
            Consultations: { view: false, edit: false, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: false, edit: false, delete: false },
            Community: { view: false, edit: false, delete: false },
            LiveStreaming: { view: false, edit: false, delete: false },
            Academy: { view: false, edit: false, delete: false },
            Shop: { view: false, edit: false, delete: false },
            Credits: { view: false, edit: false, delete: false },
        },
    },
];
