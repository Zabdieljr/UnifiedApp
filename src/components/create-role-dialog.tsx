'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, Shield } from 'lucide-react';
import { createRoleAction, RolePermissions } from '@/app/actions/role-actions';
import { DEFAULT_ROLES, CommunityActions, Permission } from '@/app/actions/role-constants';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';

const formSchema = z.object({
    name: z.string().min(2, 'Role name must be at least 2 characters.')
        .refine(name => !DEFAULT_ROLES.some(r => r.name.toLowerCase() === name.toLowerCase()), {
            message: 'A system role with this name already exists.',
        }),
    description: z.string().min(10, 'Description must be at least 10 characters.'),
});

// All available features/permissions (must match RolePermissions interface)
const FEATURES: (keyof RolePermissions)[] = [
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
    // Learning & Commerce
    'MyPlan',
    'ChatBox',
    // Learning & Commerce
    'Academy',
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
    'Moderation',
    'Analytics',
    'AI',
];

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

// Default empty permissions
const getEmptyPermissions = (): RolePermissions => {
    const permissions: any = {};
    FEATURES.forEach(feature => {
        permissions[feature] = { view: false, edit: false, delete: false };
    });
    permissions.communityActions = {
        post: false, comment: false, reply: false, react: false,
        viewProfiles: false, bookmark: false, follow: false, message: false, report: false,
    };
    return permissions as RolePermissions;
};

interface CreateRoleDialogProps {
    onRoleCreated?: () => void;
}

export function CreateRoleDialog({ onRoleCreated }: CreateRoleDialogProps) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [permissions, setPermissions] = useState<RolePermissions>(getEmptyPermissions());
    const { toast } = useToast();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: '',
            description: '',
        },
    });

    const handlePermissionChange = (
        feature: keyof RolePermissions,
        action: 'view' | 'edit' | 'delete',
        value: boolean
    ) => {
        setPermissions(prev => ({
            ...prev,
            [feature]: {
                ...prev[feature],
                [action]: value,
            },
        }));
    };

    const handleCommunityActionChange = (
        action: keyof CommunityActions,
        value: boolean
    ) => {
        setPermissions(prev => ({
            ...prev,
            communityActions: {
                ...(prev.communityActions || {}),
                [action]: value,
            } as CommunityActions,
        }));
    };

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        setIsSubmitting(true);

        try {
            const result = await createRoleAction({
                name: values.name,
                description: values.description,
                permissions,
                isSystem: false,
            });

            if (result.error) {
                throw new Error(result.error);
            }

            toast({
                title: 'Role Created',
                description: `The "${values.name}" role has been created successfully.`,
            });

            // Reset form and permissions
            form.reset();
            setPermissions(getEmptyPermissions());
            setOpen(false);
            onRoleCreated?.();
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'Failed to create role.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Role
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5" />
                        Create New Role
                    </DialogTitle>
                    <DialogDescription>
                        Define a custom role with specific permissions. This role will be available for assignment to users.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Role Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., Field Inspector" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Description</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Brief description of the role" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="space-y-2">
                            <FormLabel>Permissions</FormLabel>
                            <ScrollArea className="h-[300px] border rounded-md">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Feature</TableHead>
                                            <TableHead className="text-center w-20">View</TableHead>
                                            <TableHead className="text-center w-20">Edit</TableHead>
                                            <TableHead className="text-center w-20">Delete</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {FEATURES.map(feature => {
                                            const perm = permissions[feature] as Permission;
                                            return (
                                                <TableRow key={feature}>
                                                    <TableCell className="font-medium">{feature}</TableCell>
                                                    <TableCell className="text-center">
                                                        <Checkbox
                                                            checked={perm?.view ?? false}
                                                            onCheckedChange={(checked) =>
                                                                handlePermissionChange(feature, 'view', !!checked)
                                                            }
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <Checkbox
                                                            checked={perm?.edit ?? false}
                                                            onCheckedChange={(checked) =>
                                                                handlePermissionChange(feature, 'edit', !!checked)
                                                            }
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <Checkbox
                                                            checked={perm?.delete ?? false}
                                                            onCheckedChange={(checked) =>
                                                                handlePermissionChange(feature, 'delete', !!checked)
                                                            }
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </div>

                        {/* Community Actions */}
                        <div className="space-y-2">
                            <FormLabel>Community Actions</FormLabel>
                            <div className="border rounded-md p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                                {COMMUNITY_ACTIONS.map(action => (
                                    <label key={action.key} className="flex items-center gap-2 text-sm cursor-pointer">
                                        <Checkbox
                                            checked={permissions.communityActions?.[action.key] ?? false}
                                            onCheckedChange={(checked) =>
                                                handleCommunityActionChange(action.key, !!checked)
                                            }
                                        />
                                        {action.label}
                                    </label>
                                ))}
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create Role
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

