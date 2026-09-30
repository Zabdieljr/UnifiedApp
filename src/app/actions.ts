
'use server';

import { z } from 'zod';
import admin, { adminAuth, adminDb, adminStorage, isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { createNotificationAction } from '@/lib/notifications/create-notification';

// import { Pest } from '@/app/(dashboard)/pests/page'; // Removed circular dependency
export interface Pest {
    id: string;
    scientificName: string;
    description: string;
    category: string;
    type: string;
    commonNames?: string[];
    affectedCrops?: string[];
    severity?: 'Low' | 'Medium' | 'High' | 'Critical';
    images?: string[];
    createdAt?: any;
    updatedAt?: any;
}

export interface Content {
    id: string;
    scientificName: string;
    family: string;
    category: string;
    contentType: string;
    status: 'draft' | 'published';
    coverImageUrl?: string;
    createdAt: any; // Simplified for flexibility with Firestore types
    pests: string[];
    description: string;
    title?: string;
    topicRef?: string;
    language?: string;
    mainCommonName?: string;
    commonName?: string;
    author?: string;
    bibliography?: string;
    topicIds?: string[];
}




export interface PestTopic { }
import { PestType } from './(dashboard)/pests/types/page';
import { Topic, SubTopicWithChildren } from './actions/topic-actions';
import { getTopics } from './actions/topic-actions';
import { getSubTopics, SubTopic } from './actions/subtopic-actions';
import { Advisor } from './(dashboard)/advisors/page';
import { Post, MediaItem } from '@/components/community/post-card';
import { identifyPest, IdentifyPestInputSchema } from '@/ai/flows/identify-pest';


import { IdentifyPestOutput } from '@/ai/flows/identify-pest';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';
import { checkActionLimit } from '@/lib/security/action-limits';

export type PestIdState = {
    result?: IdentifyPestOutput;
    error?: string;
    timestamp?: number;
};

const createUserSchema = z.object({
    idToken: z.string(),
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.string().default('pending'),
});

export async function createUserAction(values: z.infer<typeof createUserSchema>) {
    const validatedFields = createUserSchema.safeParse(values);

    if (!validatedFields.success) {
        return {
            error: 'Invalid user data provided.',
        };
    }

    const { idToken, email, password, name } = validatedFields.data;

    const caller = await requirePermission(idToken, 'Users', 'edit');
    if ('error' in caller) return { error: caller.error };

    try {
        const userRecord = await adminAuth.createUser({
            email,
            password,
            displayName: name,
        });

        // All new users get the 'pending' role by default.
        await adminAuth.setCustomUserClaims(userRecord.uid, { role: 'pending' });

        const userDocRef = adminDb.collection('users').doc(userRecord.uid);
        await userDocRef.set({
            uid: userRecord.uid,
            email: userRecord.email,
            displayName: userRecord.displayName,
            role: 'pending', // Set role in Firestore as well
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            lastSignInTime: null,
            tags: [],
        });


        revalidatePath('/users');
        return { uid: userRecord.uid };
    } catch (error: any) {
        console.error('Error creating user:', error);
        if (error.code === 'auth/email-already-exists') {
            return { error: 'A user with this email already exists.' };
        }
        return { error: 'Failed to create user. Please try again.' };
    }
}

const updateUserSchema = z.object({
    idToken: z.string(),
    uid: z.string().min(1),
    name: z.string().min(2),
    email: z.string().email(),
    role: z.string(),
    farmName: z.string().optional(),
    farmLocation: z.string().optional(),
    mainCrops: z.string().optional(),
    assignedAdvisorId: z.string().optional(),
});

export async function updateUserAction(values: z.infer<typeof updateUserSchema>) {
    const validatedFields = updateUserSchema.safeParse(values);

    if (!validatedFields.success) {
        console.error('Update User Validation Error:', validatedFields.error.flatten());
        return {
            error: 'Invalid user data provided.',
        };
    }

    const { idToken, uid, name, email, role, ...crmData } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const claims = await adminAuth.getUser(decodedToken.uid);
        if (claims.customClaims?.role !== 'Admin') {
            return { error: 'Permission denied. Only admins can update users.' };
        }

        // Try updating Auth record; skip gracefully for Firestore-only users
        try {
            await adminAuth.updateUser(uid, {
                displayName: name,
                email: email,
            });
            await adminAuth.setCustomUserClaims(uid, { role });
        } catch (authError: any) {
            if (authError.code !== 'auth/user-not-found') {
                throw authError;
            }
            console.warn(`User ${uid} not found in Firebase Auth, updating Firestore only.`);
        }

        const userDocRef = adminDb.collection('users').doc(uid);

        const dataToUpdate: Record<string, any> = {
            uid: uid,
            displayName: name,
            email: email,
            role: role,
            farmName: crmData.farmName || '',
            farmLocation: crmData.farmLocation || '',
            assignedAdvisorId: crmData.assignedAdvisorId || '',
            mainCrops: crmData.mainCrops ? crmData.mainCrops.split(',').map(s => s.trim()) : [],
        };

        await userDocRef.set(dataToUpdate, { merge: true });

        revalidatePath('/users');
        revalidatePath(`/crm/${uid}`);
        revalidatePath('/crm');
        return { success: true };
    } catch (error: any) {
        console.error(`Error updating user ${uid}:`, error);
        return { error: `Failed to update user: ${error.message || 'Please try again.'}` };
    }
}


export async function deleteUserAction(idToken: string, uid: string): Promise<{ success?: boolean; error?: string }> {
    if (!uid) {
        return { error: 'User ID is required.' };
    }

    const caller = await requirePermission(idToken, 'Users', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (caller.uid === uid) {
        return { error: 'You cannot delete your own account here.' };
    }

    try {
        // Try to delete from Firebase Authentication (may not exist for Firestore-only users)
        try {
            await adminAuth.deleteUser(uid);
        } catch (authError: any) {
            if (authError.code !== 'auth/user-not-found') {
                throw authError; // Re-throw unexpected errors
            }
            console.warn(`User ${uid} not found in Firebase Auth, proceeding with Firestore deletion.`);
        }

        // Delete from Firestore
        await adminDb.collection('users').doc(uid).delete();

        revalidatePath('/users');
        return { success: true };
    } catch (error: any) {
        console.error(`Error deleting user ${uid}:`, error);
        return { error: `Failed to delete user: ${error.message}` };
    }
}


export async function updateLastSignInTimeAction(idToken: string) {
    if (!idToken) {
        return { error: 'Authentication token is required.' };
    }

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const uid = decodedToken.uid;
        const userDocRef = adminDb.collection('users').doc(uid);
        const timestamp = admin.firestore.FieldValue.serverTimestamp();


        const userDoc = await userDocRef.get();

        if (userDoc.exists) {
            await userDocRef.update({
                email: decodedToken.email || null,
                displayName: decodedToken.name || null,
                photoURL: decodedToken.picture || null,
                lastSignInTime: timestamp,
            });
        } else {
            // Only set 'pending' role for new users
            await userDocRef.set({
                uid: uid,
                email: decodedToken.email || null,
                displayName: decodedToken.name || null,
                photoURL: decodedToken.picture || null,
                lastSignInTime: timestamp,
                role: 'pending',
            });
        }

        // Log login activity
        await userDocRef.collection('activityLog').add({
            eventType: 'login',
            timestamp: timestamp,
        });

        revalidatePath('/users');
        return { success: true };
    } catch (error: any) {
        console.error('Error updating last sign-in time:', error);
        // Don't return detailed errors to the client for security reasons
        return { error: 'Failed to update last sign-in time.' };
    }
}


const createAdvisorSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters.'),
    categories: z.string().min(1, 'Please enter at least one category.'),
    sponsors: z.string().optional(),
});

