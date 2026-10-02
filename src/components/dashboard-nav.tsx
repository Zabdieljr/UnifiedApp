'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { BookOpen, Bug, Home, MessageSquare, Settings, Users, FileText, Image, Heart, Wand2, Moon, Palette, UserCheck, BookText as TopicIcon, ShieldCheck, Bot, Users2, Zap, UserSearch, ShieldAlert, Send, ShoppingBag, GraduationCap, BarChart3, Radio, Video, Coins, Cast, PieChart, Mail, Bell, Bookmark, Crown, LogOut, Phone, Calendar, Receipt, Scale, TrendingUp, Compass, KeyRound } from 'lucide-react';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
  SidebarFooter,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { BrandLogo } from './icons';
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled, isAgricultureRoute } from '@/lib/brand/packs';
import { usePermissions, PermissionKey } from '@/hooks/use-permissions';
import { useTotalUnreadCount } from '@/hooks/use-total-unread-count';
import { useUser } from '@/firebase';
import { useSubscription } from '@/context/subscription-context';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";


// Define the structure for a navigation item
interface NavItem {
  href: string;
  label: string;
  icon: any;
  permission: PermissionKey;
  alwaysShow?: boolean;
}

// Define the structure for a navigation group
interface NavGroup {
  label: string;
  items: NavItem[];
}

// Group definitions
const navGroups: NavGroup[] = [
  {
    label: "Community",
    items: [
      { href: '/community', label: 'Community', icon: Users2, permission: 'Community' },
      { href: '/members', label: 'Members', icon: UserSearch, permission: 'Members' },
      { href: '/rooms', label: 'Live Rooms', icon: Radio, permission: 'LiveStreaming' },
      { href: '/live', label: 'Live Streams', icon: Cast, permission: 'LiveStreaming' },
      { href: '/topics', label: 'Topics', icon: TopicIcon, permission: 'Topics' },
    ]
  },
  {
    label: "Business",
    items: [
      { href: '/shop', label: 'Shop', icon: ShoppingBag, permission: 'Shop' },
      { href: '/credits', label: 'My Credits', icon: Coins, permission: 'Credits' },
      { href: '/pricing', label: 'Upgrade', icon: Crown, permission: 'Dashboard', alwaysShow: true },
      { href: '/subscription', label: 'My Plan', icon: Crown, permission: 'Dashboard', alwaysShow: true },
      { href: '/sponsors', label: 'Sponsors', icon: Heart, permission: 'Sponsors' },
    ]
  },
  {
    label: "Tools",
    items: [
      { href: '/academy', label: 'Academy', icon: GraduationCap, permission: 'Academy' },
      { href: '/career-advisor', label: 'Career Advisor', icon: Bot, permission: 'Community' },
      { href: '/video-consultations', label: 'Video Calls', icon: Video, permission: 'VideoCalls' },
      { href: '/expert-dashboard', label: 'Expert Dashboard', icon: BarChart3, permission: 'VideoCalls' },
      { href: '/expert-availability', label: 'My Availability', icon: Calendar, permission: 'VideoCalls' },
      { href: '/consultations', label: 'Consultations', icon: MessageSquare, permission: 'Consultations' },
      { href: '/advisors', label: 'Advisors', icon: UserCheck, permission: 'Advisors' },
      { href: '/pests', label: 'Pests', icon: Bug, permission: 'Pests' },
      { href: '/pest-identification', label: 'Pest ID', icon: Wand2, permission: 'Pest ID' },
      { href: '/moon-phase', label: 'Moon Phase', icon: Moon, permission: 'Moon Phase' },
    ]
  },
  {
    label: "Creator Studio",
    items: [
      { href: '/creator', label: 'Creator Studio', icon: PieChart, permission: 'Analytics' },
      { href: '/subscription/studio', label: 'Sub Studio', icon: Crown, permission: 'Users' },
      { href: '/analytics', label: 'Analytics', icon: BarChart3, permission: 'Analytics' },
      { href: '/crm', label: 'CRM', icon: ShieldCheck, permission: 'CRM' },
      { href: '/contents', label: 'Content', icon: FileText, permission: 'Contents' },
      { href: '/media', label: 'Media', icon: Image, permission: 'Media' },
    ]
  },
  {
    label: "Admin",
    items: [
      { href: '/settings/branding', label: 'Branding', icon: Palette, permission: 'Branding' },
      { href: '/community/reports', label: 'Moderation', icon: ShieldAlert, permission: 'Moderation' },
      { href: '/users', label: 'Users', icon: Users, permission: 'Users' },
      { href: '/users/analysis', label: 'User Analysis', icon: UserSearch, permission: 'UserAnalysis' },
      { href: '/users/security', label: 'Security Center', icon: ShieldAlert, permission: 'SecurityCenter' },
      { href: '/users/engagement', label: 'Engagement', icon: Send, permission: 'Engagement' },
      { href: '/admin/legal', label: 'Legal Studio', icon: Scale, permission: 'LegalStudio' },
      { href: '/admin/billing', label: 'Billing', icon: Receipt, permission: 'Billing' },
      { href: '/admin/investors', label: 'Investors Admin', icon: TrendingUp, permission: 'Billing' },
      { href: '/admin/discover-studio', label: 'Discover Studio', icon: Compass, permission: 'Billing' },
      { href: '/admin/access-ops', label: 'Magic Drop', icon: KeyRound, permission: 'Billing' },
      { href: '/admin/agents', label: 'AI Agents', icon: Bot, permission: 'Users' },
      { href: '/test-call', label: 'Instant Call', icon: Video, permission: 'InstantCall' },
    ]
  },
  {
    label: "Investors",
    items: [
      { href: '/investors', label: 'Investors Hub', icon: TrendingUp, permission: 'InvestorsHub' },
    ]
  },
  {
    label: "AI",
    items: [
      { href: '/ai-consultant', label: 'AI Consultant', icon: Bot, permission: 'AI' },
      { href: '/ai-summary', label: 'AI Feed Summary', icon: Zap, permission: 'AI' },
    ]
  },
  {
    label: "Platform",
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: Home, permission: 'Dashboard' },
      { href: '/messages', label: 'Messages', icon: Mail, permission: 'Messages' },
      { href: '/notifications', label: 'Notifications', icon: Bell, permission: 'Notifications' },
      { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark, permission: 'Bookmarks' },
    ]
  }
];

