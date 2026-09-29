

'use server';

import admin, { isFirebaseAdminInitialized, adminStorage } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export interface GalleryImage {
    url: string;
    name: string;
    description?: string;
}

export interface SubTopic {
  id: string;
  name: string;
  level: number;
  parentId: string | null;
  order: number;
  category?: string;
  status?: string;
  coverImageUrl?: string;
  galleryImageUrls?: GalleryImage[];
  translationKey?: string;
  isContent?: boolean;
  description?: string;
}

async function uploadImageAndGetUrl(topicId: string, subTopicId: string, image: File, folder: 'cover' | 'gallery'): Promise<string | null> {
  if (!image || image.size === 0 || !adminStorage) {
    return null;
  }
  
  try {
    const bucket = adminStorage;
    const filePath = `topics/${topicId}/subtopics/${subTopicId}/${folder}/${Date.now()}_${image.name}`;
    const fileBuffer = Buffer.from(await image.arrayBuffer());

    const file = bucket.file(filePath);
    await file.save(fileBuffer, {
      metadata: { contentType: image.type },
    });

    const signedUrls = await file.getSignedUrl({
      action: 'read',
      expires: '03-09-2491',
    });
    return signedUrls[0];
  } catch (error) {
    console.error(`Error uploading subtopic ${folder} image:`, error);
    return null;
  }
}


export async function getSubTopics(topicId: string): Promise<{ subTopics?: SubTopic[]; error?: string; }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    if (!topicId) {
        return { error: 'Topic ID is required.' };
    }

    try {
        const db = admin.firestore();
        const subTopicsSnapshot = await db.collection('topics').doc(topicId).collection('subtopics').orderBy('order').get();
        
        if (subTopicsSnapshot.empty) {
            return { subTopics: [] };
        }

        const subTopics: SubTopic[] = subTopicsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name || data.title,
                level: data.level,
                parentId: data.parentId,
                order: data.order,
                category: data.category,
                status: data.status,
                coverImageUrl: data.coverImageUrl,
                galleryImageUrls: data.galleryImageUrls || [],
                translationKey: data.translationKey,
                isContent: data.isContent || false,
                description: data.description,
            };
        });
        
        return { subTopics };
    } catch (error: any) {
        console.error(`Error fetching subtopics for topic ${topicId}:`, error);
        return { error: 'Failed to fetch sub-topics from Firestore.' };
    }
}

const createSubTopicSchema = z.object({
  topicId: z.string().min(1),
  parentId: z.string().nullable().optional(),
  title: z.string().min(1, 'Name is required.'),
  category: z.string().min(1),
  status: z.string(),
  isContent: z.boolean(),
  translationKey: z.string().optional(),
  coverImage: z.any().optional(),
  description: z.string().optional(),
});