export async function createAdvisorAction(idToken: string, values: z.infer<typeof createAdvisorSchema>) {
    const caller = await requirePermission(idToken, 'Advisors', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = createAdvisorSchema.safeParse(values);

    if (!validatedFields.success) {
        return {
            error: 'Invalid advisor data provided.',
        };
    }

    const { name, categories, sponsors } = validatedFields.data;

    try {
        const docRef = await adminDb.collection('advisors').add({
            name,
            categories: categories.split(',').map(s => s.trim()),
            sponsors: sponsors ? sponsors.split(',').map(s => s.trim()) : [],
            status: 'Active',
            clients: 0,
            avatarUrl: `https://picsum.photos/seed/${Math.random()}/100/100`,
        });
        revalidatePath('/advisors');
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error("Error creating advisor:", error);
        return { error: 'Failed to create advisor in Firestore.' };
    }
}

const createConsultationSchema = z.object({
    category: z.string().min(1),
    question: z.string().min(10),
    user: z.string().min(1),
    userId: z.string().min(1, "User ID is required."),
    status: z.enum(['pending', 'answered', 'closed']),
    sponsor: z.string().optional(),
    date: z.date(),
    assigned: z.string().optional(),
    advisorId: z.string().optional(),
});

export async function createConsultationAction(idToken: string, values: z.infer<typeof createConsultationSchema>) {
    // SECURITY: members create consultations for themselves; staff (CRM edit) may create for others
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    if (values?.userId !== caller.uid) {
        const staff = await requirePermission(idToken, 'CRM', 'edit');
        if ('error' in staff) return { error: staff.error };
    }
    const validatedFields = createConsultationSchema.safeParse(values);

    if (!validatedFields.success) {
        return { error: "Invalid consultation data: " + JSON.stringify(validatedFields.error.flatten()) };
    }

    const { ...consultationData } = validatedFields.data;

    try {
        await adminDb.collection('consultations').add({
            ...consultationData,
            status: consultationData.status.toLowerCase(),
        });
        revalidatePath('/consultations');
        return { success: true };
    } catch (error) {
        console.error("Error creating consultation:", error);
        return { error: "Failed to create consultation." };
    }
}

const contentFormSchema = z.object({
    language: z.string().min(1, "Language is required."),
    category: z.string().min(1, "Category is required."),
    contentType: z.string().min(1, "Content type is required."),
    status: z.enum(['draft', 'published']),
    scientificName: z.string().min(1, "Scientific name is required."),
    family: z.string().min(1, "Family is required."),
    description: z.string().min(1, "Description is required."),
    mainCommonName: z.string().min(1, "Main common name is required."),
    commonName: z.string().optional(),
    author: z.string().optional(),
    coverImage: z.any().optional(),
    bibliography: z.string().optional(),
    pests: z.array(z.string()).optional(),
    topicIds: z.array(z.string()).optional(),
});

async function uploadImageAndGetUrl(image: File | undefined, folder: string): Promise<string | null> {
    if (!image) {
        return null;
    }

    try {
        const bucket = adminStorage;
        const filePath = `${folder}/${Date.now()}_${image.name}`;
        const fileBuffer = Buffer.from(await image.arrayBuffer());

        const gcsFile = bucket.file(filePath);
        await gcsFile.save(fileBuffer, {
            metadata: { contentType: image.type },
        });

        const signedUrls = await gcsFile.getSignedUrl({
            action: 'read',
            expires: '03-09-2491',
        });
        return signedUrls[0];
    } catch (error) {
        console.error(`Error uploading image to ${folder}:`, error);
        return null;
    }
}

export async function getAllContentsAction(): Promise<{ contents?: Content[]; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    try {
        const snapshot = await adminDb.collection('contents').orderBy('createdAt', 'desc').get();
        const contents = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        })) as Content[];
        return { contents };
    } catch (error: any) {
        console.error('Get all contents error:', error);
        return { error: error.message };
    }
}

export async function createContentAction(idToken: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Contents', 'edit');
    if ('error' in caller) return { error: caller.error };
    const rawData: any = {};
    const pests: string[] = [];
    const topicIds: string[] = [];

    for (const [key, value] of formData.entries()) {
        if (key.startsWith('pests[')) {
            pests.push(value as string);
        } else if (key.startsWith('topicIds[')) {
            topicIds.push(value as string);
        } else {
            rawData[key] = value;
        }
    }
    rawData.pests = pests;
    rawData.topicIds = topicIds;

    const validatedFields = contentFormSchema.safeParse({
        ...rawData,
        coverImage: formData.get('coverImage') instanceof global.File ? formData.get('coverImage') : undefined,
    });

    if (!validatedFields.success) {
        console.log(validatedFields.error.flatten().fieldErrors);
        return { error: "Invalid content data" };
    }

    const { coverImage, ...contentData } = validatedFields.data;

    let coverImageUrl: string | null = null;
    if (coverImage) {
        coverImageUrl = await uploadImageAndGetUrl(coverImage, 'contents');
        if (coverImageUrl === null) {
            return { error: "Failed to upload cover image." };
        }
    }

    try {
        const docRef = await adminDb.collection('contents').add({
            ...contentData,
            pests: contentData.pests || [],
            topicIds: contentData.topicIds || [],
            coverImageUrl: coverImageUrl || '',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        revalidatePath('/contents');
        revalidatePath('/library');
        return { success: true, contentId: docRef.id };
    } catch (error) {
        console.error("Error creating content:", error);
        return { error: "Failed to create content." };
    }
}

export async function updateContentAction(idToken: string, id: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Contents', 'edit');
    if ('error' in caller) return { error: caller.error };
    const rawData: any = {};
    const pests: string[] = [];
    const topicIds: string[] = [];

    for (const [key, value] of formData.entries()) {
        if (key.startsWith('pests[')) {
            pests.push(value as string);
        } else if (key.startsWith('topicIds[')) {
            topicIds.push(value as string);
        } else {
            rawData[key] = value;
        }
    }
    rawData.pests = pests;
    rawData.topicIds = topicIds;

    const validatedFields = contentFormSchema.safeParse({
        ...rawData,
        coverImage: formData.get('coverImage') instanceof global.File ? formData.get('coverImage') : undefined,
    });

    if (!validatedFields.success) {
        console.log(validatedFields.error.flatten().fieldErrors);
        return { error: "Invalid content data" };
    }

    const { coverImage, ...contentData } = validatedFields.data;

    let coverImageUrl: string | null = formData.get('coverImageUrl_existing') as string || null;

    if (coverImage) {
        coverImageUrl = await uploadImageAndGetUrl(coverImage, 'contents');
        if (coverImageUrl === null) {
            return { error: "Failed to upload new cover image." };
        }
    }

    try {
        await adminDb.collection('contents').doc(id).update({
            ...contentData,
            pests: contentData.pests || [],
            topicIds: contentData.topicIds || [],
            coverImageUrl: coverImageUrl || '',
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        revalidatePath('/contents');
        revalidatePath(`/contents/${id}/edit`);
        revalidatePath('/library');
        return { success: true };
    } catch (error) {
        console.error("Error updating content:", error);
        return { error: "Failed to update content." };
    }
}




const updateUserAvatarSchema = z.object({
    idToken: z.string(),
    avatar: z.any(),
});


export async function updateUserAvatarAction(formData: FormData) {
    const rawData = {
        idToken: formData.get('idToken'),
        avatar: formData.get('avatar'),
    };
    const validatedFields = updateUserAvatarSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return { error: 'Invalid file or token provided.' };
    }

    const { idToken, avatar } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const uid = decodedToken.uid;

        const photoURL = (await uploadImageAndGetUrl(avatar, `avatars/${uid}`)) || '';
        if (!photoURL) {
            return { error: "Failed to upload avatar image." };
        }

        await adminAuth.updateUser(uid, { photoURL });
        await adminDb.collection('users').doc(uid).update({ photoURL });

        revalidatePath('/settings');
        revalidatePath('/(dashboard)/layout', 'layout');

        return { success: true, photoURL };

    } catch (error: any) {
        console.error("Error updating avatar:", error);
        const errorMessage = error.message ? JSON.stringify(error.message) : 'Failed to update avatar.';
        return { error: `Failed to update avatar: ${errorMessage}` };
    }
}

const updateUserLocationSchema = z.object({
    idToken: z.string(),
    city: z.string().min(1, "City is required."),
    country: z.string().min(1, "Country is required."),
});

export async function updateUserLocationAction(values: z.infer<typeof updateUserLocationSchema>) {
    const validatedFields = updateUserLocationSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: 'Invalid location data provided.' };
    }

    const { idToken, city, country } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const uid = decodedToken.uid;
        const userDocRef = adminDb.collection('users').doc(uid);

        const lat = 4.7110; // Placeholder for Bogotá
        const lon = -74.0721; // Placeholder for Bogotá

        await userDocRef.set({ city, country, lat, lon }, { merge: true });

        revalidatePath('/settings');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user location:", error);
        return { error: 'Failed to update user location.' };
    }
}

const updateUserThemeSchema = z.object({
    idToken: z.string(),
    theme: z.enum(['light', 'dark', 'rose', 'midnight', 'system']),
});

export async function updateUserThemeAction(values: z.infer<typeof updateUserThemeSchema>) {
    const validatedFields = updateUserThemeSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: 'Invalid theme data provided.' };
    }

    const { idToken, theme } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const uid = decodedToken.uid;
        const userDocRef = adminDb.collection('users').doc(uid);

        await userDocRef.set({ theme }, { merge: true });

        revalidatePath('/settings');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user theme:", error);
        return { error: 'Failed to update user theme preference.' };
    }
}


// Storage diagnostics moved to '@/lib/storage/diagnostics' (server-only).



const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png'];

const fileUploadSchema = z.object({
    file: z.any()
        .refine((file) => file && file.size > 0, 'File is required.')
        .refine((file) => !file || file.size <= MAX_FILE_SIZE, 'File size must be less than 5MB.')
        .refine((file) => !file || ALLOWED_FILE_TYPES.includes(file.type), 'Invalid file type. Only PNG and JPEG are allowed.'),
});

