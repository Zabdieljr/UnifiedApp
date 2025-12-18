
import { PlaceHolderImages } from '@/lib/placeholder-images';
import type { Product, Category } from '@/lib/shop/products';

// Helper to generate a random 10-digit SKU
const generateSku = () => Math.floor(1000000000 + Math.random() * 9000000000).toString();

export const categories: Category[] = [
  { id: 'minerals', name: 'Minerals', status: 'enabled' },
  { id: 'vitamins', name: 'Vitamins', status: 'enabled' },
  { id: 'silver', name: 'Silver Products', status: 'enabled' },
  { id: 'digestion', name: 'Digestion', status: 'enabled' },
  { id: 'specialty', name: 'Specialty', status: 'enabled' },
  { id: 'oils', name: 'Oils', status: 'enabled' },
];

const getImageMap = () => PlaceHolderImages.reduce((acc, img) => {
  acc[img.id] = img;
  return acc;
}, {} as Record<string, typeof PlaceHolderImages[0]>);


export const heroContent = () => {
  const imageMap = getImageMap();
  return {
    id: 'hero-section',
    title: 'Pure Ingredients, Naturally Powerful',
    subtitle: 'Discover wellness products that are as pure as nature itself. Our carefully selected natural ingredients bring balance and vitality to your life.',
    imageUrl: imageMap['hero-products-banner'].imageUrl,
  }
};

