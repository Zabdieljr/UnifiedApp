
import { db } from '@/firebase'; // Assuming firebase export exists
import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    setDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
    arrayUnion,
    addDoc
} from 'firebase/firestore';
import { Course, Enrollment, Lesson } from '@/types/academy';

const COURSES_COLLECTION = 'courses';
const USERS_COLLECTION = 'users';

export const academyService = {
    // Fetch all published courses
    async getCourses(): Promise<Course[]> {
        try {
            const q = query(
                collection(db, COURSES_COLLECTION),
                where('isPublished', '==', true)
                // orderBy('createdAt', 'desc') // Requires index
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
        } catch (error) {
            console.error('Error fetching courses:', error);
            return [];
        }
    },

    // Fetch ALL courses (including unpublished) for studio
    async getAllCourses(): Promise<Course[]> {
        try {
            const snapshot = await getDocs(collection(db, COURSES_COLLECTION));
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
        } catch (error) {
            console.error('Error fetching all courses:', error);
            return [];
        }
    },

    // Get single course by ID
    async getCourseById(courseId: string): Promise<Course | null> {
        try {
            const docRef = doc(db, COURSES_COLLECTION, courseId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                return { id: docSnap.id, ...docSnap.data() } as Course;
            }
            return null;
        } catch (error) {
            console.error('Error fetching course:', error);
            return null;
        }
    },

    // Create a new course
    async createCourse(courseData: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>): Promise<string | null> {
        try {
            const docRef = await addDoc(collection(db, COURSES_COLLECTION), {
                ...courseData,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            });
            return docRef.id;
        } catch (error) {
            console.error('Error creating course:', error);
            return null;
        }
    },

    // Update an existing course
    async updateCourse(courseId: string, updates: Partial<Course>): Promise<boolean> {
        try {
            const docRef = doc(db, COURSES_COLLECTION, courseId);
            await updateDoc(docRef, {
                ...updates,
                updatedAt: serverTimestamp()
            });
            return true;
        } catch (error) {
            console.error('Error updating course:', error);
            return false;
        }
    },

    // Delete a course
    async deleteCourse(courseId: string): Promise<boolean> {
        try {
            await deleteDoc(doc(db, COURSES_COLLECTION, courseId));
            return true;
        } catch (error) {
            console.error('Error deleting course:', error);
            return false;
        }
    },

    // Publish a course
    async publishCourse(courseId: string): Promise<boolean> {
        return this.updateCourse(courseId, { isPublished: true });
    },

    // Unpublish a course
    async unpublishCourse(courseId: string): Promise<boolean> {
        return this.updateCourse(courseId, { isPublished: false });
    },

    // Get user enrollment for a course
    async getEnrollment(userId: string, courseId: string): Promise<Enrollment | null> {
        try {
            const docRef = doc(db, USERS_COLLECTION, userId, 'enrollments', courseId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                return docSnap.data() as Enrollment;
            }
            return null;
        } catch (error) {
            console.error('Error fetching enrollment:', error);
            return null;
        }
    },

    // Enroll a user in a course
    async enrollUser(userId: string, courseId: string): Promise<boolean> {
        try {
            const enrollmentRef = doc(db, USERS_COLLECTION, userId, 'enrollments', courseId);
            const enrollment: Enrollment = {
                userId,
                courseId,
                progress: 0,
                completedLessons: [],
                enrolledAt: serverTimestamp(),
                lastAccessedAt: serverTimestamp(),
                isCompleted: false
            };
            await setDoc(enrollmentRef, enrollment);
            return true;
        } catch (error) {
            console.error('Error enrolling user:', error);
            return false;
        }
    },

    // Update progress (mark lesson as complete)
    async markLessonComplete(userId: string, courseId: string, lessonId: string, totalLessons: number): Promise<{ certificateId?: string }> {
        try {
            const enrollmentRef = doc(db, USERS_COLLECTION, userId, 'enrollments', courseId);
            const enrollmentSnap = await getDoc(enrollmentRef);

            if (!enrollmentSnap.exists()) return {};

            const currentData = enrollmentSnap.data() as Enrollment;
            const completedLessons = currentData.completedLessons || [];

            if (!completedLessons.includes(lessonId)) {
                const newCompletedLessons = [...completedLessons, lessonId];
                const progress = (newCompletedLessons.length / totalLessons) * 100;
                const isNowCompleted = progress === 100;

                const updateData: any = {
                    completedLessons: arrayUnion(lessonId),
                    progress: progress,
                    isCompleted: isNowCompleted,
                    lastAccessedAt: serverTimestamp()
                };

                // Generate and persist certificate data if course just completed
                if (isNowCompleted && !currentData.certificateId) {
                    const certificateId = `CERT-${courseId.slice(0, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
                    updateData.certificateId = certificateId;
                    updateData.completedAt = serverTimestamp();

                    await updateDoc(enrollmentRef, updateData);
                    return { certificateId };
                }

                await updateDoc(enrollmentRef, updateData);
            }

            // Return existing certificate if course was already completed
            if (currentData.certificateId) {
                return { certificateId: currentData.certificateId };
            }

            return {};
        } catch (error) {
            console.error('Error updating progress:', error);
            return {};
        }
    },

    // Get all enrollments for a user
    async getUserEnrollments(userId: string): Promise<Enrollment[]> {
        try {
            const enrollmentsRef = collection(db, USERS_COLLECTION, userId, 'enrollments');
            const snapshot = await getDocs(enrollmentsRef);
            return snapshot.docs.map(doc => ({ courseId: doc.id, ...doc.data() } as Enrollment));
        } catch (error) {
            console.error('Error fetching user enrollments:', error);
            return [];
        }
    },

    // Get global stats for studio dashboard
    async getGlobalStats(): Promise<{ totalStudents: number }> {
        try {
            // Count unique users who have at least one enrollment
            // This queries all users and checks for enrollments subcollection
            // For large scale, consider maintaining a counter document
            const usersSnapshot = await getDocs(collection(db, USERS_COLLECTION));
            let totalStudents = 0;

            for (const userDoc of usersSnapshot.docs) {
                const enrollmentsRef = collection(db, USERS_COLLECTION, userDoc.id, 'enrollments');
                const enrollmentsSnap = await getDocs(enrollmentsRef);
                if (!enrollmentsSnap.empty) {
                    totalStudents++;
                }
            }

            return { totalStudents };
        } catch (error) {
            console.error('Error fetching global stats:', error);
            return { totalStudents: 0 };
        }
    }
};

