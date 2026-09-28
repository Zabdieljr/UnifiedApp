
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { getRolesAction, saveRolesAction, seedRolesAction, Role, RolePermissions } from '@/app/actions/role-actions';
import { DEFAULT_ROLES, CommunityActions, FEATURES_LIST } from '@/app/actions/role-constants';
import { CreateRoleDialog } from '@/components/create-role-dialog';
import { useUser } from '@/firebase';

type PermissionKey = keyof RolePermissions;
type Action = 'view' | 'edit' | 'delete';

export default function RolesPage() {
    const { user } = useUser();
    const [roles, setRoles] = useState<Role[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch roles from Firestore on mount
    useEffect(() => {
        fetchRoles();
    }, []);

    const fetchRoles = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await getRolesAction();
            if (result.error) {
                setError(result.error);
                // Fallback to defaults if error
                setRoles(DEFAULT_ROLES);
            } else if (result.roles) {
                setRoles(result.roles);
            }
        } catch (e: any) {
            setError(e.message);
            setRoles(DEFAULT_ROLES);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePermissionChange = (roleName: string, permission: PermissionKey, action: Action, value: boolean) => {
        // Skip communityActions - it has a different structure
        if (permission === 'communityActions') return;

        setRoles(prevRoles =>
            prevRoles.map(role => {
                if (role.name === roleName) {
                    const newPermissions = { ...role.permissions };
                    const currentPerm = newPermissions[permission] as { view: boolean; edit: boolean; delete: boolean };
                    newPermissions[permission] = { ...currentPerm, [action]: value } as any;
                    return { ...role, permissions: newPermissions };
                }
                return role;
            })
        );
    };

    // Handler for community action changes
    const handleCommunityActionChange = (roleName: string, actionKey: keyof CommunityActions, value: boolean) => {
        setRoles(prevRoles =>
            prevRoles.map(role => {
                if (role.name === roleName) {
                    const currentCommunityActions = role.permissions.communityActions || {
                        post: false, comment: false, reply: false, react: false,
                        viewProfiles: false, bookmark: false, follow: false, message: false, report: false,
                    };
                    return {
                        ...role,
                        permissions: {
                            ...role.permissions,
                            communityActions: {
                                ...currentCommunityActions,
                                [actionKey]: value,
                            },
                        },
                    };
                }
                return role;
            })
        );
    };

    // Community action labels for UI
    const COMMUNITY_ACTIONS: { key: keyof CommunityActions; label: string }[] = [
        { key: 'post', label: 'Create Posts' },
        { key: 'comment', label: 'Add Comments' },
        { key: 'reply', label: 'Reply to Comments' },
        { key: 'react', label: 'Add Reactions' },
        { key: 'viewProfiles', label: 'View Profiles' },
        { key: 'bookmark', label: 'Bookmark Content' },
        { key: 'follow', label: 'Follow Users' },
        { key: 'message', label: 'Send Messages' },
        { key: 'report', label: 'Report Content' },
    ];

    const handleSaveChanges = async () => {
        setIsSaving(true);
        setError(null);

        try {
            const idToken = await user?.getIdToken();
            if (!idToken) throw new Error('Not signed in.');
            const result = await saveRolesAction(idToken, roles);

            if (result.error) {
                throw new Error(result.error);
            }

            toast({
                title: 'Changes Saved',
                description: 'The role permissions have been saved to the database.',
            });
        } catch (e: any) {
            setError(e.message || "An unexpected error occurred.");
            toast({
                variant: 'destructive',
                title: 'Save Failed',
                description: 'Could not save the role permissions.',
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleResetToDefaults = async () => {
        if (!confirm('This will reset all roles to their default permissions. Continue?')) {
            return;
        }

        setIsSaving(true);
        try {
            const idToken = await user?.getIdToken();
            if (!idToken) throw new Error('Not signed in.');
            const result = await seedRolesAction(idToken);
            if (result.error) {
                throw new Error(result.error);
            }
            setRoles(DEFAULT_ROLES);
            toast({
                title: 'Roles Reset',
                description: 'All roles have been reset to default permissions.',
            });
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className='flex items-center gap-4'>
                    <Link href="/users">
                        <Button variant="outline">
                            &larr; Back to Users
                        </Button>
                    </Link>
                    <h1 className="text-2xl font-bold">Role Management</h1>
                </div>
                <div className="flex items-center gap-2">
                    <CreateRoleDialog onRoleCreated={fetchRoles} />
                    <Button variant="outline" onClick={handleResetToDefaults} disabled={isSaving || isLoading}>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Reset to Defaults
                    </Button>
                    <Button onClick={handleSaveChanges} disabled={isSaving || isLoading}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Changes
                    </Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <div className='flex items-center gap-2'>
                        <Shield className="h-6 w-6" />
                        <CardTitle>System Roles & Permissions</CardTitle>
                    </div>
                    <CardDescription>
                        Configure detailed permissions for each role. Changes will be applied across the application upon saving.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {error && (
                        <Alert variant="destructive" className="mb-4">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>Error</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                    {isLoading ? (
                        <div className="space-y-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="space-y-2">
                                    <Skeleton className="h-12 w-full" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <Accordion type="single" collapsible className="w-full">
                            {roles.map(role => (
                                <AccordionItem value={role.name} key={role.name}>
                                    <AccordionTrigger className='text-lg font-semibold'>
                                        <div className='flex flex-col items-start'>
                                            <span>{role.name}</span>
                                            <span className='text-sm font-normal text-muted-foreground'>{role.description}</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Feature / Menu Item</TableHead>
                                                    <TableHead className='text-center'>View</TableHead>
                                                    <TableHead className='text-center'>Edit</TableHead>
                                                    <TableHead className='text-center'>Delete</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {FEATURES_LIST.map(permKey => {
                                                        const perm = (role.permissions[permKey] as { view: boolean; edit: boolean; delete: boolean } | undefined) ?? { view: false, edit: false, delete: false };
                                                        return (
                                                            <TableRow key={permKey}>
                                                                <TableCell className='font-medium'>{permKey}</TableCell>
                                                                <TableCell className='text-center'>
                                                                    <Checkbox
                                                                        checked={perm?.view ?? false}
                                                                        onCheckedChange={(checked) => handlePermissionChange(role.name, permKey, 'view', !!checked)}
                                                                        disabled={isSaving}
                                                                    />
                                                                </TableCell>
                                                                <TableCell className='text-center'>
                                                                    <Checkbox
                                                                        checked={perm?.edit ?? false}
                                                                        onCheckedChange={(checked) => handlePermissionChange(role.name, permKey, 'edit', !!checked)}
                                                                        disabled={isSaving}
                                                                    />
                                                                </TableCell>
                                                                <TableCell className='text-center'>
                                                                    <Checkbox
                                                                        checked={perm?.delete ?? false}
                                                                        onCheckedChange={(checked) => handlePermissionChange(role.name, permKey, 'delete', !!checked)}
                                                                        disabled={isSaving}
                                                                    />
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })}
                                            </TableBody>
                                        </Table>

                                        {/* Community Actions Section */}
                                        <div className="mt-6 pt-6 border-t">
                                            <h4 className="text-sm font-semibold mb-4 text-muted-foreground">Community Actions</h4>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                {COMMUNITY_ACTIONS.map(({ key, label }) => (
                                                    <div key={key} className="flex items-center space-x-2">
                                                        <Checkbox
                                                            id={`${role.name}-${key}`}
                                                            checked={role.permissions.communityActions?.[key] ?? false}
                                                            onCheckedChange={(checked) => handleCommunityActionChange(role.name, key, !!checked)}
                                                            disabled={isSaving}
                                                        />
                                                        <label
                                                            htmlFor={`${role.name}-${key}`}
                                                            className="text-sm font-medium cursor-pointer"
                                                        >
                                                            {label}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

