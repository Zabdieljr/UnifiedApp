
import { db } from '@/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Course } from '@/types/academy';

export const seedAcademyData = async () => {
    // Sample courses for an empty Academy (shown by "Initialize Demo Data"). Trade-focused demo set.
    const cover = (text: string) =>
        `https://placehold.co/1200x675/0b1220/facc15/png?text=${encodeURIComponent(text)}&font=montserrat`;
    const courses: Partial<Course>[] = [
        {
            id: 'nec-code-update-essentials',
            title: 'NEC Code Update Essentials',
            description: 'The code changes that matter on the job: what changed, why it changed, and how to pass inspection the first time.',
            thumbnailUrl: cover('NEC Code Update'),
            price: 0,
            currency: 'USD',
            level: 'Beginner',
            duration: '2h 15m',
            instructor: { name: 'Mike Reynolds, Master Electrician', avatarUrl: 'https://github.com/shadcn.png' },
            tags: ['NEC', 'Code'],
            isPublished: true,
            modules: [
                {
                    id: 'm1',
                    title: 'What Changed',
                    lessons: [
                        { id: 'l1', title: 'Why Code Updates Matter', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', duration: '10:00', isFree: true },
                        { id: 'l2', title: 'GFCI and AFCI Requirements', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', duration: '15:20', isFree: true },
                        { id: 'l3', title: 'Code Change Checklist', type: 'pdf', url: '#', duration: '5 min read' },
                    ]
                },
                {
                    id: 'm2',
                    title: 'On the Job',
                    lessons: [
                        { id: 'l4', title: 'Services and Panels', type: 'video', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', duration: '8:45' },
                        { id: 'l5', title: 'Passing Inspection the First Time', type: 'video', url: '#', duration: '12:00' },
                    ]
                }
            ]
        },
        {
            id: 'arc-flash-safety',
            title: 'Arc Flash & Electrical Safety',
            description: 'Recognize arc flash hazards, choose the right PPE, and apply lockout/tagout so every crew member goes home safe.',
            thumbnailUrl: cover('Arc Flash Safety'),
            price: 49,
            currency: 'USD',
            level: 'Intermediate',
            duration: '4h 30m',
            instructor: { name: 'Dana Brooks, Safety Director', avatarUrl: 'https://github.com/shadcn.png' },
            tags: ['Safety', 'PPE'],
            isPublished: true,
            modules: [
                {
                    id: 'm1',
                    title: 'Hazard Awareness',
                    lessons: [
                        { id: 'l1', title: 'Understanding Arc Flash', type: 'video', url: '#', duration: '12:00', isFree: true },
                    ]
                }
            ]
        },
        {
            id: 'ev-charger-installation',
            title: 'EV Charger Installation for Contractors',
            description: 'Load calculations, permits, and step-by-step installation of residential and commercial EV chargers.',
            thumbnailUrl: cover('EV Charger Installation'),
            price: 199,
            currency: 'USD',
            level: 'Advanced',
            duration: '8h 00m',
            instructor: { name: 'Carlos Mendez, Electrical Contractor', avatarUrl: 'https://github.com/shadcn.png' },
            tags: ['EV', 'Installation'],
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
