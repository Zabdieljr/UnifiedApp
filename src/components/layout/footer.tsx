'use client';

import Link from 'next/link';
import { useBrand } from '@/context/brand-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Facebook, Instagram, Youtube, Package, Github } from 'lucide-react';

type FooterColumn = {
  id: string;
  title: string;
  links: { id: string; name: string; href: string }[];
};

type FooterConfig = {
  tagline: string;
  columns: FooterColumn[];
  socials: {
    instagram: string;
    facebook: string;
    youtube: string;
    github: string;
  };
  copyright: string;
};

const defaultFooterSections: FooterColumn[] = [
  {
    id: '1',
    title: 'Support',
    links: [
      { id: '1a', name: '(800) 720-0277', href: 'tel:800-720-0277' },
      { id: '1b', name: 'Contact Us', href: '#' },
      { id: '1c', name: 'Shipping', href: '/shop' },
      { id: '1d', name: 'Guarantee', href: '#' },
      { id: '1e', name: 'Wholesale', href: '#' },
    ],
  },
  {
    id: '2',
    title: 'Legal',
    links: [
      { id: '2a', name: 'Terms & Conditions', href: '/legal/terms' },
      { id: '2b', name: 'Privacy Policy', href: '/legal/privacy' },
      { id: '2c', name: 'Provider Liability', href: '/legal/provider' },
      { id: '2d', name: 'Report Content', href: '/legal/report' },
    ],
  },
  {
    id: '3',
    title: 'Shop',
    links: [
      { id: '3a', name: 'All Products', href: '/shop' },
      { id: '3b', name: 'Best Sellers', href: '/shop' },
      { id: '3c', name: 'Subscribe & Save', href: '/shop' },
      { id: '3d', name: 'Account Login', href: '/login' },
    ],
  },
];

interface FooterProps {
  studioMode?: boolean;
  config?: FooterConfig;
}

export default function Footer({ studioMode = false, config }: FooterProps) {
  const { brand } = useBrand();
  const brandName = brand?.identity?.name || 'Store';
  // Use studio config if provided, otherwise use defaults
  const tagline = config?.tagline || 'Quality you can count on.';
  const sections = config?.columns || defaultFooterSections;
  const socials = config?.socials || { instagram: '#', facebook: '#', youtube: '#', github: '#' };
  const copyrightText = config?.copyright?.replace('{year}', new Date().getFullYear().toString())
    || `© ${new Date().getFullYear()} ${brandName}. All Rights Reserved.`;

  return (
    <footer className="bg-muted/40 text-foreground border-t">
      <div className="container mx-auto pt-16 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

          <div className="md:col-span-1">
            <Link href="/" className="flex items-center space-x-2 mb-4">
              <Package className="h-6 w-6 text-primary" />
              <span className="font-bold text-lg font-headline">{brandName}</span>
            </Link>
            <p className="text-sm text-muted-foreground">{tagline}</p>
            <div className="flex space-x-4 mt-4">
              <Link href={socials.instagram} aria-label="Instagram"><Instagram className="h-5 w-5 text-muted-foreground hover:text-foreground" /></Link>
              <Link href={socials.facebook} aria-label="Facebook"><Facebook className="h-5 w-5 text-muted-foreground hover:text-foreground" /></Link>
              <Link href={socials.youtube} aria-label="YouTube"><Youtube className="h-5 w-5 text-muted-foreground hover:text-foreground" /></Link>
              <Link href={socials.github} aria-label="GitHub"><Github className="h-5 w-5 text-muted-foreground hover:text-foreground" /></Link>
            </div>
          </div>

          {sections.map((section) => (
            <div key={section.id}>
              <h3 className="text-sm font-semibold font-headline tracking-wider uppercase">{section.title}</h3>
              <ul className="mt-4 space-y-2">
                {section.links.map((link) => (
                  <li key={link.id}>
                    <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">{copyrightText}</p>
          <form className="flex w-full sm:w-auto gap-2">
            <Input type="email" placeholder="Join our newsletter" className="max-w-xs flex-1" />
            <Button type="submit" variant="secondary">Subscribe</Button>
          </form>
        </div>
      </div>
    </footer>
  );
}