export const getSeedProducts = (): Product[] => {
  const imageMap = getImageMap();
  return [
    {
      id: 'formula-h7',
      sku: generateSku(),
      name: 'Formula H-7',
      price: 25.95,
      description: "A specialized formula to support your body's natural processes and maintain overall wellness.",
      image: imageMap['formula-h7-bottle'].imageUrl,
      imageHint: imageMap['formula-h7-bottle'].imageHint,
      secondaryImage: imageMap['facts-1'].imageUrl,
      secondaryImageHint: imageMap['facts-1'].imageHint,
      categoryId: 'specialty',
      stockQuantity: 100,
      status: 'active',
      form: 'Capsule',
      size: '120 Capsules',
      badges: ['Soy-Free', 'Gluten-Free', 'Non-GMO'],
    },
    {
      id: 'silver-mouth-spray',
      sku: generateSku(),
      name: 'Silver Mouth Spray',
      price: 14.95,
      discountPrice: 11.95,
      description: 'A refreshing oral spray with the benefits of silver for a clean and healthy mouth.',
      image: imageMap['silver-spray-bottle'].imageUrl,
      imageHint: imageMap['silver-spray-bottle'].imageHint,
      secondaryImage: imageMap['facts-2'].imageUrl,
      secondaryImageHint: imageMap['facts-2'].imageHint,
      categoryId: 'silver',
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '2 fl oz',
      badges: ['Dairy-Free', 'Gluten-Free', 'Preservative-Free'],
    },
    {
      id: 'silver-nasal-spray',
      sku: generateSku(),
      name: 'Silver Nasal Spray',
      price: 14.95,
      discountPrice: 11.95,
      description: 'A gentle nasal spray to cleanse and support healthy sinus passages.',
      image: imageMap['silver-nasal-bottle'].imageUrl,
      imageHint: imageMap['silver-nasal-bottle'].imageHint,
      secondaryImage: imageMap['facts-3'].imageUrl,
      secondaryImageHint: imageMap['facts-3'].imageHint,
      categoryId: 'silver',
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '2 fl oz',
      badges: ['Dairy-Free', 'Gluten-Free', 'Soy-Free'],
    },
    {
      id: 'structured-silver-gel',
      sku: generateSku(),
      name: 'Structured Silver Gel',
      price: 19.95,
      description: 'A soothing topical gel with structured silver for skin support and hydration.',
      image: imageMap['silver-gel-bottle'].imageUrl,
      imageHint: imageMap['silver-gel-bottle'].imageHint,
      secondaryImage: imageMap['facts-4'].imageUrl,
      secondaryImageHint: imageMap['facts-4'].imageHint,
      categoryId: 'silver',
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '2 fl oz',
      badges: ['Non-GMO', 'Gluten-Free'],
    },
    {
      id: 'structured-silver-solution',
      sku: generateSku(),
      name: 'Structured Silver Solution',
      price: 47.95,
      description: 'A versatile liquid silver solution to support your overall health and wellness journey.',
      image: imageMap['silver-solution-bottle'].imageUrl,
      imageHint: imageMap['silver-solution-bottle'].imageHint,
      secondaryImage: imageMap['facts-5'].imageUrl,
      secondaryImageHint: imageMap['facts-5'].imageHint,
      categoryId: 'silver',
      featured: true,
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '16 fl oz',
      badges: ['USDA Certified Organic', 'Gluten-Free', 'Soy-Free'],
    },
    {
      id: 'synergy-max-vitamin-d',
      sku: generateSku(),
      name: 'Synergy Max Vitamin D',
      price: 58.95,
      description: 'A high-potency Vitamin D supplement for immune support and bone health.',
      image: imageMap['vitamin-d-dropper'].imageUrl,
      imageHint: imageMap['vitamin-d-dropper'].imageHint,
      secondaryImage: imageMap['facts-6'].imageUrl,
      secondaryImageHint: imageMap['facts-6'].imageHint,
      categoryId: 'vitamins',
      featured: true,
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '2 fl oz',
      badges: ['Gluten-Free', 'Non-GMO'],
    },
    {
      id: 'black-seed-oil',
      sku: generateSku(),
      name: 'Black Seed Oil',
      price: 47.95,
      description: 'Cold-pressed black seed oil, a traditional remedy known for its antioxidant properties.',
      image: imageMap['black-seed-oil-bottle'].imageUrl,
      imageHint: imageMap['black-seed-oil-bottle'].imageHint,
      secondaryImage: imageMap['facts-7'].imageUrl,
      secondaryImageHint: imageMap['facts-7'].imageHint,
      categoryId: 'oils',
      featured: true,
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '8 fl oz',
      badges: ['USDA Certified Organic', 'Preservative-Free'],
    },
    {
      id: 'humic-fulvic-minerals',
      sku: generateSku(),
      name: 'Humic/Fulvic Minerals',
      price: 43.95,
      description: 'A liquid mineral supplement to support nutrient absorption and detoxification.',
      image: imageMap['minerals-dropper'].imageUrl,
      imageHint: imageMap['minerals-dropper'].imageHint,
      secondaryImage: imageMap['facts-8'].imageUrl,
      secondaryImageHint: imageMap['facts-8'].imageHint,
      categoryId: 'minerals',
      featured: true,
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '2 fl oz',
      badges: ['Gluten-Free', 'Dairy-Free', 'Soy-Free'],
    },
    {
      id: 'premium-edta-selenium',
      sku: generateSku(),
      name: 'Premium EDTA with Selenium',
      price: 39.95,
      description: 'A specialized chelation support formula with EDTA and the essential mineral Selenium.',
      image: imageMap['edta-dropper'].imageUrl,
      imageHint: imageMap['edta-dropper'].imageHint,
      secondaryImage: imageMap['facts-9'].imageUrl,
      secondaryImageHint: imageMap['facts-9'].imageHint,
      categoryId: 'specialty',
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '4 fl oz',
      badges: ['Gluten-Free', 'Non-GMO'],
    },
    {
      id: 'betaine-hcl',
      sku: generateSku(),
      name: 'Betaine HCl',
      price: 29.95,
      description: 'Hydrochloric acid (HCI) is normally produced in the stomach. Pepsin is a protease produced in the stomach. HCL production tends to decline with age, so supplementing with HCl and pepsin may help to maintain normal digestive function. This product uses a vegetarian acid-stable protease with activity equivalent to that of animal-derived pepsin.',
      image: imageMap['betaine-hcl-bottle'].imageUrl,
      imageHint: imageMap['betaine-hcl-bottle'].imageHint,
      secondaryImage: imageMap['facts-10'].imageUrl,
      secondaryImageHint: imageMap['facts-10'].imageHint,
      categoryId: 'digestion',
      stockQuantity: 100,
      status: 'active',
      form: 'Capsule',
      size: '120 Capsules',
      badges: ['Non-GMO', 'Gluten-Free'],
    },
    {
      id: 'super-enzymes',
      sku: generateSku(),
      name: 'Super Enzymes',
      price: 49.85,
      description: 'A comprehensive blend of enzymes to support healthy digestion and nutrient absorption.',
      image: imageMap['super-enzymes-bottle'].imageUrl,
      imageHint: imageMap['super-enzymes-bottle'].imageHint,
      secondaryImage: imageMap['facts-11'].imageUrl,
      secondaryImageHint: imageMap['facts-11'].imageHint,
      categoryId: 'digestion',
      stockQuantity: 100,
      status: 'active',
      form: 'Capsule',
      size: '180 Capsules',
      badges: ['Soy-Free', 'Dairy-Free'],
    },
    {
      id: 'trace-mineral-drops',
      sku: generateSku(),
      name: 'Trace Mineral Micronutrient Drops',
      price: 39.95,
      description: 'Concentrated drops providing a full spectrum of trace minerals for daily wellness.',
      image: imageMap['trace-minerals-bottle'].imageUrl,
      imageHint: imageMap['trace-minerals-bottle'].imageHint,
      secondaryImage: imageMap['facts-12'].imageUrl,
      secondaryImageHint: imageMap['facts-12'].imageHint,
      categoryId: 'minerals',
      stockQuantity: 100,
      status: 'active',
      form: 'Powder',
      size: '2 fl oz',
      badges: ['USDA Certified Organic', 'Gluten-Free'],
    },
  ];
}