export async function createSubTopicAction(idToken: string, formData: FormData): Promise<{ success?: boolean; error?: string; }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    const rawData: any = Object.fromEntries(formData.entries());
    rawData.isContent = rawData.isContent === 'true';
    rawData.parentId = rawData.parentId === 'null' || rawData.parentId === '' ? null : rawData.parentId;
    
    const validatedFields = createSubTopicSchema.safeParse({
        ...rawData,
        coverImage: formData.get('coverImage') instanceof File ? formData.get('coverImage') : undefined,
    });

    if (!validatedFields.success) {
        const errorMessage = "Invalid data provided: " + JSON.stringify(validatedFields.error.flatten().fieldErrors, null, 2);
        console.error("Validation Error:", validatedFields.error.flatten());
        return { error: errorMessage };
    }

    const { topicId, parentId, title, coverImage, ...subTopicData } = validatedFields.data;
    const db = admin.firestore();
    const subTopicsCollection = db.collection('topics').doc(topicId).collection('subtopics');

    try {
        let level = 1;
        if (parentId) {
            const parentDoc = await subTopicsCollection.doc(parentId).get();
            if (!parentDoc.exists) return { error: 'Parent sub-topic not found.' };
            const parentData = parentDoc.data();
            if (parentData) level = parentData.level + 1;
        }
        
        const siblingsSnapshot = await subTopicsCollection.where('parentId', '==', parentId || null).get();
        const newOrder = siblingsSnapshot.size;

        const newSubTopicRef = subTopicsCollection.doc();
        
        let coverImageUrl: string | null = null;
        if (coverImage) {
           coverImageUrl = await uploadImageAndGetUrl(topicId, newSubTopicRef.id, coverImage, 'cover');
        }

        await newSubTopicRef.set({
            ...subTopicData,
            name: title,
            title: title, 
            parentId: parentId || null,
            level,
            order: newOrder,
            coverImageUrl: coverImageUrl || '',
            galleryImageUrls: [],
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        revalidatePath(`/topics/${topicId}`);
        return { success: true };
    } catch (error: any) {
        const errorMessage = `Failed to create sub-topic in Firestore: ${error.message}`;
        console.error('Error creating sub-topic:', error);
        return { error: errorMessage };
    }
}


const updateSubTopicSchema = z.object({
  topicId: z.string().min(1),
  subTopicId: z.string().min(1),
  title: z.string().min(1, 'Name is required.'),
  category: z.string().min(1),
  status: z.string(),
  isContent: z.boolean(),
  translationKey: z.string().optional(),
  coverImage: z.any().optional(),
  description: z.string().optional(),
});

export async function updateSubTopicAction(idToken: string, formData: FormData): Promise<{ success?: boolean; error?: string; }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    const rawData: any = Object.fromEntries(formData.entries());
    rawData.isContent = rawData.isContent === 'true';
    rawData.coverImage = formData.get('coverImage') instanceof File ? formData.get('coverImage') : undefined;

    const validatedFields = updateSubTopicSchema.safeParse(rawData);

    if (!validatedFields.success) {
        const errorMessage = "Invalid data for update: " + JSON.stringify(validatedFields.error.flatten().fieldErrors, null, 2);
        console.error("Validation Error:", validatedFields.error.flatten());
        return { error: errorMessage };
    }

    const { topicId, subTopicId, coverImage, title, ...subTopicData } = validatedFields.data;
    const db = admin.firestore();
    
    try {
        let coverImageUrl = formData.get('coverImageUrl_existing') as string || null;
        if (coverImage && coverImage.size > 0) {
            coverImageUrl = await uploadImageAndGetUrl(topicId, subTopicId, coverImage, 'cover');
        }

        await db.collection('topics').doc(topicId).collection('subtopics').doc(subTopicId).update({
            ...subTopicData,
            name: title,
            title: title,
            coverImageUrl: coverImageUrl,
            isContent: subTopicData.isContent,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        revalidatePath(`/topics/${topicId}`);
        return { success: true };

    } catch (error: any) {
        const errorMessage = `Failed to update sub-topic: ${error.message}`;
        console.error('Error updating sub-topic:', error);
        return { error: errorMessage };
    }
}


export async function deleteSubTopicAction(idToken: string, topicId: string, subTopicId: string): Promise<{ success?: boolean; error?: string; }> {
    const caller = await requirePermission(idToken, 'Topics', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    if (!topicId || !subTopicId) {
        return { error: 'Topic ID and Sub-Topic ID are required.' };
    }
    
    const db = admin.firestore();

    try {
        const allChildrenIds: string[] = [];
        const queue: string[] = [subTopicId];

        while(queue.length > 0) {
            const currentId = queue.shift()!;
            allChildrenIds.push(currentId);

            const childrenSnapshot = await db.collection('topics').doc(topicId).collection('subtopics').where('parentId', '==', currentId).get();
            childrenSnapshot.forEach(doc => queue.push(doc.id));
        }

        const batch = db.batch();
        const subtopicsCollection = db.collection('topics').doc(topicId).collection('subtopics');
        allChildrenIds.forEach(id => {
            batch.delete(subtopicsCollection.doc(id));
        });
        
        await batch.commit();
        
        revalidatePath(`/topics/${topicId}`);
        return { success: true };

    } catch (error: any) {
        const errorMessage = `Failed to delete sub-topic: ${error.message}`;
        console.error('Error deleting sub-topic:', error);
        return { error: errorMessage };
    }
}

export async function updateSubTopicStatusAction(
    idToken: string,
  topicId: string, 
  subTopicId: string, 
  status: 'Published' | 'Draft'
): Promise<{ success?: boolean; error?: string; }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    if (!topicId || !subTopicId || !status) {
        return { error: 'Missing required parameters.' };
    }
    
    const db = admin.firestore();
    try {
        await db.collection('topics').doc(topicId).collection('subtopics').doc(subTopicId).update({
            status: status,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        
        revalidatePath(`/topics/${topicId}`);
        return { success: true };
    } catch (error: any) {
        console.error(`Error updating sub-topic status:`, error);
        return { error: `Failed to update status: ${error.message}` };
    }
}


export async function uploadImageToSubtopicGalleryAction(idToken: string, formData: FormData): Promise<{ success?: boolean; error?: string; }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    const topicId = formData.get('topicId') as string;
    const subTopicId = formData.get('subTopicId') as string;
    const image = formData.get('image') as File;
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;

    if (!topicId || !subTopicId || !image || !name) {
        return { error: 'Missing required fields for gallery upload (topic, subtopic, image, name).' };
    }
    
    try {
        const imageUrl = await uploadImageAndGetUrl(topicId, subTopicId, image, 'gallery');

        if (!imageUrl) {
            return { error: 'Failed to upload image to storage.' };
        }

        const newImage: GalleryImage = {
            url: imageUrl,
            name: name,
            description: description || '',
        };

        const db = admin.firestore();
        await db.collection('topics').doc(topicId).collection('subtopics').doc(subTopicId).update({
            galleryImageUrls: FieldValue.arrayUnion(newImage)
        });

        revalidatePath(`/topics/${topicId}`);
        return { success: true };
    } catch (error: any) {
        console.error('Error adding image to gallery:', error);
        return { error: `Failed to add image to gallery: ${error.message}` };
    }
}

export async function deleteImageFromSubtopicGalleryAction(
    idToken: string,
    topicId: string, 
    subTopicId: string, 
    imageUrl: string
): Promise<{ success?: boolean; error?: string; }> {
    const caller = await requirePermission(idToken, 'Topics', 'delete');
    if ('error' in caller) return { error: caller.error };
     if (!topicId || !subTopicId || !imageUrl) {
        return { error: 'Missing required fields for gallery image deletion.' };
    }
    if (!adminStorage) {
      return { error: 'Storage service is not initialized.' };
    }

    try {
        const db = admin.firestore();
        const subtopicRef = db.collection('topics').doc(topicId).collection('subtopics').doc(subTopicId);
        const subtopicDoc = await subtopicRef.get();
        if (!subtopicDoc.exists) {
            return { error: 'Sub-topic not found.' };
        }

        const subtopicData = subtopicDoc.data() as SubTopic;
        const updatedGallery = (subtopicData.galleryImageUrls || []).filter(img => img.url !== imageUrl);

        // Update Firestore array
        await subtopicRef.update({
            galleryImageUrls: updatedGallery
        });
        
        const parsedUrl = new URL(imageUrl);
        const decodedPath = decodeURIComponent(parsedUrl.pathname);
        const filePath = decodedPath.match(/\/o\/(.*)/)?.[1];
        
        if (filePath) {
            await adminStorage.file(filePath).delete();
        } else {
             throw new Error('Could not determine file path from URL.');
        }
        
        revalidatePath(`/topics/${topicId}`);
        return { success: true };
    } catch (error: any) {
         console.error('Error deleting image from gallery:', error);
        return { error: `Failed to delete image from gallery: ${error.message}` };
    }
}

const updateGalleryImageSchema = z.object({
  topicId: z.string(),
  subTopicId: z.string(),
  imageUrl: z.string().url(),
  name: z.string().min(1, 'Name is required.'),
  description: z.string().optional(),
});

export async function updateImageInSubtopicGalleryAction(
    idToken: string,
  values: z.infer<typeof updateGalleryImageSchema>
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
  const validatedFields = updateGalleryImageSchema.safeParse(values);
  if (!validatedFields.success) {
    return { error: 'Invalid data provided for image update.' };
  }

  const { topicId, subTopicId, imageUrl, name, description } = validatedFields.data;
  const db = admin.firestore();

  try {
    const subtopicRef = db.collection('topics').doc(topicId).collection('subtopics').doc(subTopicId);
    const subtopicDoc = await subtopicRef.get();
    if (!subtopicDoc.exists) {
      return { error: 'Sub-topic not found.' };
    }

    const subtopicData = subtopicDoc.data() as SubTopic;
    const gallery = subtopicData.galleryImageUrls || [];

    const imageIndex = gallery.findIndex(img => img.url === imageUrl);
    if (imageIndex === -1) {
      return { error: 'Image not found in gallery.' };
    }

    const updatedGallery = gallery.map((img, index) => {
        if (index === imageIndex) {
            return { ...img, name, description: description || '' };
        }
        return img;
    });

    await subtopicRef.update({
      galleryImageUrls: updatedGallery,
    });

    revalidatePath(`/topics/${topicId}`);
    return { success: true };
  } catch (error: any) {
    console.error('Error updating gallery image metadata:', error);
    return { error: 'Failed to update image metadata.' };
  }
}

const replaceImageSchema = z.object({
  topicId: z.string(),
  subTopicId: z.string(),
  oldImageUrl: z.string().url(),
  newImage: z.instanceof(File),
});

export async function replaceImageInSubtopicGalleryAction(idToken: string, formData: FormData): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
  if (!isFirebaseAdminInitialized || !adminStorage) {
    return { error: 'Firebase services not initialized.' };
  }
  
  const rawData = {
    topicId: formData.get('topicId'),
    subTopicId: formData.get('subTopicId'),
    oldImageUrl: formData.get('oldImageUrl'),
    newImage: formData.get('newImage'),
  };
  
  const validatedFields = replaceImageSchema.safeParse(rawData);
  if (!validatedFields.success) {
    return { error: 'Invalid data for image replacement.' };
  }

  const { topicId, subTopicId, oldImageUrl, newImage } = validatedFields.data;
  const db = admin.firestore();

  try {
    // 1. Upload new image
    const newImageUrl = await uploadImageAndGetUrl(topicId, subTopicId, newImage, 'gallery');
    if (!newImageUrl) {
      return { error: 'Failed to upload new image.' };
    }

    // 2. Update Firestore document
    const subtopicRef = db.collection('topics').doc(topicId).collection('subtopics').doc(subTopicId);
    const subtopicDoc = await subtopicRef.get();
    if (!subtopicDoc.exists) {
      return { error: 'Sub-topic not found.' };
    }
    const subtopicData = subtopicDoc.data() as SubTopic;
    const gallery = subtopicData.galleryImageUrls || [];

    const updatedGallery = gallery.map(img => 
      img.url === oldImageUrl ? { ...img, url: newImageUrl } : img
    );

    await subtopicRef.update({ galleryImageUrls: updatedGallery });

    // 3. Delete old image from Storage
    const parsedUrl = new URL(oldImageUrl);
    const decodedPath = decodeURIComponent(parsedUrl.pathname);
    const oldFilePath = decodedPath.match(/\/o\/(.*)/)?.[1];
    
    if (oldFilePath) {
      await adminStorage.file(oldFilePath).delete();
    }

    revalidatePath(`/topics/${topicId}`);
    return { success: true };

  } catch (error: any) {
    console.error('Error replacing gallery image:', error);
    return { error: `Failed to replace image: ${error.message}` };
  }
}

