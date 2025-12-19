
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
    serverTimestamp,
    arrayUnion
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
    async markLessonComplete(userId: string, courseId: string, lessonId: string, totalLessons: number): Promise<void> {
        try {
            const enrollmentRef = doc(db, USERS_COLLECTION, userId, 'enrollments', courseId);
            const enrollmentSnap = await getDoc(enrollmentRef);

            if (!enrollmentSnap.exists()) return;

            const currentData = enrollmentSnap.data() as Enrollment;
            const completedLessons = currentData.completedLessons || [];

            if (!completedLessons.includes(lessonId)) {
                const newCompletedLessons = [...completedLessons, lessonId];
                const progress = (newCompletedLessons.length / totalLessons) * 100;

                await updateDoc(enrollmentRef, {
                    completedLessons: arrayUnion(lessonId),
                    progress: progress,
                    isCompleted: progress === 100,
                    lastAccessedAt: serverTimestamp()
                });
            }
        } catch (error) {
            console.error('Error updating progress:', error);
        }
    }
};
