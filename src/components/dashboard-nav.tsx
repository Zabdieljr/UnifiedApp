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
// Each link maps to a permission key from RolePermissions
const allLinks: { href: string; label: string; icon: any; permission: PermissionKey; alwaysShow?: boolean }[] = [
  { href: '/dashboard', label: 'Dashboard', icon: Home, permission: 'Dashboard', alwaysShow: true },
  { href: '/community', label: 'Community', icon: Users2, permission: 'Community' },
  { href: '/messages', label: 'Messages', icon: Mail, permission: 'Messages' },
  { href: '/notifications', label: 'Notifications', icon: Bell, permission: 'Notifications' },
  { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark, permission: 'Bookmarks' },
  { href: '/members', label: 'Members', icon: UserSearch, permission: 'Members' },
  { href: '/rooms', label: 'Live Rooms', icon: Radio, permission: 'LiveStreaming' },
  { href: '/live', label: 'Live Streams', icon: Cast, permission: 'LiveStreaming' },
  { href: '/video-consultations', label: 'Video Calls', icon: Video, permission: 'Consultations' },
  { href: '/credits', label: 'My Credits', icon: Coins, permission: 'Credits' },
  { href: '/pricing', label: 'Upgrade', icon: Crown, permission: 'Dashboard', alwaysShow: true },
  { href: '/subscription', label: 'My Plan', icon: Crown, permission: 'Dashboard', alwaysShow: true },
  { href: '/shop', label: 'Shop', icon: ShoppingBag, permission: 'Shop' },
  { href: '/academy', label: 'Academy', icon: GraduationCap, permission: 'Academy' },
  { href: '/creator', label: 'Creator Studio', icon: PieChart, permission: 'Analytics' },
  { href: '/subscription/studio', label: 'Sub Studio', icon: Crown, permission: 'Users' },
  { href: '/analytics', label: 'Analytics', icon: BarChart3, permission: 'Analytics' },
  { href: '/community/reports', label: 'Moderation', icon: ShieldAlert, permission: 'Moderation' },
  { href: '/crm', label: 'CRM', icon: ShieldCheck, permission: 'CRM' },
  { href: '/ai-consultant', label: 'AI Consultant', icon: Bot, permission: 'AI' },
  { href: '/ai-summary', label: 'AI Feed Summary', icon: Zap, permission: 'AI' },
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
  { href: '/settings', label: 'Settings', icon: Settings, permission: 'Settings', alwaysShow: true },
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
    // Always show Settings
    if (link.alwaysShow) return true;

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