export async function uploadTestFileAction(prevState: { error?: string; success?: boolean; message?: string; }, formData: FormData) {
    const caller = await requireRole(formData.get('idToken') as string, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const validatedFields = fileUploadSchema.safeParse({
        file: formData.get('file'),
    });

    if (!validatedFields.success) {
        const errors = validatedFields.error.flatten().fieldErrors;
        return { error: errors.file?.[0] || "Invalid file." };
    }

    const { file } = validatedFields.data;

    try {
        const bucket = adminStorage;
        const filePath = `test-uploads/${Date.now()}_${file.name}`;
        const fileBuffer = Buffer.from(await file.arrayBuffer());

        const gcsFile = bucket.file(filePath);
        await gcsFile.save(fileBuffer, {
            metadata: { contentType: file.type },
        });

        revalidatePath('/media');
        return { success: true, message: 'File uploaded successfully!' };
    } catch (error: any) {
        console.error("Error uploading test file:", error);
        return { error: `Failed to upload file: ${error.message}` };
    }
}


export async function deleteStorageFileAction(idToken: string, filePath: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Media', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!filePath) {
        return { error: 'File path is required.' };
    }

    try {
        const bucket = adminStorage;
        await bucket.file(filePath).delete();

        revalidatePath('/media');
        return { success: true };
    } catch (error: any) {
        console.error(`Error deleting file ${filePath}:`, error);
        return { error: `Failed to delete file: ${error.message}` };
    }
}


const replaceFileSchema = z.object({
    filePath: z.string().min(1, 'File path is required.'),
    file: z.any()
        .refine((file) => file.size > 0, 'File is required.')
        .refine((file) => file.size <= MAX_FILE_SIZE, `File size must be less than 5MB.`)
        .refine((file) => ALLOWED_FILE_TYPES.includes(file.type), 'Invalid file type. Only PNG and JPEG are allowed.'),
});

export async function replaceStorageFileAction(prevState: any, formData: FormData): Promise<{ success?: boolean; error?: string; message?: string }> {
    const caller = await requirePermission(formData.get('idToken') as string, 'Media', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = replaceFileSchema.safeParse({
        filePath: formData.get('filePath'),
        file: formData.get('file'),
    });

    if (!validatedFields.success) {
        const errors = validatedFields.error.flatten().fieldErrors;
        return { error: errors.file?.[0] || errors.filePath?.[0] || "Invalid input." };
    }

    const { file, filePath } = validatedFields.data;

    try {
        const bucket = adminStorage;
        const fileBuffer = Buffer.from(await file.arrayBuffer());

        const gcsFile = bucket.file(filePath);
        await gcsFile.save(fileBuffer, {
            metadata: { contentType: file.type },
        });

        revalidatePath('/media');
        return { success: true, message: 'File replaced successfully!' };
    } catch (error: any) {
        console.error(`Error replacing file ${filePath}:`, error);
        return { error: `Failed to replace file: ${error.message}` };
    }
}

const createSponsorSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters.'),
    website: z.string().url('Please enter a valid URL.').optional().or(z.literal('')),
    contactEmail: z.string().email().optional().or(z.literal('')),
    contactPhone: z.string().optional(),
    logo: z.any().optional(),
});

export async function createSponsorAction(idToken: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Sponsors', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = createSponsorSchema.safeParse({
        name: formData.get('name'),
        website: formData.get('website'),
        contactEmail: formData.get('contactEmail'),
        contactPhone: formData.get('contactPhone'),
        logo: formData.get('logo'),
    });

    if (!validatedFields.success) {
        return { error: 'Invalid sponsor data provided: ' + JSON.stringify(validatedFields.error.flatten()) };
    }

    const { logo, ...sponsorData } = validatedFields.data;

    try {
        let logoUrl = '';
        if (logo) {
            logoUrl = await uploadImageAndGetUrl(logo, 'sponsors') || '';
        }

        const docRef = await adminDb.collection('sponsors').add({
            ...sponsorData,
            logoUrl,
            status: 'Active',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        revalidatePath('/sponsors');
        return { success: true, id: docRef.id };
    } catch (error: any) {
        console.error("Error creating sponsor:", error);
        return { error: `Failed to create sponsor: ${error.message}` };
    }
}

const updateSponsorSchema = z.object({
    id: z.string().min(1),
    name: z.string().min(2, 'Name must be at least 2 characters.'),
    website: z.string().url('Please enter a valid URL.').optional().or(z.literal('')),
    contactEmail: z.string().email().optional().or(z.literal('')),
    contactPhone: z.string().optional(),
    logo: z.any().optional(),
    existingLogoUrl: z.string().url().optional().or(z.literal('')),
});

export async function updateSponsorAction(idToken: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Sponsors', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = updateSponsorSchema.safeParse({
        id: formData.get('id'),
        name: formData.get('name'),
        website: formData.get('website'),
        contactEmail: formData.get('contactEmail'),
        contactPhone: formData.get('contactPhone'),
        logo: formData.get('logo'),
        existingLogoUrl: formData.get('existingLogoUrl'),
    });

    if (!validatedFields.success) {
        return { error: 'Invalid sponsor data provided: ' + JSON.stringify(validatedFields.error.flatten()) };
    }

    const { id, logo, existingLogoUrl, ...sponsorData } = validatedFields.data;

    try {
        let logoUrl = existingLogoUrl || '';
        if (logo) {
            logoUrl = await uploadImageAndGetUrl(logo, 'sponsors') || '';
        }

        await adminDb.collection('sponsors').doc(id).update({
            ...sponsorData,
            logoUrl,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        revalidatePath('/sponsors');
        return { success: true };
    } catch (error: any) {
        console.error(`Error updating sponsor ${id}:`, error);
        return { error: 'Failed to update sponsor.' };
    }
}

export async function deleteSponsorAction(idToken: string, id: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Sponsors', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) {
        return { error: 'Sponsor ID is required.' };
    }

    try {
        await adminDb.collection('sponsors').doc(id).delete();
        revalidatePath('/sponsors');
        return { success: true };
    } catch (error: any) {
        console.error(`Error deleting sponsor ${id}:`, error);
        return { error: 'Failed to delete sponsor.' };
    }
}

export async function updateSponsorStatusAction(idToken: string, id: string, status: 'Active' | 'Inactive'): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Sponsors', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!id || !status) {
        return { error: 'Sponsor ID and status are required.' };
    }

    try {
        await adminDb.collection('sponsors').doc(id).update({
            status: status,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        revalidatePath('/sponsors');
        return { success: true };
    } catch (error: any) {
        console.error(`Error updating sponsor status for ${id}:`, error);
        return { error: 'Failed to update sponsor status.' };
    }
}


export async function seedContentAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const batch = adminDb.batch();

    const sampleContent = [
        {
            scientificName: 'Persea americana \'Hass\' en Colombia',
            family: 'Lauraceae',
            description: 'Una guía completa para el cultivo del aguacate Hass, desde la siembra hasta la cosecha, adaptada a las condiciones colombianas.',
            category: 'agricola',
            contentType: 'Frutales',
            status: 'published',
            author: 'Dra. Isabella Montoya',
            coverImageUrl: 'https://picsum.photos/seed/avocado/600/400',
            mainCommonName: 'Aguacate Hass',
            commonName: 'Avocado',
            language: 'es',
            bibliography: 'Ministerio de Agricultura y Desarrollo Rural de Colombia. (2020). Guía técnica para el cultivo de aguacate Hass.',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        {
            scientificName: 'Coffea arabica en el Eje Cafetero',
            family: 'Rubiaceae',
            description: 'Explora las técnicas de cultivo y procesamiento del café de especialidad en la famosa región del Eje Cafetero de Colombia.',
            category: 'agricola',
            contentType: 'Cultivos Tropicales',
            status: 'published',
            author: 'Juan Valdez',
            coverImageUrl: 'https://picsum.photos/seed/coffee/600/400',
            mainCommonName: 'Café Arábica',
            commonName: 'Coffee',
            language: 'es',
            bibliography: 'Federación Nacional de Cafeteros de Colombia. (2022). Manual del Caficultor Colombiano.',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        {
            scientificName: 'Solanum tuberosum en Cundinamarca',
            family: 'Solanaceae',
            description: 'Técnicas y mejores prácticas para el cultivo de papa, incluyendo control de plagas y fertilización en el altiplano cundiboyacense.',
            category: 'agricola',
            contentType: 'Tubérculos',
            status: 'published',
            author: 'Dr. Carlos Rojas',
            coverImageUrl: 'https://picsum.photos/seed/potato/600/400',
            mainCommonName: 'Papa',
            commonName: 'Potato',
            language: 'es',
            bibliography: 'Fedepapa. (2021). El cultivo de la papa en Colombia.',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        }
    ];

    try {
        sampleContent.forEach(content => {
            const docRef = adminDb.collection('contents').doc();
            batch.set(docRef, content);
        });

        await batch.commit();
        revalidatePath('/library');
        return { success: true, message: '¡Base de datos sembrada con 3 artículos!' };
    } catch (error: any) {
        console.error("Error seeding content:", error);
        return { error: `Failed to seed content: ${error.message}` };
    }
}

export async function getAllPestsAction(): Promise<{ pests?: Pest[]; error?: string; }> {
    try {
        const pestsSnapshot = await adminDb.collection('pests').orderBy('scientificName').get();
        if (pestsSnapshot.empty) {
            return { pests: [] };
        }
        const pests: Pest[] = pestsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                scientificName: data.scientificName,
                description: data.description,
                category: data.category,
                type: data.type,
            };
        });
        return { pests };
    } catch (error: any) {
        console.error("Error fetching all pests:", error);
        return { error: 'Failed to fetch pests from Firestore.' };
    }
}

