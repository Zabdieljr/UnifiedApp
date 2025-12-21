
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Bug, Home, Leaf, MessageSquare, Settings, Users, FileText, Image, Heart, Wand2, Moon, BookText as TopicIcon, ShieldCheck, Bot, Users2, Zap, UserSearch, ShieldAlert, Send, ShoppingBag, GraduationCap, BarChart3, Radio, Video, Coins, Cast, PieChart, Mail, Bell, Bookmark, Crown } from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
} from '@/components/ui/sidebar';
import { MykywaLogo } from './icons';
import { usePermissions, PermissionKey } from '@/hooks/use-permissions';
import { useTotalUnreadCount } from '@/hooks/use-total-unread-count';
import { useUser } from '@/firebase';

// Navigation links with permission requirements
const allLinks: { href: string; label: string; icon: any; permission: PermissionKey }[] = [
  { href: '/dashboard', label: 'Dashboard', icon: Home, permission: 'Dashboard' },
  { href: '/community', label: 'Community', icon: Users2, permission: 'Community' },
  { href: '/messages', label: 'Messages', icon: Mail, permission: 'Community' }, // Direct messages
  { href: '/notifications', label: 'Notifications', icon: Bell, permission: 'Dashboard' }, // Notifications
  { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark, permission: 'Dashboard' }, // Saved items
  { href: '/members', label: 'Members', icon: UserSearch, permission: 'Community' }, // Member directory
  { href: '/rooms', label: 'Live Rooms', icon: Radio, permission: 'LiveStreaming' }, // Live audio rooms
  { href: '/live', label: 'Live Streams', icon: Cast, permission: 'LiveStreaming' }, // Live video streams
  { href: '/video-consultations', label: 'Video Calls', icon: Video, permission: 'Consultations' }, // Live video consultations
  { href: '/credits', label: 'My Credits', icon: Coins, permission: 'Credits' }, // Credits & billing
  { href: '/pricing', label: 'Upgrade', icon: Crown, permission: 'Dashboard' }, // Subscription plans
  { href: '/subscription', label: 'My Plan', icon: Crown, permission: 'Dashboard' }, // Subscription management
  { href: '/shop', label: 'Shop', icon: ShoppingBag, permission: 'Shop' }, // Shop
  { href: '/academy', label: 'Academy', icon: GraduationCap, permission: 'Academy' }, // Academy
  { href: '/creator', label: 'Creator Studio', icon: PieChart, permission: 'Users' }, // Creator analytics
  { href: '/subscription/studio', label: 'Sub Studio', icon: Crown, permission: 'Users' }, // Subscription management
  { href: '/analytics', label: 'Analytics', icon: BarChart3, permission: 'Users' }, // Analytics - Admin/Advisor only
  { href: '/community/reports', label: 'Moderation', icon: ShieldAlert, permission: 'Community' }, // Needs delete permission
  { href: '/crm', label: 'CRM', icon: ShieldCheck, permission: 'CRM' },
  { href: '/ai-consultant', label: 'AI Consultant', icon: Bot, permission: 'Consultations' },
  { href: '/ai-summary', label: 'AI Feed Summary', icon: Zap, permission: 'Community' },
  { href: '/contents', label: 'Contents', icon: FileText, permission: 'Contents' },
  { href: '/topics', label: 'Topics', icon: TopicIcon, permission: 'Topics' },
  { href: '/moon-phase', label: 'Moon Phase', icon: Moon, permission: 'Moon Phase' },
  { href: '/pests', label: 'Pests', icon: Bug, permission: 'Pests' },
  { href: '/pest-identification', label: 'Pest ID', icon: Wand2, permission: 'Pest ID' },
  { href: '/consultations', label: 'Consultations', icon: MessageSquare, permission: 'Consultations' },
  { href: '/advisors', label: 'Advisors', icon: Leaf, permission: 'Advisors' },
  { href: '/sponsors', label: 'Sponsors', icon: Heart, permission: 'Sponsors' },
  { href: '/media', label: 'Media', icon: Image, permission: 'Media' },
  { href: '/users', label: 'Users', icon: Users, permission: 'Users' },
  { href: '/users/analysis', label: 'User Analysis', icon: UserSearch, permission: 'Users' },
  { href: '/users/security', label: 'Security Center', icon: ShieldAlert, permission: 'Users' },
  { href: '/users/engagement', label: 'Engagement', icon: Send, permission: 'Users' },
  { href: '/settings', label: 'Settings', icon: Settings, permission: 'Settings' },
];


// Links that require delete permission (moderation features)
const deletePermissionRequired = ['/community/reports'];

export function DashboardNav({ userRole }: { userRole: string | null }) {
  const pathname = usePathname();
  const { hasPermission, isLoading } = usePermissions();
  const { user } = useUser();
  const totalUnreadCount = useTotalUnreadCount(user?.uid);

  // Filter links based on permissions
  const links = allLinks.filter(link => {
    // Check if user has view permission for this feature
    if (!hasPermission(link.permission, 'view')) {
      return false;
    }

    // Some links require delete permission (moderation)
    if (deletePermissionRequired.includes(link.href)) {
      return hasPermission(link.permission, 'delete');
    }

    return true;
  });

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
            {link.href === '/messages' && totalUnreadCount > 0 && (
              <SidebarMenuBadge className="bg-primary text-primary-foreground">
                {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
              </SidebarMenuBadge>
            )}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </>
  );
}

