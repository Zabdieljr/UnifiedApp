
import { db } from '@/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Course } from '@/types/academy';

export const seedAcademyData = async () => {
    const courses: Partial<Course>[] = [
        {
            id: 'pest-control-mastery',
            title: 'Advanced Pest Control Mastery',
            description: 'Learn identifying and controlling garden pests with organic methods directly from master gardeners.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?q=80&w=2664&auto=format&fit=crop',
            price: 0,
            currency: 'USD',
            level: 'Beginner',
            duration: '2h 15m',
            instructor: { name: 'Dr. Sarah Green', avatarUrl: 'https://github.com/shadcn.png' },
            tags: ['Gardening', 'Pests'],
            isPublished: true,
            modules: [
                {
                    id: 'm1',
                    title: 'Foundations of Pest ID',
                    lessons: [
                        { id: 'l1', title: 'Why Identification Matters', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', duration: '10:00', isFree: true },
                        { id: 'l2', title: 'Common Garden Villains', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', duration: '15:20', isFree: true },
                        { id: 'l3', title: 'Pest ID Checklist', type: 'pdf', url: '#', duration: '5 min read' },
                    ]
                },
                {
                    id: 'm2',
                    title: 'Organic Control Methods',
                    lessons: [
                        { id: 'l4', title: 'Neem Oil Mysteries', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', duration: '8:45' },
                        { id: 'l5', title: 'Beneficial Insects', type: 'video', url: '#', duration: '12:00' },
                    ]
                }
            ]
        },
        {
            id: 'soil-science-101',
            title: 'Sustainable Soil Science 101',
            description: 'Understand the chemistry of your soil and how to build a thriving ecosystem for your plants.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?q=80&w=2670&auto=format&fit=crop',
            price: 49,
            currency: 'USD',
            level: 'Intermediate',
            duration: '4h 30m',
            instructor: { name: 'Mark Rivers', avatarUrl: 'https://github.com/shadcn.png' },
            tags: ['Soil', 'Science'],
            isPublished: true,
            modules: [
                {
                    id: 'm1',
                    title: 'Soil Composition',
                    lessons: [
                        { id: 'l1', title: 'Sand, Silt, and Clay', type: 'video', url: '#', duration: '12:00', isFree: true },
                    ]
                }
            ]
        },
        {
            id: 'vertical-farming',
            title: 'Vertical Farming Future',
            description: 'Complete guide to setting up high-yield vertical farms in small urban spaces.',
            thumbnailUrl: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?q=80&w=2670&auto=format&fit=crop',
            price: 199,
            currency: 'USD',
            level: 'Advanced',
            duration: '8h 00m',
            instructor: { name: 'Elena Vodova', avatarUrl: 'https://github.com/shadcn.png' },
            tags: ['Technology', 'Farming'],
            isPublished: true,
            modules: []
        }
    ];

    for (const course of courses) {
        await setDoc(doc(db, 'courses', course.id!), {
            ...course,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });
    }

    return true;
};
