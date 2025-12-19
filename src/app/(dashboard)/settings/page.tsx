
'use client';

import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser, useFirestore, useAuth, useDoc, useMemoFirebase } from '@/firebase';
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
import { Loader2, AlertTriangle, Upload, MapPin, Palette, CheckCircle, User as UserIcon, Lock, ShoppingBag, Users2, Plus, Trash2, Star } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { updateUserAvatarAction, updateUserLocationAction, updateUserThemeAction, updateProfileAction, changePasswordAction } from '@/app/actions';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { RouteGuard } from '@/components/auth/route-guard';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import type { ShippingAddress } from '@/lib/shop/products';

// Profile form schema
const profileFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email.'),
  bio: z.string().max(500, 'Bio must be under 500 characters.').optional(),
  city: z.string().optional(),
  country: z.string().optional(),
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

export default function SettingsPage() {
  const { user, isUserLoading, userRole } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [shippingAddresses, setShippingAddresses] = useState<ShippingAddress[]>([]);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const { theme, setTheme } = useTheme();
  const [isClient, setIsClient] = useState(false);

  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const firestore = useFirestore();
  const avatarFileRef = useRef<HTMLInputElement>(null);

  // Get initial tab from URL params
  const initialTab = searchParams.get('tab') || 'profile';

  useEffect(() => {
    setIsClient(true);
  }, []);

  const profileForm = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { name: '', email: '', bio: '', city: '', country: '' },
  });

  const passwordForm = useForm<z.infer<typeof passwordFormSchema>>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const shippingForm = useForm<z.infer<typeof shippingFormSchema>>({
    resolver: zodResolver(shippingFormSchema),
    defaultValues: { name: '', address: '', city: '', zip: '', country: '', phone: '' },
  });

  // Load user data
  useEffect(() => {
    if (!firestore || !user) return;

    setAvatarPreview(user.photoURL || null);

    const userDocRef = doc(firestore, 'users', user.uid);
    getDoc(userDocRef).then(userDocSnap => {
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        profileForm.reset({
          name: user.displayName || '',
          email: user.email || '',
          bio: userData.bio || '',
          city: userData.city || '',
          country: userData.country || '',
        });
        if (userData.shippingAddresses) {
          setShippingAddresses(userData.shippingAddresses);
        }
        if (userData.theme) {
          setTheme(userData.theme);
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
        const result = await updateUserThemeAction({ idToken, theme: newTheme as 'light' | 'dark' | 'pastel' });
        if (result.error) {
          toast({ variant: 'destructive', title: 'Theme Error', description: result.error });
        } else {
          toast({ title: 'Theme Saved', description: 'Your theme preference has been saved.' });
        }
      } catch (error) {
        toast({ variant: 'destructive', title: 'Theme Error', description: 'Failed to save theme preference.' });
      }
    }
  };

  // Avatar upload handler
  const handleAvatarUpload = async (file: File | null) => {
    if (!file || !user) {
      setError("Please select an image file to upload.");
      return;
    }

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

      toast({
        title: 'Avatar Updated',
        description: 'Your new avatar has been saved.',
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
      handleAvatarUpload(file);
    }
  };

  // Profile submit handler
  async function onProfileSubmit(values: z.infer<typeof profileFormSchema>) {
    if (!user) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const idToken = await user.getIdToken();

      // Update display name via Auth
      const result = await updateProfileAction({
        name: values.name,
        email: values.email,
        idToken
      });

      if (result.error) {
        throw new Error(result.error);
      }

      // Update additional fields in Firestore
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        bio: values.bio || '',
        city: values.city || '',
        country: values.country || '',
      });

      toast({
        title: 'Profile Updated',
        description: 'Your profile information has been saved.',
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
        title: 'Password Changed',
        description: 'Your password has been changed. You will be logged out.',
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
      toast({ title: 'Address Added', description: 'Shipping address has been saved.' });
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
      toast({ title: 'Address Deleted', description: 'Shipping address has been removed.' });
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
      toast({ title: 'Default Updated', description: 'Default address has been changed.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  }

  const themeOptions = [
    { value: 'light', title: 'Light', description: 'Default light theme' },
    { value: 'dark', title: 'Dark', description: 'For low-light environments' },
    { value: 'pastel', title: 'Pastel', description: 'Soft, colorful theme' },
  ];

  if (isUserLoading || !user) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <RouteGuard feature="Settings" action="view">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">Manage your profile, preferences, and account settings.</p>
        </div>

        <Tabs defaultValue={initialTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <UserIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Appearance</span>
            </TabsTrigger>
            <TabsTrigger value="shop" className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Shop</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card>
              <Form {...profileForm}>
                <form onSubmit={profileForm.handleSubmit(onProfileSubmit)}>
                  <CardHeader>
                    <CardTitle>Profile Information</CardTitle>
                    <CardDescription>Update your personal information and public profile.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {error && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    {/* Avatar */}
                    <div className="space-y-2">
                      <Label>Avatar</Label>
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <Avatar className="h-20 w-20">
                            <AvatarImage src={avatarPreview || ''} alt="User Avatar" />
                            <AvatarFallback>{user?.displayName?.charAt(0) || 'U'}</AvatarFallback>
                          </Avatar>
                          {isUploadingAvatar && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                              <Loader2 className="h-8 w-8 animate-spin text-white" />
                            </div>
                          )}
                        </div>
                        <Input
                          type="file"
                          accept="image/*"
                          ref={avatarFileRef}
                          onChange={handleFileSelect}
                          disabled={isUploadingAvatar}
                          className="max-w-xs"
                        />
                      </div>
                    </div>

                    {/* Role Badge */}
                    {userRole && (
                      <div className="flex items-center gap-2">
                        <Label>Role</Label>
                        <Badge variant="secondary">{userRole}</Badge>
                      </div>
                    )}

                    {/* Name & Email */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={profileForm.control} name="name" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl><Input {...field} placeholder="Your name" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={profileForm.control} name="email" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl><Input type="email" {...field} placeholder="your@email.com" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    {/* Bio */}
                    <FormField control={profileForm.control} name="bio" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bio</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Tell us about yourself..." rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    {/* Location */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={profileForm.control} name="city" render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl><Input {...field} placeholder="e.g., Bogotá" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={profileForm.control} name="country" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country</FormLabel>
                          <FormControl><Input {...field} placeholder="e.g., Colombia" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                  </CardContent>
                  <CardFooter className="border-t px-6 py-4">
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Profile
                    </Button>
                  </CardFooter>
                </form>
              </Form>
            </Card>
          </TabsContent>

          {/* Appearance Tab */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Customize the look and feel. Your preference is saved to your profile.</CardDescription>
              </CardHeader>
              <CardContent>
                {!isClient ? <Skeleton className="h-24 w-full" /> : (
                  <RadioGroup value={theme} onValueChange={handleThemeChange} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {themeOptions.map((option) => (
                      <Label key={option.value} htmlFor={option.value} className={cn('p-4 border rounded-md cursor-pointer transition-all relative', theme === option.value && 'ring-2 ring-primary border-primary')}>
                        <RadioGroupItem value={option.value} id={option.value} className="sr-only" />
                        {theme === option.value && <CheckCircle className="h-5 w-5 text-primary absolute top-2 right-2" />}
                        <div className="font-semibold mb-2">{option.title}</div>
                        <div className="text-sm text-muted-foreground">{theme === option.value ? 'Current theme' : option.description}</div>
                      </Label>
                    ))}
                  </RadioGroup>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Shop Tab */}
          <TabsContent value="shop" className="space-y-6">
            {/* Order History Link */}
            <Card>
              <CardHeader>
                <CardTitle>Order History</CardTitle>
                <CardDescription>View your past orders and track shipments.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline">
                  <a href="/orders">
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    View Order History
                  </a>
                </Button>
              </CardContent>
            </Card>

            {/* Shipping Addresses */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      Shipping Addresses
                    </CardTitle>
                    <CardDescription>Manage your saved shipping addresses.</CardDescription>
                  </div>
                  <Button onClick={() => setIsAddingAddress(!isAddingAddress)} variant="outline" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Address
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add Address Form */}
                {isAddingAddress && (
                  <Card className="border-dashed">
                    <Form {...shippingForm}>
                      <form onSubmit={shippingForm.handleSubmit(onAddShippingAddress)}>
                        <CardContent className="pt-6 space-y-4">
                          <FormField control={shippingForm.control} name="name" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Full Name</FormLabel>
                              <FormControl><Input {...field} placeholder="John Doe" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={shippingForm.control} name="address" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Address</FormLabel>
                              <FormControl><Input {...field} placeholder="123 Main St, Apt 4" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <div className="grid grid-cols-2 gap-4">
                            <FormField control={shippingForm.control} name="city" render={({ field }) => (
                              <FormItem>
                                <FormLabel>City</FormLabel>
                                <FormControl><Input {...field} placeholder="City" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={shippingForm.control} name="zip" render={({ field }) => (
                              <FormItem>
                                <FormLabel>ZIP Code</FormLabel>
                                <FormControl><Input {...field} placeholder="12345" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <FormField control={shippingForm.control} name="country" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Country</FormLabel>
                                <FormControl><Input {...field} placeholder="Country" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={shippingForm.control} name="phone" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Phone (Optional)</FormLabel>
                                <FormControl><Input {...field} placeholder="+1 234 567 8900" /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                          <Button type="button" variant="ghost" onClick={() => setIsAddingAddress(false)}>Cancel</Button>
                          <Button type="submit" disabled={isSubmitting}>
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
                      <div key={addr.id} className="flex items-start justify-between p-4 border rounded-lg">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{addr.name}</p>
                            {addr.isDefault && <Badge variant="secondary"><Star className="h-3 w-3 mr-1" />Default</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">{addr.address}</p>
                          <p className="text-sm text-muted-foreground">{addr.city}, {addr.zip}</p>
                          <p className="text-sm text-muted-foreground">{addr.country}</p>
                          {addr.phone && <p className="text-sm text-muted-foreground">{addr.phone}</p>}
                        </div>
                        <div className="flex gap-2">
                          {!addr.isDefault && (
                            <Button variant="ghost" size="sm" onClick={() => setDefaultAddress(addr.id!)}>
                              Set Default
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => deleteShippingAddress(addr.id!)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm py-4 text-center">No shipping addresses saved yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <Card>
              <Form {...passwordForm}>
                <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}>
                  <CardHeader>
                    <CardTitle>Change Password</CardTitle>
                    <CardDescription>Update your password. You'll be logged out after changing.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {error && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                    <FormField control={passwordForm.control} name="currentPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Password</FormLabel>
                        <FormControl><Input type="password" {...field} disabled={isSubmitting} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={passwordForm.control} name="newPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>New Password</FormLabel>
                        <FormControl><Input type="password" {...field} disabled={isSubmitting} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={passwordForm.control} name="confirmPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm New Password</FormLabel>
                        <FormControl><Input type="password" {...field} disabled={isSubmitting} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </CardContent>
                  <CardFooter className="border-t px-6 py-4">
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Change Password
                    </Button>
                  </CardFooter>
                </form>
              </Form>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </RouteGuard>
  );
}