export const features = [
  {
    id: '1',
    icon: 'Leaf',
    title: 'Organic & Non-GMO',
    description:
      'We source and cultivate hundreds of organic ingredients, and through close collaboration with our farming partners, help establish many of them as USDA Organic Certified for the first time.',
    className: 'md:col-start-1 md:row-start-2',
  },
  {
    id: '2',
    icon: 'Droplets',
    title: 'Full-Spectrum Nourishment',
    description:
      'Our products are formulated with whole foods, which means the vitamins and minerals are synergized with natural antioxidants and phytonutrients. Meaning your body can more easily recognize and absorb the nutrients.',
    className: 'md:col-start-3 md:row-start-3',
  },
  {
    id: '3',
    icon: 'Sun',
    title: 'Living Nutrients',
    description:
      'Our vibrant, living ingredients are harvested at the peak of their potency, dried at gentle temperatures, vacuum-sealed, and stored in climate-controlled areas to preserve the robust.',
    className: 'md:col-start-2 md:row-start-4',
  },
];

export const testimonials = [
  {
    id: '1',
    name: 'Jennifer R.',
    title: 'Verified Buyer',
    quote: "The Vitality Blend is pure magic. My energy levels have never been so consistent. It's like a new lease on life!",
    avatar: 'JR',
  },
  {
    id: '2',
    name: 'Mark S.',
    title: 'Wellness Advocate',
    quote: "I'm obsessed with the Gut Harmony formula. I feel lighter and more energetic. Absolutely unparalleled quality.",
    avatar: 'MS',
  },
  {
    id: '3',
    name: 'Emily T.',
    title: 'Verified Buyer',
    quote: 'The Calm Mind supplement is so gentle yet effective. It helps me stay balanced and focused throughout my busy day. A true star in my routine.',
    avatar: 'ET',
  },
];

export const superAdmins = [
  {
    id: 'iXvua8JS8ebzijIz1WK2whrrV3m2',
    email: 'zabdieljr2@gmail.com',
  },
];



