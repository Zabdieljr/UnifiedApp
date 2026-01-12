export type LessonType = 'video' | 'pdf' | 'audio' | 'link';

export interface Lesson {
    id: string;
    title: string;
    description?: string;
    type: LessonType;
    url: string; // Video URL, PDF URL, etc.
    duration?: string; // e.g. "10:00"
    isFree?: boolean; // Can be viewed even if course is paid/not enrolled
}

export interface Module {
    id: string;
    title: string;
    description?: string;
    lessons: Lesson[];
}

export interface Course {
    id: string;
    title: string;
    description: string;
    thumbnailUrl: string;
    instructor: {
        name: string;
        avatarUrl?: string;
    };
    price: number;
    currency: string;
    level: 'Beginner' | 'Intermediate' | 'Advanced';
    category?: string; // e.g. 'Programming', 'Agriculture', 'Design'
    duration: string;
    tags: string[];
    isPublished: boolean;
    modules: Module[];
    createdAt: any; // Firestore Timestamp
    updatedAt: any; // Firestore Timestamp
}

export interface Enrollment {
    userId: string;
    courseId: string;
    progress: number; // 0-100
    completedLessons: string[]; // Array of lesson IDs
    enrolledAt: any;
    lastAccessedAt: any;
    isCompleted: boolean;
    certificateId?: string; // Unique certificate identifier
    certificateUrl?: string;
    completedAt?: any; // When the course was completed
}
