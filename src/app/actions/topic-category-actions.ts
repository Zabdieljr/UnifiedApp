
'use server';

import admin, { isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export interface TopicCategory {
  id: string;
  name: string;
  description?: string;
}

export async function getTopicCategoriesAction(): Promise<{ topicCategories?: TopicCategory[]; error?: string; }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    try {
        const db = admin.firestore();
        const categoriesSnapshot = await db.collection('topic-categories').orderBy('name').get();
        if (categoriesSnapshot.empty) {
            return { topicCategories: [] };
        }
        const topicCategories: TopicCategory[] = categoriesSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name,
                description: data.description,
            };
        });
        return { topicCategories };
    } catch (error: any) {
        console.error("Error fetching topic categories:", error);
        return { error: 'Failed to fetch topic categories from Firestore.' };
    }
}

const topicCategorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required.'),
  description: z.string().optional(),
});

export async function createOrUpdateTopicCategoryAction(idToken: string, values: z.infer<typeof topicCategorySchema>) {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    const validatedFields = topicCategorySchema.safeParse(values);

    if (!validatedFields.success) {
        return { error: 'Invalid data provided.' };
    }

    const { id, name, description } = validatedFields.data;
    const db = admin.firestore();

    try {
        if (id) {
            await db.collection('topic-categories').doc(id).update({ name, description: description || '' });
        } else {
            await db.collection('topic-categories').add({ name, description: description || '' });
        }
        revalidatePath('/topics/categories');
        revalidatePath('/topics');
        return { success: true };
    } catch (error: any) {
        console.error("Error saving topic category:", error);
        return { error: 'Failed to save topic category.' };
    }
}

export async function deleteTopicCategoryAction(idToken: string, id: string): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Topics', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!id) {
        return { error: 'Category ID is required.' };
    }

    const db = admin.firestore();
    try {
        await db.collection('topic-categories').doc(id).delete();
        revalidatePath('/topics/categories');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting topic category:", error);
        return { error: 'Failed to delete topic category.' };
    }
}


export async function seedTopicCategoriesAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    const db = admin.firestore();
    const batch = db.batch();

    const sampleCategories = [
        {
            name: 'Agrícola',
            description: 'Temas relacionados con el cultivo de plantas, la agronomía y la agricultura en general.',
        },
        {
            name: 'Pecuario',
            description: 'Temas relacionados con la cría y manejo de ganado y otros animales.',
        },
    ];

    try {
        const categoriesCollection = db.collection('topic-categories');
        const existingCategoriesSnapshot = await categoriesCollection.limit(1).get();
        
        if (!existingCategoriesSnapshot.empty) {
            return { success: true, message: 'Topic categories database already contains data. Seeding skipped.' };
        }

        sampleCategories.forEach(category => {
            const docRef = categoriesCollection.doc();
            batch.set(docRef, category);
        });

        await batch.commit();
        revalidatePath('/topics/categories');
        return { success: true, message: 'Topic categories database seeded successfully!' };
    } catch (error: any) {
        console.error("Error seeding topic categories:", error);
        return { error: `Failed to seed topic categories: ${error.message}` };
    }
}

