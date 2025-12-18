import { PlaceHolderImages } from './placeholder-images';

export const getPlaceholderImage = (id: string) => {
  return PlaceHolderImages.find((img) => img.id === id)?.imageUrl || 'https://picsum.photos/seed/error/200/300';
};

export type Advisor = {
    id: string;
    name: string;
    categories: string[];
    status: string;
    sponsors: string[];
    clients: number;
    avatarUrl: string;
};


export const contentLibrary = [
  {
    id: '1',
    title: 'Advanced Techniques in Drip Irrigation',
    theme: 'Water Management',
    type: 'Article',
    author: 'Dr. Evelyn Reed',
    date: '2024-05-15',
    imageUrl: getPlaceholderImage('content-6'),
    description: 'Explore how modern drip irrigation can increase crop yield and conserve water.',
  },
  {
    id: '2',
    title: 'The Role of Nitrogen in Soil Health',
    theme: 'Soil Science',
    type: 'Research Paper',
    author: 'Samuel Carter',
    date: '2024-04-22',
    imageUrl: getPlaceholderImage('content-1'),
    description: 'A deep dive into the nitrogen cycle and its importance for sustainable agriculture.',
  },
  {
    id: '3',
    title: 'Integrated Pest Management for Corn Crops',
    theme: 'Pest Management',
    type: 'Guide',
    author: 'Dr. Anya Sharma',
    date: '2024-03-30',
    imageUrl: getPlaceholderImage('content-3'),
    description: 'A comprehensive guide to identifying and managing common pests in corn fields.',
  },
  {
    id: '4',
    title: 'The Future of Farming: AI and Automation',
    theme: 'Technology',
    type: 'Webinar',
    author: 'Leo Martinez',
    date: '2024-06-05',
    imageUrl: getPlaceholderImage('content-2'),
    description: 'Join us to discuss how AI is revolutionizing the agricultural sector.',
  },
    {
    id: '5',
    title: 'Understanding Greenhouse Climate Control',
    theme: 'Horticulture',
    type: 'Article',
    author: 'Samuel Carter',
    date: '2024-02-18',
    imageUrl: getPlaceholderImage('content-4'),
    description: 'Learn the fundamentals of creating the perfect environment for greenhouse plants.',
  },
  {
    id: '6',
    title: 'Identifying Common Plant Diseases',
    theme: 'Pest Management',
    type: 'Guide',
    author: 'Dr. Anya Sharma',
    date: '2024-01-10',
    imageUrl: getPlaceholderImage('content-5'),
    description: 'A visual guide to help farmers quickly identify and react to plant diseases.',
  },
];

export type Content = (typeof contentLibrary)[0];
export const contentThemes = [...new Set(contentLibrary.map(item => item.theme))];


export const pestSightingsData = [
  { month: 'Jan', sightings: 18 },
  { month: 'Feb', sightings: 25 },
  { month: 'Mar', sightings: 32 },
  { month: 'Apr', sightings: 45 },
  { month: 'May', sightings: 68 },
  { month: 'Jun', sightings: 82 },
];


export const contentEngagementData = [
  { name: 'Water Management', value: 400, fill: "var(--color-chart-1)" },
  { name: 'Soil Science', value: 300, fill: "var(--color-chart-2)" },
  { name: 'Pest Management', value: 500, fill: "var(--color-chart-3)" },
  { name: 'Technology', value: 200, fill: "var(--color-chart-4)" },
  { name: 'Horticulture', value: 278, fill: "var(--color-chart-5)" },
];