export async function seedPestsAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const batch = adminDb.batch();

    const samplePests = [
        {
            scientificName: 'Heilipus lauri',
            description: 'Conocido como el "gorgojo del aguacate", este insecto es una de las plagas más dañinas para el aguacate en Colombia. Las larvas barrenan el tronco y las ramas, debilitando el árbol.',
            category: 'Agrícola',
            type: 'Insectos',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        {
            scientificName: 'Hypothenemus hampei',
            description: 'La "broca del café" es un pequeño escarabajo que perfora las bayas de café para poner sus huevos. Es la plaga más significativa para el café a nivel mundial.',
            category: 'Agrícola',
            type: 'Insectos',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        {
            scientificName: 'Tecia solanivora',
            description: 'La "polilla guatemalteca de la papa" es una plaga devastadora para los cultivos de papa en los Andes. Sus larvas crean galerías dentro de los tubérculos.',
            category: 'Agrícola',
            type: 'Insectos',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        },
    ];

    try {
        const pestsCollection = adminDb.collection('pests');
        const existingPestsSnapshot = await pestsCollection.limit(1).get();

        if (!existingPestsSnapshot.empty) {
            return { success: true, message: 'Pest database already contains data. Seeding skipped.' };
        }

        samplePests.forEach(pest => {
            const docRef = pestsCollection.doc();
            batch.set(docRef, pest);
        });

        await batch.commit();
        revalidatePath('/pests');
        return { success: true, message: 'Pest database seeded with 3 sample pests!' };
    } catch (error: any) {
        console.error("Error seeding pests:", error);
        return { error: `Failed to seed pests: ${error.message}` };
    }
}

export async function getPestTypesAction(): Promise<{ pestTypes?: PestType[]; error?: string; }> {
    try {
        const pestTypesSnapshot = await adminDb.collection('pest-types').orderBy('name').get();
        if (pestTypesSnapshot.empty) {
            return { pestTypes: [] };
        }
        const pestTypes: PestType[] = pestTypesSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name,
                description: data.description,
            };
        });
        return { pestTypes };
    } catch (error: any) {
        console.error("Error fetching pest types:", error);
        return { error: 'Failed to fetch pest types from Firestore.' };
    }
}

const pestTypeSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(1, 'Name is required.'),
    description: z.string().optional(),
});

export async function createOrUpdatePestTypeAction(idToken: string, values: z.infer<typeof pestTypeSchema>) {
    const caller = await requirePermission(idToken, 'Pests', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = pestTypeSchema.safeParse(values);

    if (!validatedFields.success) {
        return { error: 'Invalid data provided.' };
    }

    const { id, name, description } = validatedFields.data;

    try {
        if (id) {
            // Update
            await adminDb.collection('pest-types').doc(id).update({ name, description: description || '' });
        } else {
            // Create
            await adminDb.collection('pest-types').add({ name, description: description || '' });
        }
        revalidatePath('/pests/types');
        return { success: true };
    } catch (error: any) {
        console.error("Error saving pest type:", error);
        return { error: 'Failed to save pest type.' };
    }
}

export async function deletePestTypeAction(idToken: string, id: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Pests', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) {
        return { error: 'Pest Type ID is required.' };
    }

    try {
        await adminDb.collection('pest-types').doc(id).delete();
        revalidatePath('/pests/types');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting pest type:", error);
        return { error: 'Failed to delete pest type.' };
    }
}


export async function seedPestTypesAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const batch = adminDb.batch();

    const samplePestTypes = [
        {
            name: 'Insectos',
            description: 'Plagas causadas por insectos como escarabajos, polillas, pulgones, etc.',
        },
        {
            name: 'Hongos',
            description: 'Enfermedades fúngicas como la roya, el mildiú y la antracnosis.',
        },
        {
            name: 'Bacterias',
            description: 'Enfermedades bacterianas que pueden causar tizones, manchas y pudriciones.',
        },
    ];

    try {
        const pestTypesCollection = adminDb.collection('pest-types');
        const existingTypesSnapshot = await pestTypesCollection.limit(1).get();

        if (!existingTypesSnapshot.empty) {
            return { success: true, message: 'Pest types database already contains data. Seeding skipped.' };
        }

        samplePestTypes.forEach(type => {
            const docRef = pestTypesCollection.doc();
            batch.set(docRef, type);
        });

        await batch.commit();
        revalidatePath('/pests/types');
        return { success: true, message: 'Pest types database seeded successfully!' };
    } catch (error: any) {
        console.error("Error seeding pest types:", error);
        return { error: `Failed to seed pest types: ${error.message}` };
    }
}

export interface MoonAPIResponse {
    phaseName: string;
    emoji: string;
    calendar?: string;
}

export async function getMoonPhaseAction(idToken?: string): Promise<{ data?: MoonAPIResponse; error?: string }> {
    // SECURITY: paid external API (RapidAPI); signed-in users only
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const apiKey = process.env.X_RAPIDAPI_KEY;
    const apiHost = 'moon-phase.p.rapidapi.com';

    if (!apiKey || apiKey === 'YOUR_RAPIDAPI_KEY_HERE') {
        return { error: "API key for moon phase service is not configured. Please set the X_RAPIDAPI_KEY environment variable." };
    }

    const apiHeaders = {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': apiHost,
    };

    try {
        const currentMonth = new Date().getMonth() + 1;
        const [phaseNameResponse, emojiResponse, calendarResponse] = await Promise.all([
            fetch(`https://moon-phase.p.rapidapi.com/plain-text`, {
                method: 'GET',
                headers: apiHeaders,
            }),
            fetch(`https://moon-phase.p.rapidapi.com/emoji`, {
                method: 'GET',
                headers: apiHeaders,
            }),
            fetch(`https://moon-phase.p.rapidapi.com/calendar?format=html&month=${currentMonth}&lang=en`, {
                method: 'GET',
                headers: apiHeaders,
            })
        ]);

        if (!phaseNameResponse.ok || !emojiResponse.ok || !calendarResponse.ok) {
            console.error("Moon Phase API request failed:", {
                phase: phaseNameResponse.status,
                emoji: emojiResponse.status,
                calendar: calendarResponse.status,
            });
            const errorBody = await calendarResponse.text();
            console.error("Error body:", errorBody);
            return { error: `API request failed. ${errorBody}` };
        }

        const phaseName = await phaseNameResponse.text();
        const emoji = await emojiResponse.text();
        const calendarHtml = await calendarResponse.text();

        return {
            data: {
                phaseName,
                emoji,
                calendar: calendarHtml,
            }
        };
    } catch (error: any) {
        console.error("Error fetching moon phase:", error);
        return { error: `An unexpected error occurred: ${error.message}` };
    }
}

export async function deleteContentAction(idToken: string, id: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Contents', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) {
        return { error: 'Content ID is required.' };
    }

    try {
        await adminDb.collection('contents').doc(id).delete();
        revalidatePath('/contents');
        revalidatePath('/library');
        return { success: true };
    } catch (error: any) {
        console.error(`Error deleting content ${id}:`, error);
        return { error: 'Failed to delete content from Firestore.' };
    }
}


const updateConsultationSchema = z.object({
    id: z.string().min(1),
    question: z.string().min(10, "Question must be at least 10 characters."),
    user: z.string().min(1, "User is required."),
    userId: z.string().optional(),
    status: z.enum(['pending', 'answered', 'closed']),
    assigned: z.string().optional(),
    advisorId: z.string().optional(),
});

