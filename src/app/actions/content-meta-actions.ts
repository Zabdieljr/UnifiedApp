
'use server';

import admin, { isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

// Content Category Actions
export interface ContentCategory {
  id: string;
  name: string;
  description?: string;
}

export async function getContentCategoriesAction(): Promise<{ categories?: ContentCategory[]; error?: string; }> {
    if (!isFirebaseAdminInitialized) return { error: 'Firebase not initialized.' };
    try {
        const snapshot = await admin.firestore().collection('content-categories').orderBy('name').get();
        if (snapshot.empty) return { categories: [] };
        return { categories: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ContentCategory)) };
    } catch (error: any) {
        return { error: `Failed to fetch content categories: ${error.message}` };
    }
}

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required.'),
  description: z.string().optional(),
});

export async function createOrUpdateContentCategoryAction(idToken: string, values: z.infer<typeof categorySchema>) {
    const caller = await requirePermission(idToken, 'Contents', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validated = categorySchema.safeParse(values);
    if (!validated.success) return { error: 'Invalid data.' };
    const { id, ...data } = validated.data;
    try {
        const collection = admin.firestore().collection('content-categories');
        if (id) {
            await collection.doc(id).update(data);
        } else {
            await collection.add(data);
        }
        revalidatePath('/contents/categories');
        revalidatePath('/contents/create');
        revalidatePath('/contents/edit/*');
        return { success: true };
    } catch (error: any) {
        return { error: `Failed to save content category: ${error.message}` };
    }
}

export async function deleteContentCategoryAction(idToken: string, id: string) {
    const caller = await requirePermission(idToken, 'Contents', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) return { error: 'ID is required.' };
    try {
        await admin.firestore().collection('content-categories').doc(id).delete();
        revalidatePath('/contents/categories');
        return { success: true };
    } catch (error: any) {
        return { error: `Failed to delete content category: ${error.message}` };
    }
}

export async function seedContentCategoriesAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const sampleData = [{ name: 'Agrícola', description: 'Contenido relacionado con la agricultura.' }];
    try {
        const collection = admin.firestore().collection('content-categories');
        const snapshot = await collection.limit(1).get();
        if (!snapshot.empty) return { success: true, message: 'Seeding skipped, data exists.' };
        
        const batch = admin.firestore().batch();
        sampleData.forEach(item => {
            const docRef = collection.doc();
            batch.set(docRef, item);
        });
        await batch.commit();
        revalidatePath('/contents/categories');
        return { success: true, message: 'Content categories seeded!' };
    } catch (error: any) {
        return { error: `Failed to seed content categories: ${error.message}` };
    }
}

// Content Type Actions
export interface ContentType {
  id: string;
  name: string;
  description?: string;
}

export async function getContentTypesAction(): Promise<{ types?: ContentType[]; error?: string; }> {
    if (!isFirebaseAdminInitialized) return { error: 'Firebase not initialized.' };
    try {
        const snapshot = await admin.firestore().collection('content-types').orderBy('name').get();
        if (snapshot.empty) return { types: [] };
        return { types: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ContentType)) };
    } catch (error: any) {
        return { error: `Failed to fetch content types: ${error.message}` };
    }
}

const typeSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required.'),
  description: z.string().optional(),
});

export async function createOrUpdateContentTypeAction(idToken: string, values: z.infer<typeof typeSchema>) {
    const caller = await requirePermission(idToken, 'Contents', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validated = typeSchema.safeParse(values);
    if (!validated.success) return { error: 'Invalid data.' };
    const { id, ...data } = validated.data;
    try {
        const collection = admin.firestore().collection('content-types');
        if (id) {
            await collection.doc(id).update(data);
        } else {
            await collection.add(data);
        }
        revalidatePath('/contents/types');
        revalidatePath('/contents/create');
        revalidatePath('/contents/edit/*');
        return { success: true };
    } catch (error: any) {
        return { error: `Failed to save content type: ${error.message}` };
    }
}

export async function deleteContentTypeAction(idToken: string, id: string) {
    const caller = await requirePermission(idToken, 'Contents', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) return { error: 'ID is required.' };
    try {
        await admin.firestore().collection('content-types').doc(id).delete();
        revalidatePath('/contents/types');
        return { success: true };
    } catch (error: any) {
        return { error: `Failed to delete content type: ${error.message}` };
    }
}

export async function seedContentTypesAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const sampleData = [
        { name: 'Frutales', description: 'Contenido sobre árboles y arbustos frutales.' },
        { name: 'Hortaliza de flor y fruto', description: 'Contenido sobre hortalizas cuyo producto es una flor o un fruto.' },
        { name: 'Hortaliza de bulbos', description: 'Contenido sobre hortalizas de bulbo como cebollas y ajos.' },
        { name: 'Tubérculos', description: 'Contenido sobre cultivos de tubérculos como papas y yucas.' },
        { name: 'Cultivos Tropicales', description: 'Contenido sobre cultivos de clima tropical.' },
    ];
    try {
        const collection = admin.firestore().collection('content-types');
        const snapshot = await collection.limit(1).get();
        if (!snapshot.empty) return { success: true, message: 'Seeding skipped, data exists.' };

        const batch = admin.firestore().batch();
        sampleData.forEach(item => {
            const docRef = collection.doc();
            batch.set(docRef, item);
        });
        await batch.commit();
        revalidatePath('/contents/types');
        return { success: true, message: 'Content types seeded!' };
    } catch (error: any) {
        return { error: `Failed to seed content types: ${error.message}` };
    }
}

