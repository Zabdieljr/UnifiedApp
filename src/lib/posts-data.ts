

import { Post } from '@/components/community/post-card';

// Note: In a real app, timestamps would be dynamic.
const now = new Date();
const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);

const toTimestamp = (date: Date) => ({
  seconds: Math.floor(date.getTime() / 1000),
  nanoseconds: 0,
});

export const demoPosts: Post[] = [
  {
    id: 'post-1',
    authorId: 'user-1',
    authorName: 'Dr. Isabella Montoya',
    authorAvatarUrl: 'https://picsum.photos/seed/dr-isabella/100/100',
    authorTitle: 'Agronomist',
    communityId: 'growth-network',
    topicId: 'agua-y-riego',
    content: 'Just published a new guide on advanced drip irrigation techniques for coffee plantations. It covers how to optimize water usage during the dry season and could increase yield by up to 15%. Check out the attached PDF for the full details!',
    media: [
      {
        url: 'https://www.wri.org/insights/climate-change-could-make-your-cup-coffee-undrinkable-heres-how-we-can-save-it.pdf',
        type: 'pdf',
      },
    ],
    likedBy: ['user-2', 'user-3', 'user-4', 'user-5'],
    commentsCount: 2,
    createdAt: toTimestamp(threeHoursAgo),
    reactions: {
        like: ['user-2', 'user-3', 'user-4', 'user-5'],
        wow: ['user-2', 'user-3'],
    },
  },
  {
    id: 'post-2',
    authorId: 'user-2',
    authorName: 'Juan Valdez',
    authorAvatarUrl: 'https://picsum.photos/seed/juan-valdez/100/100',
    authorTitle: 'Coffee Farmer',
    communityId: 'growth-network',
    topicId: 'planta-o-cultivo',
    content: 'Struggling with some kind of fungus on my potato crops in Cundinamarca. Has anyone seen this before? Attaching a photo. It has small white spots and seems to be spreading fast. Any advice is appreciated!',
    media: [
      {
        url: 'https://cdnwordpresstest-f0ekdgevcngegudb.z01.azurefd.net/es/wp-content/uploads/2024/08/FOTO-1-1024x683.jpg',
        type: 'image',
      },
    ],
    likedBy: ['user-1', 'user-3'],
    commentsCount: 5,
    createdAt: toTimestamp(oneHourAgo),
    reactions: {
        sad: ['user-1', 'user-3', 'user-4'],
    },
  },
   {
    id: 'post-3',
    authorId: 'user-3',
    authorName: 'Leo Martinez',
    authorAvatarUrl: 'https://picsum.photos/seed/leo-martinez/100/100',
    authorTitle: 'Tech Enthusiast',
    communityId: 'growth-network',
    topicId: 'nutricion',
    content: 'Excited about the future of farming! I found this incredible video that shows how drones are being used to monitor crop health and apply nutrients with precision. This could save a lot of time and resources. Definitely worth a watch!',
    media: [
      {
        url: 'https://www.youtube.com/watch?v=ZK94UBBjSN8',
        type: 'embed',
      },
    ],
    likedBy: ['user-1', 'user-2', 'user-4', 'user-5', 'user-6'],
    commentsCount: 8,
    createdAt: toTimestamp(fiveMinutesAgo),
    reactions: {
        love: ['user-1', 'user-2', 'user-4', 'user-5', 'user-6'],
        wow: ['user-1', 'user-2', 'user-3', 'user-4', 'user-5', 'user-6', 'user-7', 'user-8', 'user-9', 'user-10'],
    },
  },
  {
    id: 'post-4',
    authorId: 'user-4',
    authorName: 'Zabdiel Elias',
    authorAvatarUrl: 'https://picsum.photos/seed/zabdiel-elias/100/100',
    authorTitle: 'Member',
    communityId: 'growth-network',
    topicId: 'piscicola',
    content: 'Has anyone experimented with alternative, sustainable feed for tilapia farming? Looking to reduce costs and environmental impact. Open to all suggestions!',
    media: [],
    likedBy: [],
    commentsCount: 0,
    createdAt: toTimestamp(now),
    reactions: {},
  },
];

    
