
'use client';

import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser, useFirestore, useAuth } from '@/firebase';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Loader2, AlertTriangle, MapPin, Palette, CheckCircle, User as UserIcon, Lock,
  ShoppingBag, Plus, Trash2, Star, Camera, Sparkles, Zap, Gift, ChevronRight,
  Shield, Bell, Mail, Globe, Instagram, Facebook, Youtube, Scale, FileText
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { updateUserAvatarAction, updateUserThemeAction, updateProfileAction, changePasswordAction } from '@/app/actions';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { RouteGuard } from '@/components/auth/route-guard';
import { EmailAuthProvider, reauthenticateWithCredential, updateProfile } from 'firebase/auth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LanguageSettingsCard } from '@/components/i18n/language-settings-card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { ShippingAddress } from '@/lib/shop/products';
import { getActiveDisclaimersAction } from '@/app/actions/disclaimer-actions';
import { getUserConsentsAction } from '@/app/actions/consent-actions';
import { useFeatureAccess } from '@/hooks/use-permissions';

// Profile form schema
const profileFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email.'),
  bio: z.string().max(500, 'Bio must be under 500 characters.').optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  // Social links
  twitterUrl: z.string().url('Please enter a valid URL.').or(z.literal('')).optional(),
  instagramUrl: z.string().url('Please enter a valid URL.').or(z.literal('')).optional(),
  facebookUrl: z.string().url('Please enter a valid URL.').or(z.literal('')).optional(),
  youtubeUrl: z.string().url('Please enter a valid URL.').or(z.literal('')).optional(),
  websiteUrl: z.string().url('Please enter a valid URL.').or(z.literal('')).optional(),
});

// Password form schema
const passwordFormSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "New passwords don't match.",
  path: ['confirmPassword'],
});

// Shipping address form schema
const shippingFormSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  address: z.string().min(1, 'Address is required.'),
  city: z.string().min(1, 'City is required.'),
  zip: z.string().min(1, 'ZIP code is required.'),
  country: z.string().min(1, 'Country is required.'),
  phone: z.string().optional(),
});

// Profile Completion Ring Component
function ProfileCompletionRing({ percentage }: { percentage: number }) {
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative w-32 h-32">
      <svg className="w-32 h-32 transform -rotate-90">
        <circle
          cx="64"
          cy="64"
          r="45"
          stroke="currentColor"
          strokeWidth="8"
          fill="transparent"
          className="text-muted/20"
        />
        <circle
          cx="64"
          cy="64"
          r="45"
          stroke="url(#gradient)"
          strokeWidth="8"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="50%" stopColor="#d946ef" />
            <stop offset="100%" stopColor="#f43f5e" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-bold bg-gradient-to-r from-violet-500 to-pink-500 bg-clip-text text-transparent">
          {percentage}%
        </span>
      </div>
    </div>
  );
}

// Animated Stat Card
function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl p-4 transition-all duration-300",
      "bg-gradient-to-br hover:scale-[1.02] hover:shadow-xl",
      color
    )}>
      <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      <Icon className="h-5 w-5 text-white/80 mb-2" />
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-sm text-white/70">{label}</p>
    </div>
  );
}

// Quick Action Button
function QuickAction({ icon: Icon, label, onClick, badge }: { icon: any; label: string; onClick?: () => void; badge?: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 w-full p-3 rounded-xl transition-all duration-200",
        "bg-muted/50 hover:bg-muted hover:shadow-md",
        "border border-transparent hover:border-primary/20"
      )}
    >
      <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
        <Icon className="h-4 w-4" />
      </div>
      <span className="flex-1 text-left font-medium">{label}</span>
      {badge && (
        <Badge variant="secondary" className="bg-primary/10 text-primary">
          {badge}
        </Badge>
      )}
      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
    </button>
  );
}