export async function updateConsultationAction(idToken: string, values: z.infer<typeof updateConsultationSchema>) {
    const caller = await requirePermission(idToken, 'CRM', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = updateConsultationSchema.safeParse(values);

    if (!validatedFields.success) {
        return { error: "Invalid consultation data provided." };
    }

    const { id, ...consultationData } = validatedFields.data;

    try {
        const consultationRef = adminDb.collection('consultations').doc(id);
        const consultationSnap = await consultationRef.get();
        if (!consultationSnap.exists) {
            return { error: "Consultation not found." };
        }
        const oldData = consultationSnap.data();

        await consultationRef.update({
            ...consultationData,
            status: consultationData.status.toLowerCase(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        if (consultationData.advisorId && oldData?.advisorId !== consultationData.advisorId) {
            if (consultationData.userId) {
                const summary = `Advisor "${consultationData.assigned}" was assigned to consultation: "${consultationData.question.substring(0, 50)}...".`;
                await createInteractionAction(idToken, { userId: consultationData.userId, type: 'Note', summary });
            }
        }


        revalidatePath('/consultations');
        return { success: true };
    } catch (error: any) {
        console.error(`Error updating consultation ${id}:`, error);
        return { error: "Failed to update consultation." };
    }
}

const buildSubtopicTree = (items: SubTopic[], parentId: string | null): SubTopicWithChildren[] => {
    return items
        .filter(item => item.parentId === parentId && item.status === 'Published')
        .sort((a, b) => a.order - b.order)
        .map(item => ({
            ...item,
            children: buildSubtopicTree(items, item.id)
        }));
};

export async function getAllTopicsWithSubtopicsAction(): Promise<{ topics?: (Topic & { subTopics?: SubTopicWithChildren[] })[], error?: string }> {
    const topicsResult = await getTopics();
    if (topicsResult.error || !topicsResult.topics) {
        return { error: topicsResult.error || 'No topics found.' };
    }

    try {
        const publishedTopics = topicsResult.topics.filter(topic => topic.status === 'Published');

        const topicsWithSubtopics = await Promise.all(
            publishedTopics.map(async (topic) => {
                const subTopicsResult = await getSubTopics(topic.id);
                let subtopicTree: SubTopicWithChildren[] = [];

                if (subTopicsResult.subTopics) {
                    subtopicTree = buildSubtopicTree(subTopicsResult.subTopics, null);
                }

                return { ...topic, subTopics: subtopicTree };
            })
        );
        return { topics: topicsWithSubtopics };
    } catch (error: any) {
        console.error("Error fetching topics with subtopics:", error);
        return { error: `Failed to fetch topics with subtopics: ${error.message}` };
    }
}


export async function updatePestAction(idToken: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Pests', 'edit');
    if ('error' in caller) return { error: caller.error };
    const id = formData.get('id') as string;
    const scientificName = formData.get('scientificName') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const type = formData.get('type') as string;
    const severity = formData.get('severity') as string;
    const commonNamesStr = formData.get('commonNames') as string;
    const affectedCropsStr = formData.get('affectedCrops') as string;
    const deletedImagesStr = formData.get('deletedImages') as string; // JSON Array of URLs

    // Images to add
    const imageFiles = formData.getAll('images') as File[];

    if (!id || !scientificName || !description || !category || !type) {
        return { error: 'Missing required fields.' };
    }

    try {
        const pestRef = adminDb.collection('pests').doc(id);
        const pestSnap = await pestRef.get();
        if (!pestSnap.exists) return { error: 'Pest not found.' };

        const currentData = pestSnap.data();
        let currentImages: string[] = currentData?.images || [];

        // Handle Deletions
        if (deletedImagesStr) {
            try {
                const deletedImages = JSON.parse(deletedImagesStr) as string[];
                currentImages = currentImages.filter(url => !deletedImages.includes(url));

                // Optional: Delete from storage
                // for (const url of deletedImages) { ... }
            } catch (e) {
                console.error("Error parsing deletedImages:", e);
            }
        }

        // Handle Additions
        if (imageFiles && imageFiles.length > 0) {
            for (const file of imageFiles) {
                if (file.size > 0) {
                    const buffer = Buffer.from(await file.arrayBuffer());
                    const fileName = `pests/${id}/${Date.now()}_${file.name}`;
                    const storageFile = adminStorage.file(fileName);
                    await storageFile.save(buffer, {
                        metadata: { contentType: file.type },
                        public: true,
                    });
                    try { await storageFile.makePublic(); } catch (e) { }
                    currentImages.push(storageFile.publicUrl());
                }
            }
        }

        let commonNames: string[] = [];
        if (commonNamesStr) {
            commonNames = commonNamesStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
        }

        let affectedCrops: string[] = [];
        if (affectedCropsStr) {
            affectedCrops = affectedCropsStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
        }

        const updatedData: any = {
            scientificName,
            description,
            category,
            type,
            severity,
            commonNames,
            affectedCrops,
            images: currentImages,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        await pestRef.update(updatedData);
        revalidatePath('/pests');
        return { success: true };

    } catch (error: any) {
        console.error(`Error updating pest ${id}:`, error);
        return { error: `Failed to update pest: ${error.message}` };
    }
}

export async function deletePestAction(idToken: string, id: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Pests', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) {
        return { error: 'Pest ID is required.' };
    }

    try {
        await adminDb.collection('pests').doc(id).delete();
        revalidatePath('/pests');
        return { success: true };
    } catch (error: any) {
        console.error(`Error deleting pest ${id}:`, error);
        return { error: 'Failed to delete pest.' };
    }
}

const interactionSchema = z.object({
    userId: z.string().min(1),
    type: z.enum(['Note', 'Call', 'Meeting']),
    summary: z.string().min(1, "Summary is required."),
});

export async function createInteractionAction(idToken: string, values: z.infer<typeof interactionSchema>) {
    const caller = await requirePermission(idToken, 'CRM', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = interactionSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: "Invalid interaction data." };
    }

    const { userId, type, summary } = validatedFields.data;

    try {
        const interactionData = {
            type,
            summary,
            date: admin.firestore.FieldValue.serverTimestamp(),
        };

        const userInteractionsCollection = adminDb.collection('users').doc(userId).collection('interactions');
        await userInteractionsCollection.add(interactionData);

        const userDocRef = adminDb.collection('users').doc(userId);
        await userDocRef.update({
            lastContactDate: interactionData.date
        });

        revalidatePath(`/crm/${userId}`);
        revalidatePath('/crm');
        return { success: true };
    } catch (error: any) {
        console.error("Error creating interaction:", error);
        return { error: `Failed to create interaction: ${error.message}` };
    }
}

export async function getAdvisorsAction(): Promise<{ advisors?: Advisor[]; error?: string; }> {
    try {
        const advisorsSnapshot = await adminDb.collection('advisors').orderBy('name').get();
        if (advisorsSnapshot.empty) {
            return { advisors: [] };
        }
        const advisors: Advisor[] = advisorsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Advisor));
        return { advisors };
    } catch (error: any) {
        console.error("Error fetching advisors:", error);
        return { error: 'Failed to fetch advisors from Firestore.' };
    }
}

const taskSchema = z.object({
    advisorId: z.string().min(1),
    relatedUserId: z.string().min(1),
    title: z.string().min(1, "Title is required."),
    dueDate: z.date(),
});

export async function createTaskAction(idToken: string, values: z.infer<typeof taskSchema>) {
    const caller = await requirePermission(idToken, 'CRM', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = taskSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: "Invalid task data." };
    }

    const { advisorId, relatedUserId, title, dueDate } = validatedFields.data;

    try {
        const taskData = {
            title,
            dueDate,
            relatedUserId,
            isCompleted: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        const advisorTasksCollection = adminDb.collection('advisors').doc(advisorId).collection('tasks');
        await advisorTasksCollection.add(taskData);

        revalidatePath(`/crm/${relatedUserId}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error creating task:", error);
        return { error: `Failed to create task: ${error.message}` };
    }
}

const updateUserStatusSchema = z.object({
    idToken: z.string(),
    uid: z.string().min(1),
    disabled: z.boolean(),
});

export async function updateUserStatusAction(values: z.infer<typeof updateUserStatusSchema>) {
    const validatedFields = updateUserStatusSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: 'Invalid data provided.' };
    }

    const { idToken, uid, disabled } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const claims = await adminAuth.getUser(decodedToken.uid);

        if (claims.customClaims?.role !== 'Admin') {
            return { error: 'Permission denied. Only admins can update user status.' };
        }

        // Try updating Auth record; fall back to Firestore-only for ghost users
        try {
            await adminAuth.updateUser(uid, { disabled });
        } catch (authError: any) {
            if (authError.code !== 'auth/user-not-found') {
                throw authError;
            }
            // User exists only in Firestore — persist disabled flag there
            await adminDb.collection('users').doc(uid).update({ disabled });
        }

        revalidatePath('/users');
        return { success: true };
    } catch (error: any) {
        console.error(`Error updating status for user ${uid}:`, error);
        return { error: `Failed to update user status: ${error.message}` };
    }
}

async function findTopicPath(topicId: string): Promise<string[]> {
    const db = adminDb;
    const mainTopicDoc = await db.collection('topics').doc(topicId).get();
    if (mainTopicDoc.exists) {
        return [topicId];
    }

    const allTopicsSnapshot = await db.collection('topics').get();
    for (const topicDoc of allTopicsSnapshot.docs) {
        let path: string[] | null = null;
        const q = [topicDoc.id];

        const subtopicRef = db.collection('topics').doc(topicDoc.id).collection('subtopics').doc(topicId);
        const subtopicSnap = await subtopicRef.get();

        if (subtopicSnap.exists) {
            let currentId = subtopicSnap.id;
            const builtPath = [currentId];
            let currentData = subtopicSnap.data();

            while (currentData && currentData.parentId) {
                const parentSnap = await db.collection('topics').doc(topicDoc.id).collection('subtopics').doc(currentData.parentId).get();
                if (!parentSnap.exists) break;
                builtPath.unshift(parentSnap.id);
                currentData = parentSnap.data();
            }
            builtPath.unshift(topicDoc.id);
            return builtPath;
        }
    }
    return [topicId];
}


export async function createPostAction(formData: FormData) {
    const idToken = formData.get('idToken') as string;
    const content = formData.get('content') as string;
    const topicId = formData.get('topicId') as string;
    const embedUrl = formData.get('embedUrl') as string;
    const mediaUrls = formData.getAll('mediaUrls[]');
    const mediaTypes = formData.getAll('mediaTypes[]');
    const resharedFromId = formData.get('resharedFromId') as string;
    const callToActionText = formData.get('callToActionText') as string | null;
    const callToActionUrl = formData.get('callToActionUrl') as string | null;


    if (!idToken || !content || !topicId) {
        return { error: 'Missing required fields: idToken, content, or topicId.' };
    }

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const limited = await checkActionLimit('post', decodedToken.uid);
        if (limited) return { error: limited };
        const user = await adminAuth.getUser(decodedToken.uid);

        // Check if topicId is valid direclty first
        let topicPath: string[] = [];
        try {
            topicPath = await findTopicPath(topicId);
        } catch (err) {
            console.error('Error finding topic path:', err);
            // Fallback to just the topicId if path lookup fails to avoid crashing
            topicPath = [topicId];
        }

        if (topicPath.length === 0) {
            // Should not happen with fallback, but safe check
            topicPath = [topicId];
        }

        const media: MediaItem[] = [];

        mediaUrls.forEach((url, index) => {
            const typeStr = mediaTypes[index] as string || '';
            let type: MediaItem['type'] = 'image';
            if (typeStr.startsWith('image/')) type = 'image';
            else if (typeStr.startsWith('video/')) type = 'video';
            else if (typeStr === 'application/pdf') type = 'pdf';
            else if (typeStr.startsWith('audio/')) type = 'audio';

            media.push({ url: url as string, type });
        });

        if (embedUrl) {
            let type: MediaItem['type'] = 'embed';
            const lowerCaseUrl = embedUrl.toLowerCase();
            if (lowerCaseUrl.endsWith('.pdf')) {
                type = 'pdf';
            } else if (lowerCaseUrl.endsWith('.jpg') || lowerCaseUrl.endsWith('.jpeg') || lowerCaseUrl.endsWith('.png') || lowerCaseUrl.endsWith('.gif') || lowerCaseUrl.startsWith('data:image')) {
                type = 'image';
            }
            media.push({ url: embedUrl, type });
        }

        const postData: Omit<Post, 'id'> = {
            content,
            topicId,
            topicPath,
            authorId: user.uid,
            authorName: user.displayName || 'Anonymous',
            authorAvatarUrl: user.photoURL || '',
            authorTitle: 'Member',
            communityId: 'growth-network',
            likedBy: [],
            reactions: {},
            commentsCount: 0,
            views: 0,
            reshareCount: 0,
            createdAt: admin.firestore.FieldValue.serverTimestamp() as any,
            media,
            ...(callToActionText && callToActionUrl ? { callToAction: { text: callToActionText, url: callToActionUrl } } : {}),
        };

        const newPostRef = await adminDb.collection('posts').add(postData);

        await adminDb.collection('users').doc(user.uid).collection('activityLog').add({
            eventType: 'create_post',
            timestamp: postData.createdAt,
            details: {
                postId: newPostRef.id,
                topicId: topicId,
            }
        });

        if (resharedFromId) {
            await incrementPostReshareCountAction(idToken, resharedFromId);
        }

        revalidatePath('/community');
        return { success: true };

    } catch (error: any) {
        console.error("Error creating post:", error);
        return { error: `Failed to create post: ${error.message}` };
    }
}

const toggleLikeSchema = z.object({
    postId: z.string().min(1),
    userId: z.string().min(1),
});

export async function toggleLikeAction(idToken: string, values: Omit<z.infer<typeof toggleLikeSchema>, 'userId'>) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const validatedFields = toggleLikeSchema.safeParse({ ...values, userId: caller.uid });
    if (!validatedFields.success) {
        return { error: 'Invalid data for liking a post.' };
    }

    const { postId, userId } = validatedFields.data;

    try {
        const postRef = adminDb.collection('posts').doc(postId);

        await adminDb.runTransaction(async (transaction) => {
            const postDoc = await transaction.get(postRef);
            if (!postDoc.exists) {
                throw new Error("Post not found.");
            }

            const postData = postDoc.data();
            const likedBy = postData?.likedBy || [];

            let newLikedBy;
            if (likedBy.includes(userId)) {
                newLikedBy = likedBy.filter((id: string) => id !== userId);
            } else {
                newLikedBy = [...likedBy, userId];
            }

            transaction.update(postRef, {
                likedBy: newLikedBy,
            });
        });

        revalidatePath('/community');

        // Send notification to post author (if it's a new like, not unlike)
        const postDoc = await postRef.get();
        const postData = postDoc.data();
        if (postData?.authorId && postData.authorId !== userId && postData.likedBy?.includes(userId)) {
            // Get liker's info
            const likerDoc = await adminDb.collection('users').doc(userId).get();
            const likerData = likerDoc.data();
            createNotificationAction({
                userId: postData.authorId,
                type: 'like',
                priority: 'low',
                title: 'New like on your post',
                message: `${likerData?.displayName || 'Someone'} liked your post.`,
                actorId: userId,
                actorName: likerData?.displayName,
                actorPhotoURL: likerData?.photoURL,
                actionUrl: `/community`,
            }).catch(console.error); // Fire and forget
        }

        return { success: true };
    } catch (error: any) {
        console.error(`Error toggling like for post ${postId}:`, error);
        return { error: `Failed to toggle like: ${error.message}` };
    }
}

const reactionSchema = z.object({
    postId: z.string().min(1),
    userId: z.string().min(1),
    reaction: z.string().min(1),
});

export async function addOrUpdateReactionAction(idToken: string, values: Omit<z.infer<typeof reactionSchema>, 'userId'>) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const validatedFields = reactionSchema.safeParse({ ...values, userId: caller.uid });
    if (!validatedFields.success) {
        return { error: 'Invalid data for adding a reaction.' };
    }

    const { postId, userId, reaction } = validatedFields.data;

    try {
        const postRef = adminDb.collection('posts').doc(postId);

        await adminDb.runTransaction(async (transaction) => {
            const postDoc = await transaction.get(postRef);
            if (!postDoc.exists) {
                throw new Error("Post not found.");
            }

            const postData = postDoc.data() as Post;
            const reactions = postData?.reactions || {};

            Object.keys(reactions).forEach(key => {
                reactions[key] = reactions[key].filter(uId => uId !== userId);
            });

            if (!reactions[reaction]) {
                reactions[reaction] = [];
            }
            if (!reactions[reaction].includes(userId)) {
                reactions[reaction].push(userId);
            }

            transaction.update(postRef, { reactions });
        });

        revalidatePath('/community');

        // Send notification to post author for reaction
        const postDoc = await postRef.get();
        const postData = postDoc.data();
        if (postData?.authorId && postData.authorId !== userId) {
            const reactorDoc = await adminDb.collection('users').doc(userId).get();
            const reactorData = reactorDoc.data();
            createNotificationAction({
                userId: postData.authorId,
                type: 'like',
                priority: 'low',
                title: 'New reaction on your post',
                message: `${reactorData?.displayName || 'Someone'} reacted ${reaction} to your post.`,
                actorId: userId,
                actorName: reactorData?.displayName,
                actorPhotoURL: reactorData?.photoURL,
                actionUrl: `/community`,
            }).catch(console.error);
        }

        return { success: true };
    } catch (error: any) {
        console.error(`Error adding reaction to post ${postId}:`, error);
        return { error: `Failed to add reaction: ${error.message}` };
    }
}

const updatePostSchema = z.object({
    idToken: z.string(),
    postId: z.string(),
    content: z.string().min(1, "Content cannot be empty."),
});

export async function updatePostAction(values: z.infer<typeof updatePostSchema>) {
    const validatedFields = updatePostSchema.safeParse(values);
    if (!validatedFields.success) return { error: 'Invalid data provided.' };

    const { idToken, postId, content } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const postRef = adminDb.collection('posts').doc(postId);
        const postSnap = await postRef.get();

        if (!postSnap.exists) {
            return { error: 'Post not found.' };
        }

        const postData = postSnap.data() as Post;
        const user = await adminAuth.getUser(decodedToken.uid);
        const userRole = user.customClaims?.role;

        if (postData.authorId !== decodedToken.uid && userRole !== 'Admin') {
            return { error: 'You do not have permission to edit this post.' };
        }

        await postRef.update({ content });
        revalidatePath('/community');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating post:", error);
        return { error: `Failed to update post: ${error.message}` };
    }
}

const deletePostSchema = z.object({
    idToken: z.string(),
    postId: z.string(),
});

export async function deletePostAction(values: z.infer<typeof deletePostSchema>) {
    const validatedFields = deletePostSchema.safeParse(values);
    if (!validatedFields.success) return { error: 'Invalid data provided.' };

    const { idToken, postId } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const postRef = adminDb.collection('posts').doc(postId);
        const postSnap = await postRef.get();

        if (!postSnap.exists) {
            return { error: 'Post not found.' };
        }

        const postData = postSnap.data() as Post;
        const user = await adminAuth.getUser(decodedToken.uid);
        const userRole = user.customClaims?.role;

        if (postData.authorId !== decodedToken.uid && userRole !== 'Admin') {
            return { error: 'You do not have permission to delete this post.' };
        }

        if (postData.media) {
            for (const mediaItem of postData.media) {
                if (mediaItem.type === 'image' || mediaItem.type === 'video' || mediaItem.type === 'pdf') {
                    try {
                        const url = new URL(mediaItem.url);
                        const path = decodeURIComponent(url.pathname.split('/').pop() || '');
                        if (path) {
                            const filePath = `posts/${postData.authorId}/${path.split('?')[0]}`;
                            await adminStorage.file(filePath).delete();
                        }
                    } catch (storageError) {
                        console.error(`Failed to delete media file from storage: ${mediaItem.url}`, storageError);
                    }
                }
            }
        }

        await postRef.delete();
        revalidatePath('/community');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting post:", error);
        return { error: `Failed to delete post: ${error.message}` };
    }
}

const createCommentSchema = z.object({
    idToken: z.string(),
    postId: z.string(),
    parentId: z.string().nullable().optional(),
    content: z.string().min(1, "Comment cannot be empty."),
    commentId: z.string().optional(),
});

export async function createCommentAction(values: z.infer<typeof createCommentSchema>) {
    const validatedFields = createCommentSchema.safeParse(values);
    if (!validatedFields.success) return { error: 'Invalid comment data.' };

    const { idToken, postId, parentId, content, commentId } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const limited = await checkActionLimit('comment', decodedToken.uid);
        if (limited) return { error: limited };
        const user = await adminAuth.getUser(decodedToken.uid);
        const postRef = adminDb.collection('posts').doc(postId);

        const commentData = {
            postId,
            parentId: parentId || null,
            authorId: user.uid,
            authorName: user.displayName || 'Anonymous',
            authorAvatarUrl: user.photoURL || '',
            content,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        const commentsCollection = postRef.collection('comments');

        if (commentId) {
            await commentsCollection.doc(commentId).set(commentData);
        } else {
            await commentsCollection.add(commentData);
        }

        await postRef.update({ commentsCount: admin.firestore.FieldValue.increment(1) });

        revalidatePath('/community');

        // Send notification to post author for new comment
        const postDoc = await postRef.get();
        const postData = postDoc.data();
        if (postData?.authorId && postData.authorId !== user.uid) {
            createNotificationAction({
                userId: postData.authorId,
                type: 'comment',
                priority: 'medium',
                title: 'New comment on your post',
                message: `${user.displayName || 'Someone'} commented: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}"`,
                actorId: user.uid,
                actorName: user.displayName || 'Someone',
                actorPhotoURL: user.photoURL || undefined,
                actionUrl: `/community`,
            }).catch(console.error);
        }

        return { success: true };
    } catch (error: any) {
        console.error('Error creating comment:', error);
        return { error: `Failed to create comment: ${error.message}` };
    }
}