// Links that require delete permission (moderation features)
const deletePermissionRequired = ['/community/reports'];

export function DashboardNav({ userRole }: { userRole: string | null }) {
  const pathname = usePathname();
  // Labels are looked up by their English text; anything not translated stays in English
  const tNav = useTranslations('nav.items');
  const tr = (label: string) => (tNav.has(label) ? tNav(label) : label);
  const tAccount = useTranslations('account');
  const { hasPermission, isLoading } = usePermissions();
  const { user } = useUser();
  const { upgradesEnabled } = useSubscription();
  const totalUnreadCount = useTotalUnreadCount(user?.uid);
  const { brand } = useBrand();

  // Helper to check if a link should be shown
  const shouldShowLink = (link: NavItem) => {
    // Hide "Upgrade" link when upgrades are disabled
    if (link.href === '/pricing' && link.label === 'Upgrade' && !upgradesEnabled) {
      return false;
    }
    // Investors don't have a subscription plan — hide billing nav items
    if (userRole === 'Investor' && (link.href === '/pricing' || link.href === '/subscription')) {
      return false;
    }
    // Industry-pack pages only show when the brand switched the pack on
    if (isAgricultureRoute(link.href) && !isAgricultureEnabled(brand)) return false;
    if (link.alwaysShow) return true;
    if (!hasPermission(link.permission, 'view')) return false;
    if (deletePermissionRequired.includes(link.href)) {
      return hasPermission(link.permission, 'delete');
    }
    return true;
  };

  // Process groups to filter hidden items
  const visibleGroups = navGroups.map(group => ({
    ...group,
    items: group.items.filter(shouldShowLink)
  })).filter(group => group.items.length > 0);

  return (
    <>
      <div className="flex items-center p-4 h-[60px]">
        <BrandLogo />
      </div>

      <div className="flex-1 overflow-auto py-2">
        {visibleGroups.map((group, i) => (
          <SidebarGroup key={group.label} className="py-2">
            <SidebarGroupLabel className="text-xs uppercase font-bold tracking-wider text-muted-foreground/70 px-4 mb-2">
              {tr(group.label)}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((link) => {
                  const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href));
                  return (
                    <SidebarMenuItem key={link.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={{ children: tr(link.label) }}
                        className={`px-4 py-2 hover:bg-zinc-100/10 transition-all duration-200 group
                          ${isActive ? 'font-medium text-primary bg-primary/10 border-r-2 border-primary rounded-none' : 'text-muted-foreground'}
                        `}
                      >
                        <Link href={link.href} className="flex items-center gap-3">
                          <link.icon className={`h-4 w-4 ${isActive ? 'text-primary' : 'group-hover:text-foreground'}`} />
                          <span>{tr(link.label)}</span>
                        </Link>
                      </SidebarMenuButton>
                      {link.href === '/messages' && totalUnreadCount > 0 && (
                        <SidebarMenuBadge className="bg-primary text-primary-foreground right-4">
                          {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
            {i < visibleGroups.length - 1 && <div className="mx-4 my-2 h-[1px] bg-border/40" />}
          </SidebarGroup>
        ))}
      </div>

      <SidebarFooter className="p-4 border-t bg-background/50 backdrop-blur-sm">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={pathname === '/settings'}
              tooltip={tAccount('settings')}
            >
              <Link href="/settings" className="flex items-center gap-3">
                <Settings className="h-4 w-4" />
                <span>{tAccount('settings')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {user && (
            <SidebarMenuItem className="mt-2">
              <div className="flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-accent cursor-pointer group">
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarImage src={user.photoURL || ''} />
                  <AvatarFallback>{user.displayName?.[0] || 'U'}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                    {user.displayName || 'User'}
                  </span>
                  <span className="text-xs text-muted-foreground truncate">
                    {userRole || 'Member'}
                  </span>
                </div>
              </div>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}
