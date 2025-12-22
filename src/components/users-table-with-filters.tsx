'use client';

import { useState, useMemo, useEffect } from 'react';
import { UsersTable, UserData } from '@/components/users-table';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Search, X, Download } from 'lucide-react';
import { getRolesAction } from '@/app/actions/role-actions';
import { Role } from '@/app/actions/role-constants';

interface UsersTableWithFiltersProps {
    users: UserData[];
    showExport?: boolean;
}

const STATUSES = ['All', 'Enabled', 'Disabled'] as const;

export function UsersTableWithFilters({ users, showExport = true }: UsersTableWithFiltersProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('All');
    const [statusFilter, setStatusFilter] = useState<string>('All');
    const [availableRoles, setAvailableRoles] = useState<string[]>(['All']);

    // Fetch roles dynamically
    useEffect(() => {
        async function fetchRoles() {
            const result = await getRolesAction();
            if (result.roles) {
                const roleNames = ['All', ...result.roles.map((r: Role) => r.name)];
                setAvailableRoles(roleNames);
            }
        }
        fetchRoles();
    }, []);

    const filteredUsers = useMemo(() => {
        return users.filter(user => {
            // Search filter
            const searchLower = searchTerm.toLowerCase();
            const matchesSearch = searchTerm === '' ||
                user.displayName?.toLowerCase().includes(searchLower) ||
                user.email?.toLowerCase().includes(searchLower) ||
                user.uid.toLowerCase().includes(searchLower);

            // Role filter
            const matchesRole = roleFilter === 'All' || user.role === roleFilter;

            // Status filter
            const matchesStatus = statusFilter === 'All' ||
                (statusFilter === 'Enabled' && !user.disabled) ||
                (statusFilter === 'Disabled' && user.disabled);

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, searchTerm, roleFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setRoleFilter('All');
        setStatusFilter('All');
    };

    const hasActiveFilters = searchTerm !== '' || roleFilter !== 'All' || statusFilter !== 'All';

    const exportToCSV = () => {
        const headers = ['Name', 'Email', 'Role', 'Status', 'Last Sign In', 'UID'];
        const rows = filteredUsers.map(user => [
            user.displayName || 'N/A',
            user.email || 'N/A',
            user.role || 'pending',
            user.disabled ? 'Disabled' : 'Enabled',
            user.lastSignInTime || 'Never',
            user.uid,
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    return (
        <div className="space-y-4">
            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-4">
                {/* Search Input */}
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by name, email, or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9"
                    />
                </div>

                {/* Role Filter */}
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Role" />
                    </SelectTrigger>
                    <SelectContent>
                        {availableRoles.map(role => (
                            <SelectItem key={role} value={role}>
                                {role === 'All' ? 'All Roles' : role}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {/* Status Filter */}
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                        {STATUSES.map(status => (
                            <SelectItem key={status} value={status}>
                                {status === 'All' ? 'All Status' : status}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {/* Clear Filters */}
                {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                        <X className="h-4 w-4 mr-1" />
                        Clear
                    </Button>
                )}

                {/* Spacer */}
                <div className="flex-1" />

                {/* Export Button */}
                {showExport && (
                    <Button variant="outline" size="sm" onClick={exportToCSV}>
                        <Download className="h-4 w-4 mr-2" />
                        Export CSV
                    </Button>
                )}
            </div>

            {/* Results Count */}
            <div className="text-sm text-muted-foreground">
                Showing {filteredUsers.length} of {users.length} users
                {hasActiveFilters && ' (filtered)'}
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <UsersTable users={filteredUsers} />
            </div>
        </div>
    );
}