const profileActionSchema = z.object({
    idToken: z.string(),
    name: z.string().min(2, 'Name must be at least 2 characters.'),
    email: z.string().email('Please enter a valid email.'),
    farmName: z.string().optional(),
    farmLocation: z.string().optional(),
    mainCrops: z.string().optional(),
});

export async function updateProfileAction(values: z.infer<typeof profileActionSchema>) {
    const validatedFields = profileActionSchema.safeParse(values);
    if (!validatedFields.success) return { error: 'Invalid profile data.' };

    const { idToken, name, email, ...crmData } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        const uid = decodedToken.uid;

        // Update Auth
        await adminAuth.updateUser(uid, { displayName: name, email });

        // Update Firestore
        const userDocRef = adminDb.collection('users').doc(uid);
        const dataToUpdate: Record<string, any> = {
            displayName: name,
            email: email,
            farmName: crmData.farmName || '',
            farmLocation: crmData.farmLocation || '',
            mainCrops: crmData.mainCrops ? crmData.mainCrops.split(',').map(s => s.trim()) : [],
        };
        await userDocRef.set(dataToUpdate, { merge: true });

        revalidatePath('/settings');
        revalidatePath('/(dashboard)/layout', 'layout');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating profile:", error);
        return { error: `Failed to update profile: ${error.message}` };
    }
}

