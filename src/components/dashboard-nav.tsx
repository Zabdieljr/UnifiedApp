
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Bug, Home, Leaf, MessageSquare, Settings, Users, FileText, Image, Heart, Wand2, Moon, BookText as TopicIcon, ShieldCheck, Bot, Users2, Zap, UserSearch, ShieldAlert, Send, ShoppingBag } from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { MykywaLogo } from './icons';

const allLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: Home, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator', 'Sponsor'] },
  { href: '/community', label: 'Community', icon: Users2, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator'] },
  { href: '/shop', label: 'Shop', icon: ShoppingBag, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator', 'Sponsor'] },
  { href: '/community/reports', label: 'Moderation', icon: ShieldAlert, roles: ['Admin', 'Moderator'] },
  { href: '/crm', label: 'CRM', icon: ShieldCheck, roles: ['Admin', 'Advisor'] },
  { href: '/ai-consultant', label: 'AI Consultant', icon: Bot, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator'] },
  { href: '/ai-summary', label: 'AI Feed Summary', icon: Zap, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator'] },
  { href: '/contents', label: 'Contents', icon: FileText, roles: ['Admin', 'Advisor', 'Moderator'] },
  { href: '/topics', label: 'Topics', icon: TopicIcon, roles: ['Admin', 'Advisor', 'Moderator'] },
  { href: '/moon-phase', label: 'Moon Phase', icon: Moon, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator'] },
  { href: '/pests', label: 'Pests', icon: Bug, roles: ['Admin', 'Advisor', 'Moderator'] },
  { href: '/pest-identification', label: 'Pest ID', icon: Wand2, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator'] },
  { href: '/consultations', label: 'Consultations', icon: MessageSquare, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator'] },
  { href: '/advisors', label: 'Advisors', icon: Leaf, roles: ['Admin'] },
  { href: '/sponsors', label: 'Sponsors', icon: Heart, roles: ['Admin', 'Sponsor'] },
  { href: '/media', label: 'Media', icon: Image, roles: ['Admin', 'Moderator'] },
  { href: '/users', label: 'Users', icon: Users, roles: ['Admin'] },
  { href: '/users/analysis', label: 'User Analysis', icon: UserSearch, roles: ['Admin'] },
  { href: '/users/security', label: 'Security Center', icon: ShieldAlert, roles: ['Admin'] },
  { href: '/users/engagement', label: 'Engagement', icon: Send, roles: ['Admin'] },
  { href: '/settings', label: 'Settings', icon: Settings, roles: ['Admin', 'Advisor', 'Farmer', 'Moderator', 'Sponsor'] },
];

export function DashboardNav({ userRole }: { userRole: string | null }) {
  const pathname = usePathname();

  const links = allLinks.filter(link => userRole && link.roles.includes(userRole));

  return (
    <>
      <div className="flex items-center p-4">
        <MykywaLogo />
      </div>
      <SidebarMenu>
        {links.map((link) => (
          <SidebarMenuItem key={link.href}>
            <SidebarMenuButton
              asChild
              isActive={pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href))}
              tooltip={{ children: link.label }}
            >
              <Link href={link.href}>
                <link.icon />
                <span>{link.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </>
  );
}

