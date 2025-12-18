'use server';

import { notFound } from 'next/navigation';
import admin, { adminDb, adminAuth, isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import Link from 'next/link';
import {
    User,
    Mail,
    MapPin,
    Calendar,
    Briefcase,
    Leaf,
    Activity,
    ChevronLeft,
    Shield,
    Clock,
} from 'lucide-react';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';

interface UserProfile {
    uid: string;
    displayName: string;
    email: string;
    photoURL?: string;
    role: string;
    farmName?: string;
    farmLocation?: string;
    city?: string;
    country?: string;
    mainCrops?: string[];
    assignedAdvisorId?: string;
    assignedAdvisorName?: string;
    createdAt?: string;
    lastSignInTime?: string;
    emailVerified?: boolean;
    disabled?: boolean;
    tags?: string[];
}

async function getUserProfile(userId: string): Promise<UserProfile | null> {
    if (!isFirebaseAdminInitialized) {
        return null;
    }

    try {
        // Get user from Firebase Auth
        const authUser = await adminAuth.getUser(userId);

        // Get user document from Firestore
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.exists ? userDoc.data() : {};

        // Get advisor name if assigned
        let assignedAdvisorName = undefined;
        if (userData?.assignedAdvisorId) {
            const advisorDoc = await adminDb.collection('advisors').doc(userData.assignedAdvisorId).get();
            if (advisorDoc.exists) {
                assignedAdvisorName = advisorDoc.data()?.name;
            }
        }

        return {
            uid: authUser.uid,
            displayName: authUser.displayName || 'Unknown User',
            email: authUser.email || 'N/A',
            photoURL: authUser.photoURL || undefined,
            role: userData?.role || 'pending',
            farmName: userData?.farmName,
            farmLocation: userData?.farmLocation,
            city: userData?.city,
            country: userData?.country,
            mainCrops: userData?.mainCrops,
            assignedAdvisorId: userData?.assignedAdvisorId,
            assignedAdvisorName,
            createdAt: authUser.metadata.creationTime
                ? format(new Date(authUser.metadata.creationTime), 'PPP')
                : undefined,
            lastSignInTime: authUser.metadata.lastSignInTime
                ? format(new Date(authUser.metadata.lastSignInTime), 'PPP p')
                : 'Never',
            emailVerified: authUser.emailVerified,
            disabled: authUser.disabled,
            tags: userData?.tags,
        };
    } catch (error: any) {
        console.error('Error fetching user profile:', error);
        return null;
    }
}

function getRoleVariant(role: string) {
    switch (role) {
        case 'Admin':
            return 'destructive';
        case 'Advisor':
            return 'default';
        case 'pending':
            return 'outline';
        default:
            return 'secondary';
    }
}

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const user = await getUserProfile(id);

    if (!user) {
        notFound();
    }

    return (
        <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <Link href="/users">
                        <Button variant="outline" size="sm">
                            <ChevronLeft className="h-4 w-4 mr-1" />
                            Back to Users
                        </Button>
                    </Link>
                    <h1 className="text-2xl font-bold">User Profile</h1>
                </div>

                {/* Profile Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-4">
                                <Avatar className="h-20 w-20">
                                    <AvatarImage src={user.photoURL} alt={user.displayName} />
                                    <AvatarFallback className="text-2xl">
                                        {user.displayName.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <CardTitle className="text-2xl flex items-center gap-2">
                                        {user.displayName}
                                        {user.disabled && (
                                            <Badge variant="destructive">Disabled</Badge>
                                        )}
                                    </CardTitle>
                                    <CardDescription className="flex items-center gap-2 mt-1">
                                        <Mail className="h-4 w-4" />
                                        {user.email}
                                        {user.emailVerified ? (
                                            <Badge variant="secondary" className="text-xs">Verified</Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-xs text-orange-500">Unverified</Badge>
                                        )}
                                    </CardDescription>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant={getRoleVariant(user.role)} className="text-sm">
                                    <Shield className="h-3 w-3 mr-1" />
                                    {user.role}
                                </Badge>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Basic Info */}
                            <div className="space-y-4">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    Account Information
                                </h3>
                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">User ID</span>
                                        <span className="font-mono text-xs">{user.uid}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Account Created</span>
                                        <span>{user.createdAt || 'Unknown'}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Last Sign In</span>
                                        <span className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            {user.lastSignInTime}
                                        </span>
                                    </div>
                                    {user.tags && user.tags.length > 0 && (
                                        <>
                                            <Separator />
                                            <div className="flex justify-between items-center">
                                                <span className="text-muted-foreground">Tags</span>
                                                <div className="flex gap-1">
                                                    {user.tags.map(tag => (
                                                        <Badge key={tag} variant="outline" className="text-xs">
                                                            {tag}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Farm Info */}
                            <div className="space-y-4">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <Briefcase className="h-4 w-4" />
                                    Farm Information
                                </h3>
                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Farm Name</span>
                                        <span>{user.farmName || 'Not set'}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Farm Location</span>
                                        <span>{user.farmLocation || 'Not set'}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground">Location</span>
                                        <span className="flex items-center gap-1">
                                            <MapPin className="h-3 w-3" />
                                            {user.city && user.country
                                                ? `${user.city}, ${user.country}`
                                                : 'Not set'}
                                        </span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between items-start">
                                        <span className="text-muted-foreground">Main Crops</span>
                                        <div className="flex flex-wrap gap-1 justify-end max-w-[200px]">
                                            {user.mainCrops && user.mainCrops.length > 0 ? (
                                                user.mainCrops.map(crop => (
                                                    <Badge key={crop} variant="secondary" className="text-xs">
                                                        <Leaf className="h-3 w-3 mr-1" />
                                                        {crop}
                                                    </Badge>
                                                ))
                                            ) : (
                                                <span>None set</span>
                                            )}
                                        </div>
                                    </div>
                                    {user.assignedAdvisorName && (
                                        <>
                                            <Separator />
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">Assigned Advisor</span>
                                                <span>{user.assignedAdvisorName}</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </RoleBasedGuard>
    );
}