const passwordFormSchema = z.object({
    idToken: z.string(),
    newPassword: z.string().min(6),
});

export async function changePasswordAction(values: z.infer<typeof passwordFormSchema>) {
    const validatedFields = passwordFormSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: 'Invalid password data.' };
    }

    const { idToken, newPassword } = validatedFields.data;

    try {
        const decodedToken = await adminAuth.verifyIdToken(idToken);
        await adminAuth.updateUser(decodedToken.uid, { password: newPassword });
        return { success: true };
    } catch (error: any) {
        console.error('Error changing password:', error);
        // Provide a more generic error message for security.
        if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
            return { error: 'Authentication failed. Please check your current password.' };
        }
        return { error: `Failed to change password: ${error.message}` };
    }
}

export async function incrementPostViewAction(idToken: string, postId: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    if (!postId) return { error: 'Post ID is required.' };
    try {
        const postRef = adminDb.collection('posts').doc(postId);
        await postRef.update({
            views: admin.firestore.FieldValue.increment(1)
        });
        // No need to revalidate here as it's a non-critical background update
        return { success: true };
    } catch (error: any) {
        console.error(`Error incrementing view count for post ${postId}:`, error);
        // Fail silently, not critical for user
        return { error: `Failed to update view count: ${error.message}` };
    }
}

export async function incrementPostReshareCountAction(idToken: string, postId: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    if (!postId) return { error: 'Post ID is required.' };
    try {
        const postRef = adminDb.collection('posts').doc(postId);
        await postRef.update({
            reshareCount: admin.firestore.FieldValue.increment(1)
        });
        revalidatePath('/community');
        return { success: true };
    } catch (error: any) {
        console.error(`Error incrementing reshare count for post ${postId}:`, error);
        return { error: `Failed to update reshare count: ${error.message}` };
    }
}

// getOrCreateChat lives in '@/app/actions/chat-actions' (verified caller). The legacy duplicate here was removed.

// Comment Like Action
const toggleCommentLikeSchema = z.object({
    postId: z.string().min(1),
    commentId: z.string().min(1),
    userId: z.string().min(1),
});

export async function toggleCommentLikeAction(idToken: string, values: Omit<z.infer<typeof toggleCommentLikeSchema>, 'userId'>) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const validatedFields = toggleCommentLikeSchema.safeParse({ ...values, userId: caller.uid });
    if (!validatedFields.success) {
        return { error: 'Invalid data for liking a comment.' };
    }

    const { postId, commentId, userId } = validatedFields.data;

    try {
        console.log(`[toggleCommentLikeAction] Toggling like for comment ${commentId} by user ${userId}`);
        const commentRef = adminDb.collection('posts').doc(postId).collection('comments').doc(commentId);

        await adminDb.runTransaction(async (transaction) => {
            const commentDoc = await transaction.get(commentRef);
            if (!commentDoc.exists) {
                throw new Error("Comment not found.");
            }

            const commentData = commentDoc.data();
            const likedBy = commentData?.likedBy || [];

            let newLikedBy;
            if (likedBy.includes(userId)) {
                newLikedBy = likedBy.filter((id: string) => id !== userId);
            } else {
                newLikedBy = [...likedBy, userId];
            }

            transaction.update(commentRef, { likedBy: newLikedBy });
        });

        console.log(`[toggleCommentLikeAction] Like toggled. Revalidating path...`);
        revalidatePath('/community');
        return { success: true };
    } catch (error: any) {
        console.error(`Error toggling like for comment ${commentId}:`, error);
        return { error: `Failed to toggle like: ${error.message}` };
    }
}

// Comment Reaction Action
const commentReactionSchema = z.object({
    postId: z.string().min(1),
    commentId: z.string().min(1),
    userId: z.string().min(1),
    reaction: z.string().min(1),
});

export async function addCommentReactionAction(idToken: string, values: Omit<z.infer<typeof commentReactionSchema>, 'userId'>) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const validatedFields = commentReactionSchema.safeParse({ ...values, userId: caller.uid });
    if (!validatedFields.success) {
        return { error: 'Invalid data for adding a reaction.' };
    }

    const { postId, commentId, userId, reaction } = validatedFields.data;

    try {
        console.log(`[addCommentReactionAction] Adding reaction ${reaction} to comment ${commentId} by user ${userId}`);
        const commentRef = adminDb.collection('posts').doc(postId).collection('comments').doc(commentId);

        await adminDb.runTransaction(async (transaction) => {
            const commentDoc = await transaction.get(commentRef);
            if (!commentDoc.exists) {
                throw new Error("Comment not found.");
            }

            const commentData = commentDoc.data();
            const reactions = commentData?.reactions || {};

            // Remove user from all other reactions
            Object.keys(reactions).forEach(key => {
                reactions[key] = reactions[key].filter((uId: string) => uId !== userId);
            });

            // Add user to the selected reaction
            if (!reactions[reaction]) {
                reactions[reaction] = [];
            }
            if (!reactions[reaction].includes(userId)) {
                reactions[reaction].push(userId);
            }

            transaction.update(commentRef, { reactions });
        });

        console.log(`[addCommentReactionAction] Reaction added. Revalidating path...`);
        revalidatePath('/community');
        return { success: true };
    } catch (error: any) {
        console.error(`Error adding reaction to comment ${commentId}:`, error);
        return { error: `Failed to add reaction: ${error.message}` };
    }
}