// ============================================
// Legal Agreements Section
// ============================================
function LegalAgreementsSection() {
  const { user } = useUser();
  const [isLoading, setIsLoading] = useState(true);
  const [agreements, setAgreements] = useState<Array<{
    slug: string;
    title: string;
    version: number;
    isRequired: boolean;
    hasConsented: boolean;
    consentedAt?: string;
  }>>([]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      try {
        const { disclaimers } = await getActiveDisclaimersAction();
        if (!disclaimers || cancelled) { setIsLoading(false); return; }

        const idToken = await user!.getIdToken();
        const { consents } = await getUserConsentsAction(idToken) as any;

        const consentMap = new Map<string, any>();
        if (Array.isArray(consents)) {
          for (const c of consents) {
            consentMap.set(c.disclaimerSlug, c);
          }
        }

        if (!cancelled) {
          setAgreements(
            disclaimers.map(d => ({
              slug: d.slug,
              title: d.publicTitle,
              version: d.version,
              isRequired: d.isRequired,
              hasConsented: consentMap.has(d.slug),
              consentedAt: consentMap.get(d.slug)?.consentedAt,
            })),
          );
          setIsLoading(false);
        }
      } catch {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [user]);

  if (isLoading) {
    return (
      <Card className="border-0 shadow-xl bg-card/50 backdrop-blur">
        <CardContent className="py-12 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-xl bg-card/50 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-500">
            <Scale className="h-5 w-5 text-white" />
          </div>
          Legal Agreements
        </CardTitle>
        <CardDescription>
          View and manage your consent to platform policies and legal documents.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {agreements.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">No active legal documents at this time.</p>
          </div>
        ) : (
          agreements.map((a) => (
            <div
              key={a.slug}
              className={cn(
                "flex items-start justify-between p-5 rounded-2xl transition-all",
                a.hasConsented
                  ? "bg-gradient-to-r from-green-500/10 to-emerald-500/5 border border-green-500/20"
                  : a.isRequired
                    ? "bg-gradient-to-r from-red-500/10 to-orange-500/5 border border-red-500/20"
                    : "bg-muted/50"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "p-2 rounded-xl mt-0.5",
                  a.hasConsented ? "bg-green-500/20" : "bg-muted"
                )}>
                  {a.hasConsented ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-muted-foreground">
                    Version {a.version} • {a.isRequired ? 'Required' : 'Optional'}
                  </p>
                  {a.hasConsented && a.consentedAt && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Agreed on {new Date(a.consentedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={cn(
                  a.hasConsented
                    ? "bg-green-500/20 text-green-600 border-green-500/30"
                    : "bg-amber-500/20 text-amber-600 border-amber-500/30"
                )}>
                  {a.hasConsented ? 'Accepted' : 'Pending'}
                </Badge>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const { user, isUserLoading, userRole } = useUser();
  const { canEdit } = useFeatureAccess('Settings');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [shippingAddresses, setShippingAddresses] = useState<ShippingAddress[]>([]);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const { theme, setTheme } = useTheme();
  const [isClient, setIsClient] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const firestore = useFirestore();
  const avatarFileRef = useRef<HTMLInputElement>(null);

  const initialTab = searchParams.get('tab') || 'profile';

  useEffect(() => {
    setIsClient(true);
    setActiveTab(initialTab);
  }, [initialTab]);

  const profileForm = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { name: '', email: '', bio: '', city: '', country: '', twitterUrl: '', instagramUrl: '', facebookUrl: '', youtubeUrl: '', websiteUrl: '' },
  });

  const passwordForm = useForm<z.infer<typeof passwordFormSchema>>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const shippingForm = useForm<z.infer<typeof shippingFormSchema>>({
    resolver: zodResolver(shippingFormSchema),
    defaultValues: { name: '', address: '', city: '', zip: '', country: '', phone: '' },
  });

  // Calculate profile completion
  const profileCompletion = useMemo(() => {
    if (!user) return 0;
    let score = 0;
    const checks = [
      !!user.displayName,
      !!user.email,
      !!user.photoURL,
      !!userData?.bio,
      !!userData?.city,
      !!userData?.country,
      shippingAddresses.length > 0,
    ];
    checks.forEach(c => c && (score += 100 / checks.length));
    return Math.round(score);
  }, [user, userData, shippingAddresses]);

  // Load user data
  useEffect(() => {
    if (!firestore || !user) return;

    setAvatarPreview(user.photoURL || null);

    const userDocRef = doc(firestore, 'users', user.uid);
    getDoc(userDocRef).then(userDocSnap => {
      if (userDocSnap.exists()) {
        const data = userDocSnap.data();
        setUserData(data);
        profileForm.reset({
          name: user.displayName || '',
          email: user.email || '',
          bio: data.bio || '',
          city: data.city || '',
          country: data.country || '',
          twitterUrl: data.socialLinks?.twitter || '',
          instagramUrl: data.socialLinks?.instagram || '',
          facebookUrl: data.socialLinks?.facebook || '',
          youtubeUrl: data.socialLinks?.youtube || '',
          websiteUrl: data.socialLinks?.website || '',
        });
        if (data.shippingAddresses) {
          setShippingAddresses(data.shippingAddresses);
        }
        if (data.theme) {
          setTheme(data.theme);
        }
      }
    });
  }, [user, firestore, profileForm, setTheme]);

  useEffect(() => {
    if (!user && !isUserLoading) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  // Theme change handler
  const handleThemeChange = async (newTheme: string) => {
    setTheme(newTheme);
    if (user) {
      try {
        const idToken = await user.getIdToken();
        const result = await updateUserThemeAction({ idToken, theme: newTheme as 'light' | 'dark' | 'rose' | 'midnight' | 'system' });
        if (result.error) {
          toast({ variant: 'destructive', title: 'Theme Error', description: result.error });
        } else {
          toast({ title: '✨ Theme Applied', description: 'Your new look is ready!' });
        }
      } catch (error) {
        toast({ variant: 'destructive', title: 'Theme Error', description: 'Failed to save theme preference.' });
      }
    }
  };

  // Avatar upload handler
  const handleAvatarUpload = async (file: File | null) => {
    if (!file || !user) return;

    setIsUploadingAvatar(true);
    setError(null);

    try {
      const idToken = await user.getIdToken();
      const formData = new FormData();
      formData.append('idToken', idToken);
      formData.append('avatar', file);

      const result = await updateUserAvatarAction(formData);

      if (result.error) {
        throw new Error(result.error);
      }

      // Propagate new photoURL to the Firebase Auth client state so all
      // consumers (header avatar, etc.) update immediately without a reload.
      if (result.photoURL) {
        await updateProfile(user, { photoURL: result.photoURL });
        setAvatarPreview(result.photoURL);
      }

      toast({
        title: '📸 Looking Good!',
        description: 'Your avatar has been updated.',
      });
    } catch (error: any) {
      console.error("Avatar Upload Error:", error);
      setError(`Failed to update avatar: ${error.message}`);
      setAvatarPreview(user.photoURL || null);
    } finally {
      setIsUploadingAvatar(false);
      if (avatarFileRef.current) avatarFileRef.current.value = '';
    }
  };

  const AVATAR_MAX_SIZE = 5 * 1024 * 1024; // 5 MB
  const AVATAR_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!AVATAR_ALLOWED_TYPES.includes(file.type)) {
      toast({ variant: 'destructive', title: 'Invalid file type', description: 'Please upload a JPG, PNG, or WEBP image.' });
      if (avatarFileRef.current) avatarFileRef.current.value = '';
      return;
    }

    if (file.size > AVATAR_MAX_SIZE) {
      toast({ variant: 'destructive', title: 'File too large', description: 'Image must be under 5 MB.' });
      if (avatarFileRef.current) avatarFileRef.current.value = '';
      return;
    }

    setAvatarPreview(URL.createObjectURL(file));
    handleAvatarUpload(file);
  };

  // Profile submit handler
  async function onProfileSubmit(values: z.infer<typeof profileFormSchema>) {
    if (!user) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const idToken = await user.getIdToken();

      const result = await updateProfileAction({
        name: values.name,
        email: values.email,
        idToken
      });

      if (result.error) {
        throw new Error(result.error);
      }

      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        bio: values.bio || '',
        city: values.city || '',
        country: values.country || '',
        socialLinks: {
          twitter: values.twitterUrl || '',
          instagram: values.instagramUrl || '',
          facebook: values.facebookUrl || '',
          youtube: values.youtubeUrl || '',
          website: values.websiteUrl || '',
        }
      });

      setUserData((prev: any) => ({
        ...prev,
        bio: values.bio,
        city: values.city,
        country: values.country,
        socialLinks: {
          twitter: values.twitterUrl || '',
          instagram: values.instagramUrl || '',
          facebook: values.facebookUrl || '',
          youtube: values.youtubeUrl || '',
          website: values.websiteUrl || '',
        }
      }));

      toast({
        title: '🎉 Profile Updated!',
        description: 'Your changes have been saved.',
      });
    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Password submit handler
  async function onPasswordSubmit(values: z.infer<typeof passwordFormSchema>) {
    if (!user || !user.email) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const credential = EmailAuthProvider.credential(user.email, values.currentPassword);
      await reauthenticateWithCredential(user, credential);

      const idToken = await user.getIdToken();
      const result = await changePasswordAction({ newPassword: values.newPassword, idToken });

      if (result.error) {
        throw new Error(result.error);
      }

      toast({
        title: '🔐 Password Changed',
        description: 'You will be logged out for security.',
      });

      await auth.signOut();
      router.push('/');
    } catch (error: any) {
      let errorMessage = error.message;
      if (error.code === 'auth/wrong-password') {
        errorMessage = 'The current password is incorrect.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Try again later.';
      }
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
      passwordForm.reset();
    }
  }

  // Add shipping address handler
  async function onAddShippingAddress(values: z.infer<typeof shippingFormSchema>) {
    if (!user || !firestore) return;
    setIsSubmitting(true);

    try {
      const newAddress: ShippingAddress = {
        id: crypto.randomUUID(),
        ...values,
        isDefault: shippingAddresses.length === 0,
      };

      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        shippingAddresses: arrayUnion(newAddress),
      });

      setShippingAddresses([...shippingAddresses, newAddress]);
      shippingForm.reset();
      setIsAddingAddress(false);
      toast({ title: '📦 Address Saved!', description: 'Ready for your next order.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Delete shipping address handler
  async function deleteShippingAddress(addressId: string) {
    if (!user || !firestore) return;

    const addressToDelete = shippingAddresses.find(a => a.id === addressId);
    if (!addressToDelete) return;

    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        shippingAddresses: arrayRemove(addressToDelete),
      });

      setShippingAddresses(shippingAddresses.filter(a => a.id !== addressId));
      toast({ title: 'Address Removed', description: 'Shipping address deleted.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  }

  // Set default address
  async function setDefaultAddress(addressId: string) {
    if (!user || !firestore) return;

    const updatedAddresses = shippingAddresses.map(addr => ({
      ...addr,
      isDefault: addr.id === addressId,
    }));

    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        shippingAddresses: updatedAddresses,
      });

      setShippingAddresses(updatedAddresses);
      toast({ title: '⭐ Default Updated', description: 'This address will be used for checkout.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  }

  const themeOptions = [
    { value: 'light', title: 'Light', emoji: '☀️', description: 'Clean & minimal' },
    { value: 'dark', title: 'Dark', emoji: '🌑', description: 'Sleek obsidian' },
    { value: 'rose', title: 'Rose', emoji: '🌹', description: 'Warm blush' },
    { value: 'midnight', title: 'Midnight', emoji: '🌌', description: 'Cosmic deep' },
  ];

  if (isUserLoading || !user) {
    return (
      <div className="space-y-6 animate-pulse">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <RouteGuard feature="Settings" action="view">
      <div className="space-y-8 pb-12">

        {/* Hero Header Section */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 p-8">
          {/* Animated Background Pattern */}
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 left-0 w-72 h-72 bg-white/20 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
          </div>

          <div className="relative flex flex-col md:flex-row items-center gap-8">
            {/* Avatar Section */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-pink-500 to-violet-500 rounded-full blur opacity-75 group-hover:opacity-100 transition" />
              <div className="relative">
                <Avatar className="h-28 w-28 ring-4 ring-white/20">
                  <AvatarImage src={avatarPreview || ''} alt="Avatar" className="object-cover object-center" />
                  <AvatarFallback className="text-3xl bg-white/10 text-white">
                    {user?.displayName?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <label
                  htmlFor="avatar-upload"
                  className="absolute -bottom-1 -right-1 p-2 bg-white rounded-full shadow-lg cursor-pointer hover:scale-110 transition-transform"
                >
                  <Camera className="h-4 w-4 text-violet-600" />
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    ref={avatarFileRef}
                    onChange={handleFileSelect}
                    className="hidden"
                    disabled={isUploadingAvatar}
                  />
                </label>
                {isUploadingAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                    <Loader2 className="h-8 w-8 animate-spin text-white" />
                  </div>
                )}
              </div>
              <p className="text-center text-white/50 text-xs mt-2">
                JPG, PNG, WEBP · Max 5 MB
              </p>
            </div>

            {/* User Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-3xl font-bold text-white mb-1">
                {user.displayName || 'Welcome!'}
              </h1>
              <p className="text-white/70 mb-3">{user.email}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-2">
                {userRole && (
                  <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/30">
                    <Sparkles className="h-3 w-3 mr-1" />
                    {userRole}
                  </Badge>
                )}
                {userData?.city && userData?.country && (
                  <Badge className="bg-white/20 text-white border-white/30">
                    <Globe className="h-3 w-3 mr-1" />
                    {userData.city}, {userData.country}
                  </Badge>
                )}
              </div>
            </div>

            {/* Profile Completion */}
            <div className="text-center">
              <ProfileCompletionRing percentage={profileCompletion} />
              <p className="text-white/80 text-sm mt-2">Profile Complete</p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            icon={ShoppingBag}
            label="Orders"
            value="12"
            color="from-blue-500 to-cyan-500"
          />
          <StatCard
            icon={MapPin}
            label="Addresses"
            value={String(shippingAddresses.length)}
            color="from-emerald-500 to-teal-500"
          />
          <StatCard
            icon={Gift}
            label="Rewards"
            value="250"
            color="from-amber-500 to-orange-500"
          />
          <StatCard
            icon={Zap}
            label="Activity Score"
            value="A+"
            color="from-violet-500 to-purple-500"
          />
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 h-14 p-1 bg-muted/50 rounded-2xl">
            <TabsTrigger
              value="profile"
              className="rounded-xl data-[state=active]:bg-background data-[state=active]:shadow-lg transition-all"
            >
              <UserIcon className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger
              value="appearance"
              className="rounded-xl data-[state=active]:bg-background data-[state=active]:shadow-lg transition-all"
            >
              <Palette className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Theme & Language</span>
            </TabsTrigger>
            <TabsTrigger
              value="shop"
              className="rounded-xl data-[state=active]:bg-background data-[state=active]:shadow-lg transition-all"
            >
              <ShoppingBag className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Shop</span>
            </TabsTrigger>
            <TabsTrigger
              value="security"
              className="rounded-xl data-[state=active]:bg-background data-[state=active]:shadow-lg transition-all"
            >
              <Lock className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
            <TabsTrigger
              value="legal"
              className="rounded-xl data-[state=active]:bg-background data-[state=active]:shadow-lg transition-all"
            >
              <Scale className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Legal</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card className="border-0 shadow-xl bg-card/50 backdrop-blur">
              <Form {...profileForm}>
                <form onSubmit={profileForm.handleSubmit(onProfileSubmit)}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500">
                        <UserIcon className="h-5 w-5 text-white" />
                      </div>
                      Personal Information
                    </CardTitle>
                    <CardDescription>This is how others will see you on the platform.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {error && (
                      <Alert variant="destructive" className="animate-in slide-in-from-top">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField control={profileForm.control} name="name" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Display Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Your name" className="h-12 rounded-xl" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={profileForm.control} name="email" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} placeholder="your@email.com" className="h-12 rounded-xl" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    <FormField control={profileForm.control} name="bio" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bio</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="Tell us a bit about yourself..."
                            rows={4}
                            className="rounded-xl resize-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField control={profileForm.control} name="city" render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., Miami" className="h-12 rounded-xl" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={profileForm.control} name="country" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., United States" className="h-12 rounded-xl" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    {/* Social Links Section */}
                    <div className="space-y-4 pt-6 border-t border-muted-foreground/10">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500">
                          <Globe className="h-4 w-4 text-white" />
                        </div>
                        <h3 className="text-lg font-semibold">Social Links</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField control={profileForm.control} name="twitterUrl" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                              X (Twitter)
                            </FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="https://x.com/username" className="h-12 rounded-xl" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={profileForm.control} name="instagramUrl" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Instagram className="h-4 w-4" />
                              Instagram
                            </FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="https://instagram.com/username" className="h-12 rounded-xl" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={profileForm.control} name="facebookUrl" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Facebook className="h-4 w-4" />
                              Facebook
                            </FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="https://facebook.com/username" className="h-12 rounded-xl" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={profileForm.control} name="youtubeUrl" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Youtube className="h-4 w-4" />
                              YouTube
                            </FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="https://youtube.com/@channel" className="h-12 rounded-xl" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={profileForm.control} name="websiteUrl" render={({ field }) => (
                          <FormItem className="md:col-span-2">
                            <FormLabel className="flex items-center gap-2">
                              <Globe className="h-4 w-4" />
                              Website
                            </FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="https://yourwebsite.com" className="h-12 rounded-xl" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="border-t px-6 py-4">
                    <Button
                      type="submit"
                      disabled={isSubmitting || !canEdit}
                      className="h-12 px-8 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
                    >
                      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Changes
                    </Button>
                  </CardFooter>
                </form>
              </Form>
            </Card>
          </TabsContent>

          {/* Appearance Tab */}
          <TabsContent value="appearance">
            <Card className="border-0 shadow-xl bg-card/50 backdrop-blur">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500">
                    <Palette className="h-5 w-5 text-white" />
                  </div>
                  Theme & Appearance
                </CardTitle>
                <CardDescription>Customize how the app looks and feels.</CardDescription>
              </CardHeader>
              <CardContent>
                {!isClient ? <Skeleton className="h-32 w-full" /> : (
                  <RadioGroup
                    value={theme}
                    onValueChange={handleThemeChange}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                  >
                    {themeOptions.map((option) => (
                      <Label
                        key={option.value}
                        htmlFor={option.value}
                        className={cn(
                          'relative p-6 border-2 rounded-2xl cursor-pointer transition-all duration-300',
                          'hover:border-primary/50 hover:shadow-lg hover:scale-[1.02]',
                          theme === option.value
                            ? 'border-primary bg-primary/5 shadow-lg scale-[1.02]'
                            : 'border-muted'
                        )}
                      >
                        <RadioGroupItem value={option.value} id={option.value} className="sr-only" />
                        <div className="text-4xl mb-3">{option.emoji}</div>
                        <div className="font-semibold text-lg">{option.title}</div>
                        <div className="text-sm text-muted-foreground">{option.description}</div>
                        {theme === option.value && (
                          <div className="absolute top-3 right-3">
                            <CheckCircle className="h-6 w-6 text-primary" />
                          </div>
                        )}
                      </Label>
                    ))}
                  </RadioGroup>
                )}
              </CardContent>
            </Card>

            {/* Language and translations */}
            <LanguageSettingsCard isAdmin={userRole === 'Admin'} />

            {/* Brand Studio - Admin Only */}
            {userRole === 'Admin' && (
              <Card className="border-0 shadow-xl bg-gradient-to-br from-pink-500/10 via-purple-500/10 to-indigo-500/10 backdrop-blur border-primary/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-pink-500 to-purple-500">
                          <Sparkles className="h-5 w-5 text-white" />
                        </div>
                        Brand Studio
                      </CardTitle>
                      <CardDescription>Customize your community's visual identity</CardDescription>
                    </div>
                    <Badge className="bg-purple-500/20 text-purple-600 border-purple-500/30">Admin</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Define custom colors, upload logos, and personalize the terminology used throughout your community.
                  </p>
                  <Button
                    onClick={() => router.push('/settings/branding')}
                    className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
                  >
                    <Palette className="h-4 w-4 mr-2" />
                    Open Brand Studio
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Shop Tab */}
          <TabsContent value="shop" className="space-y-6">
            {/* Quick Actions */}
            <Card className="border-0 shadow-xl bg-card/50 backdrop-blur">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500">
                    <Zap className="h-5 w-5 text-white" />
                  </div>
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2">
                <QuickAction icon={ShoppingBag} label="View Order History" badge="2 active" onClick={() => router.push('/orders')} />
                <QuickAction icon={Gift} label="Redeem Rewards" badge="250 pts" />
                <QuickAction icon={Bell} label="Notification Settings" />
              </CardContent>
            </Card>

            {/* Shipping Addresses */}
            <Card className="border-0 shadow-xl bg-card/50 backdrop-blur">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500">
                        <MapPin className="h-5 w-5 text-white" />
                      </div>
                      Shipping Addresses
                    </CardTitle>
                    <CardDescription>Manage where we deliver your orders.</CardDescription>
                  </div>
                  <Button
                    onClick={() => setIsAddingAddress(!isAddingAddress)}
                    size="sm"
                    className="rounded-xl"
                    disabled={!canEdit}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add New
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add Address Form */}
                {isAddingAddress && (
                  <Card className="border-2 border-dashed border-primary/30 bg-primary/5 animate-in slide-in-from-top">
                    <Form {...shippingForm}>
                      <form onSubmit={shippingForm.handleSubmit(onAddShippingAddress)}>
                        <CardContent className="pt-6 space-y-4">
                          <FormField control={shippingForm.control} name="name" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Full Name</FormLabel>
                              <FormControl><Input {...field} placeholder="John Doe" className="h-12 rounded-xl" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={shippingForm.control} name="address" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Street Address</FormLabel>
                              <FormControl><Input {...field} placeholder="123 Main St, Apt 4" className="h-12 rounded-xl" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <div className="grid grid-cols-2 gap-4">
                            <FormField control={shippingForm.control} name="city" render={({ field }) => (
                              <FormItem>
                                <FormLabel>City</FormLabel>
                                <FormControl><Input {...field} placeholder="City" className="h-12 rounded-xl" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={shippingForm.control} name="zip" render={({ field }) => (
                              <FormItem>
                                <FormLabel>ZIP Code</FormLabel>
                                <FormControl><Input {...field} placeholder="12345" className="h-12 rounded-xl" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <FormField control={shippingForm.control} name="country" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Country</FormLabel>
                                <FormControl><Input {...field} placeholder="Country" className="h-12 rounded-xl" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={shippingForm.control} name="phone" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Phone (optional)</FormLabel>
                                <FormControl><Input {...field} placeholder="+1 234 567 8900" className="h-12 rounded-xl" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 pt-0">
                          <Button type="button" variant="ghost" onClick={() => setIsAddingAddress(false)}>Cancel</Button>
                          <Button type="submit" disabled={isSubmitting || !canEdit} className="rounded-xl">
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save Address
                          </Button>
                        </CardFooter>
                      </form>
                    </Form>
                  </Card>
                )}

                {/* Address List */}
                {shippingAddresses.length > 0 ? (
                  <div className="grid gap-4">
                    {shippingAddresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={cn(
                          "flex items-start justify-between p-5 rounded-2xl transition-all",
                          addr.isDefault
                            ? "bg-gradient-to-r from-primary/10 to-primary/5 border-2 border-primary/30"
                            : "bg-muted/50 hover:bg-muted"
                        )}
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold">{addr.name}</p>
                            {addr.isDefault && (
                              <Badge className="bg-primary/20 text-primary">
                                <Star className="h-3 w-3 mr-1 fill-current" />
                                Default
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{addr.address}</p>
                          <p className="text-sm text-muted-foreground">{addr.city}, {addr.zip}</p>
                          <p className="text-sm text-muted-foreground">{addr.country}</p>
                          {addr.phone && <p className="text-sm text-muted-foreground mt-1">📞 {addr.phone}</p>}
                        </div>
                        <div className="flex gap-2">
                          {!addr.isDefault && (
                            <Button variant="ghost" size="sm" onClick={() => setDefaultAddress(addr.id!)} className="rounded-xl">
                              Set Default
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10 rounded-xl"
                            onClick={() => deleteShippingAddress(addr.id!)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                      <MapPin className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground">No addresses saved yet.</p>
                    <p className="text-sm text-muted-foreground">Add one to speed up checkout!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <Card className="border-0 shadow-xl bg-card/50 backdrop-blur">
              <Form {...passwordForm}>
                <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500">
                        <Shield className="h-5 w-5 text-white" />
                      </div>
                      Security Settings
                    </CardTitle>
                    <CardDescription>Keep your account safe and secure.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {error && (
                      <Alert variant="destructive" className="animate-in slide-in-from-top">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <div className="p-4 rounded-2xl bg-muted/50 flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-green-500/10">
                        <CheckCircle className="h-6 w-6 text-green-500" />
                      </div>
                      <div>
                        <p className="font-medium">Password Protected</p>
                        <p className="text-sm text-muted-foreground">Your account is secured with a password.</p>
                      </div>
                    </div>

                    <FormField control={passwordForm.control} name="currentPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Password</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} disabled={isSubmitting} className="h-12 rounded-xl" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={passwordForm.control} name="newPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Password</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} disabled={isSubmitting} className="h-12 rounded-xl" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={passwordForm.control} name="confirmPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm New Password</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} disabled={isSubmitting} className="h-12 rounded-xl" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </CardContent>
                  <CardFooter className="border-t px-6 py-4">
                    <Button
                      type="submit"
                      disabled={isSubmitting || !canEdit}
                      className="h-12 px-8 rounded-xl"
                    >
                      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Update Password
                    </Button>
                  </CardFooter>
                </form>
              </Form>
            </Card>
          </TabsContent>

          {/* Legal Agreements Tab */}
          <TabsContent value="legal">
            <LegalAgreementsSection />
          </TabsContent>
        </Tabs>
      </div>
    </RouteGuard>
  );
}
