
'use client';

import { Sprout, WheatOff, MilkOff } from 'lucide-react';
import React from 'react';

// Custom simple SVGs for specific badges
const SoyFreeIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 11.5a2.5 2.5 0 0 1-5 0c0-2.5 2.5-5 2.5-5s2.5 2.5 2.5 5Z" />
        <path d="M18.5 14a2.5 2.5 0 0 1-5 0c0-2.5 2.5-5 2.5-5s2.5 2.5 2.5 5Z" />
        <path d="M6 18c.5-1 1-2 3-2" />
        <path d="m2 2 20 20" />
    </svg>
);

const PreservativeFreeIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 2.7c.3-.2.8-.2 1.1 0l6.3 4.2c.2.2.3.5.3.8v9c0 .3-.1.6-.3.8l-6.3 4.2c-.3.2-.8.2-1.1 0l-6.3-4.2c-.2-.2-.3-.5-.3-.8v-9c0-.3.1-.6.3-.8l6.3-4.2Z" />
        <path d="m2 2 20 20" />
    </svg>
);

const NonGmoIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19.1 11.4c.2-.3.2-.6.1-.9l-2.4-3.8a.7.7 0 0 0-.6-.3H7.8a.7.7 0 0 0-.6.3L4.8 11a.7.7 0 0 0 .1.9l6.1 6.1a1 1 0 0 0 .7.3h.2a1 1 0 0 0 .7-.3l6.1-6.1Z" />
        <path d="m2 2 20 20" />
    </svg>
);


interface BadgeProps {
  name: string;
}

const iconMap: { [key: string]: React.ElementType } = {
  'Gluten-Free': WheatOff,
  'Dairy-Free': MilkOff,
  'USDA Certified Organic': Sprout,
  'Soy-Free': SoyFreeIcon,
  'Preservative-Free': PreservativeFreeIcon,
  'Non-GMO': NonGmoIcon
};

const Badge: React.FC<BadgeProps> = ({ name }) => {
  const IconComponent = iconMap[name];
  if (!IconComponent) return null;

  return (
    <div className="flex items-center gap-2">
      <IconComponent className="w-5 h-5 text-primary" />
      <span className="text-sm font-medium text-muted-foreground">{name}</span>
    </div>
  );
};

interface ProductBadgesProps {
  badges: string[];
}

export const ProductBadges: React.FC<ProductBadgesProps> = ({ badges }) => {
  if (!badges || badges.length === 0) {
    return null;
  }

  return (
    <div className="py-4 border-y">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-2">
        {badges.map((badgeName) => (
          <Badge key={badgeName} name={badgeName} />
        ))}
      </div>
    </div>
  );
};