export async function identifyPestAction(prevState: PestIdState, formData: FormData): Promise<PestIdState> {
    // SECURITY: runs the paid Gemini model, so it requires the Pest ID feature
    const caller = await requirePermission(formData.get('idToken') as string, 'Pest ID', 'view');
    if ('error' in caller) return { error: caller.error, timestamp: Date.now() };
    const limited = await checkActionLimit('ai', caller.uid);
    if (limited) return { error: limited, timestamp: Date.now() };
    const rawInput = {
        image: formData.get('image') as string,
        description: formData.get('description') as string,
        additionalDetails: formData.get('additionalDetails') as string,
    };

    // Filter out empty strings/nulls
    const input: any = {};
    if (rawInput.image) input.image = rawInput.image;
    if (rawInput.description) input.description = rawInput.description;
    if (rawInput.additionalDetails) input.additionalDetails = rawInput.additionalDetails;

    const validatedFields = IdentifyPestInputSchema.safeParse(input);

    if (!validatedFields.success) {
        return {
            error: 'Please provide either an image or a description.',
            timestamp: Date.now(),
        };
    }

    try {
        const result = await identifyPest(validatedFields.data);
        return {
            result: result,
            timestamp: Date.now(),
        };
    } catch (error: any) {
        console.error('Pest identification error:', error);
        return {
            error: 'Failed to identify pest. Please try again.',
            timestamp: Date.now(),
        };
    }
}

// --- Pest Topics (Content) Actions ---

export interface PestTopic {
    id: string;
    name: string;
    translationKey: string;
    imageUrl?: string;
    createdAt?: any;
}

export async function getPestTopicsAction(): Promise<{ topics?: PestTopic[]; error?: string }> {
    try {
        const snapshot = await adminDb.collection('pest-topics').orderBy('name').get();
        if (snapshot.empty) {
            return { topics: [] };
        }
        const topics = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name,
                translationKey: data.translationKey,
                imageUrl: data.imageUrl,
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
                updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : null,
            } as PestTopic;
        });
        return { topics };
    } catch (error: any) {
        console.error("Error fetching pest topics:", error);
        return { error: 'Failed to fetch pest topics.' };
    }
}

export async function deletePestTopicAction(idToken: string, id: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Pests', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) return { error: 'Topic ID is required.' };

    try {
        const docRef = adminDb.collection('pest-topics').doc(id);
        const docSnap = await docRef.get();

        if (docSnap.exists) {
            const data = docSnap.data();
            if (data?.imageUrl) {
                try {
                    // Try to delete image from storage
                    const url = new URL(data.imageUrl);
                    const path = decodeURIComponent(url.pathname.split('/').pop() || '');
                    if (path) {
                        // Assuming standard path structure, but might need adjustment based on how it's saved
                        // For simplicity, we'll try to delete by full path or reference if possible
                        const bucket = adminStorage;
                        const fileName = `pest-topics/${id}/${path.split('?')[0]}`; // Verify path logic
                        // Actually, let's just delete the doc first. Storage cleanup is secondary.
                    }
                } catch (e) {
                    console.warn("Failed to delete image for topic", id, e);
                }
            }
        }

        await docRef.delete();
        revalidatePath('/pests/content');
        return { success: true };
    } catch (error: any) {
        console.error(`Error deleting pest topic ${id}:`, error);
        return { error: 'Failed to delete pest topic.' };
    }
}

export async function createOrUpdatePestTopicAction(idToken: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Pests', 'edit');
    if ('error' in caller) return { error: caller.error };
    const id = formData.get('id') as string;
    const name = formData.get('name') as string;
    const translationKey = formData.get('translationKey') as string;
    const imageFile = formData.get('image') as File | null;

    if (!name || !translationKey) {
        return { error: 'Name and Translation Key are required.' };
    }

    try {
        const collectionRef = adminDb.collection('pest-topics');
        let docRef;

        if (id) {
            docRef = collectionRef.doc(id);
        } else {
            docRef = collectionRef.doc();
        }

        let imageUrl = undefined;
        if (imageFile && imageFile.size > 0) {
            const buffer = Buffer.from(await imageFile.arrayBuffer());
            const fileName = `pest-topics/${docRef.id}/${Date.now()}_${imageFile.name}`;
            const file = adminStorage.file(fileName);

            await file.save(buffer, {
                metadata: { contentType: imageFile.type },
                public: true, // Make public? Or use signed URL? Setup assumes public read usually.
            });

            // Make file public explicitly if needed, or rely on rules
            try { await file.makePublic(); } catch (e) { }

            imageUrl = file.publicUrl();
        }

        const data: any = {
            name,
            translationKey,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        if (imageUrl) {
            data.imageUrl = imageUrl;
        } else if (!id) {
            // Creating new without image?
        }

        if (id) {
            await docRef.update(data);
        } else {
            data.createdAt = admin.firestore.FieldValue.serverTimestamp();
            await docRef.set(data);
        }

        revalidatePath('/pests/content');
        return { success: true };
    } catch (error: any) {
        console.error("Error saving pest topic:", error);
        return { error: `Failed to save pest topic: ${error.message}` };
    }
}

export async function seedPestTopicsAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const initialTopics = [
        { name: 'Generalidades', translationKey: 'GENERALIDADES', icon: 'clipboard' }, // Placeholder icon names
        { name: 'Morfología', translationKey: 'Morfología', icon: 'mushroom' },
        { name: 'Ciclo de vida', translationKey: 'Ciclo_de_vida', icon: 'recycle' },
        { name: 'Ciclo de enfermedad', translationKey: 'Ciclo_de_enfermedad', icon: 'biohazard' },
        { name: 'Daño que causa', translationKey: 'Daño_que_causa', icon: 'leaf-damage' },
        { name: 'Aislamiento', translationKey: 'Aislamiento', icon: 'chart-line' },
        { name: 'Condiciones favorables', translationKey: 'Condiciones_favorables', icon: 'thermometer' },
        { name: 'Manejo integrado', translationKey: 'Manejo_integrado', icon: 'farmer' }, // Placeholders
    ];
    // This is just a helper, manual creation is preferred for images.
    return { success: true, message: "Use the UI to create topics with images." };
}

// --- Replacement Pest Creation (With Duplicate Check) ---

// --- Replacement Pest Creation (With Duplicate Check) ---

export async function createPestAction(idToken: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Pests', 'edit');
    if ('error' in caller) return { error: caller.error };
    const scientificName = formData.get('scientificName') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const type = formData.get('type') as string;
    const severity = formData.get('severity') as string;
    const commonNamesStr = formData.get('commonNames') as string; // Comma separated or JSON
    const affectedCropsStr = formData.get('affectedCrops') as string;

    // Images
    const imageFiles = formData.getAll('images') as File[];

    if (!scientificName || !description || !category || !type) {
        return { error: 'Missing required fields.' };
    }

    try {
        const pestsRef = adminDb.collection('pests');
        const duplicateSnapshot = await pestsRef.where('scientificName', '==', scientificName).get();
        if (!duplicateSnapshot.empty) {
            return { error: `Pest "${scientificName}" already exists.` };
        }

        const docRef = pestsRef.doc();
        const imageUrls: string[] = [];

        // Upload Images
        if (imageFiles && imageFiles.length > 0) {
            for (const file of imageFiles) {
                if (file.size > 0) {
                    const buffer = Buffer.from(await file.arrayBuffer());
                    const fileName = `pests/${docRef.id}/${Date.now()}_${file.name}`;
                    const storageFile = adminStorage.file(fileName);
                    await storageFile.save(buffer, {
                        metadata: { contentType: file.type },
                        public: true,
                    });
                    try { await storageFile.makePublic(); } catch (e) { }
                    imageUrls.push(storageFile.publicUrl());
                }
            }
        }

        let commonNames: string[] = [];
        if (commonNamesStr) {
            commonNames = commonNamesStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
        }

        let affectedCrops: string[] = [];
        if (affectedCropsStr) {
            affectedCrops = affectedCropsStr.split(',').map(s => s.trim()).filter(s => s.length > 0);
        }

        const newPest: any = {
            scientificName,
            description,
            category,
            type,
            severity: severity || 'Medium',
            commonNames,
            affectedCrops,
            images: imageUrls,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        await docRef.set(newPest);
        revalidatePath('/pests');
        return { success: true };

    } catch (error: any) {
        console.error("Error creating pest:", error);
        return { error: `Failed to create pest: ${error.message}` };
    }
}



