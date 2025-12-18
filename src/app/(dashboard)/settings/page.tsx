
'use client';

import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser, useFirestore, useAuth } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, Upload, MapPin, Palette, CheckCircle, User as UserIcon, Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { updateUserAvatarAction, updateUserLocationAction, updateUserThemeAction, updateProfileAction, changePasswordAction } from '@/app/actions';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';

const profileFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email.'),
  farmName: z.string().optional(),
  farmLocation: z.string().optional(),
  mainCrops: z.string().optional(),
});

const passwordFormSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
    confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords don't match.",
    path: ['confirmPassword'],
});

const locationFormSchema = z.object({
  city: z.string().min(1, 'City is required.'),
  country: z.string().min(1, 'Country is required.'),
});


export default function SettingsPage() {
  const { user, isUserLoading } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ city: string; country: string } | null>(null);
  const { theme, setTheme } = useTheme();
  const [isClient, setIsClient] = useState(false);

  const { toast } = useToast();
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const avatarFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const profileForm = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { name: '', email: '', farmName: '', farmLocation: '', mainCrops: '' },
  });

  const passwordForm = useForm<z.infer<typeof passwordFormSchema>>({
    resolver: zodResolver(passwordFormSchema),
     defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const locationForm = useForm<z.infer<typeof locationFormSchema>>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: { city: '', country: '' },
  });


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
            farmName: userData.farmName || '',
            farmLocation: userData.farmLocation || '',
            mainCrops: (userData.mainCrops || []).join(', '),
          });
          if (userData.city && userData.country) {
            const location = { city: userData.city, country: userData.country };
            locationForm.reset(location);
            setCurrentLocation(location);
          }
          if (userData.theme) {
            setTheme(userData.theme);
          }
        }
    });
  }, [user, firestore, profileForm, locationForm, setTheme]);

  useEffect(() => {
      if(!user && !isUserLoading) {
          router.push('/');
      }
  }, [user, isUserLoading, router]);


  const handleThemeChange = async (newTheme: string) => {
    setTheme(newTheme);
    if (user) {
      try {
        const idToken = await user.getIdToken();
        const result = await updateUserThemeAction({ idToken, theme: newTheme as 'light' | 'dark' | 'pastel' });
        if (result.error) {
          toast({ variant: 'destructive', title: 'Theme Error', description: result.error });
        } else {
          toast({ title: 'Theme Saved', description: 'Your theme preference has been saved to your profile.' });
        }
      } catch (error) {
        toast({ variant: 'destructive', title: 'Theme Error', description: 'Failed to save theme preference.' });
      }
    }
  };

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
        // Revert preview on error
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


  async function onProfileSubmit(values: z.infer<typeof profileFormSchema>) {
    if (!user) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const idToken = await user.getIdToken();
      const result = await updateProfileAction({...values, idToken});

      if (result.error) {
        throw new Error(result.error);
      }
      
      toast({
          title: 'Profile Updated',
          description: 'Your profile information has been successfully updated.',
      });

    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onPasswordSubmit(values: z.infer<typeof passwordFormSchema>) {
    if (!user || !user.email) return;

    setIsSubmitting(true);
    setError(null);

    try {
        // Step 1: Re-authenticate the user on the client-side
        const credential = EmailAuthProvider.credential(user.email, values.currentPassword);
        await reauthenticateWithCredential(user, credential);

        // Step 2: If successful, call the server action to change the password
        const idToken = await user.getIdToken();
        const result = await changePasswordAction({ newPassword: values.newPassword, idToken });

        if (result.error) {
            throw new Error(result.error);
        }
        
        toast({
            title: 'Password Changed',
            description: 'Your password has been changed. You will be logged out.',
        });

        // Step 3: Log the user out for security
        await auth.signOut();
        router.push('/');

    } catch (error: any) {
        let errorMessage = error.message;
        if (error.code === 'auth/wrong-password') {
            errorMessage = 'The current password you entered is incorrect. Please try again.';
        } else if (error.code === 'auth/too-many-requests') {
            errorMessage = 'Too many failed attempts. Please try again later.';
        }
        setError(errorMessage);
    } finally {
        setIsSubmitting(false);
        passwordForm.reset();
    }
  }

  async function onLocationSubmit(values: z.infer<typeof locationFormSchema>) {
    if (!user) return;

    setIsSubmitting(true);
    setError(null);

    try {
        const idToken = await user.getIdToken();
        const result = await updateUserLocationAction({ ...values, idToken });

        if (result.error) {
            throw new Error(result.error);
        }

        setCurrentLocation(values);
        toast({
            title: 'Location Updated',
            description: 'Your location has been successfully saved.',
        });

    } catch (error: any) {
        setError(error.message);
    } finally {
        setIsSubmitting(false);
    }
  }

  const themeOptions = [
    { value: 'light', title: 'Light', description: 'The default light theme.' },
    { value: 'dark', title: 'Dark', description: 'A theme for lower light.' },
    { value: 'pastel', title: 'Pastel', description: 'A soft, colorful theme.' },
  ];

  if (isUserLoading || !user) {
    return (
        <div className="grid gap-6">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-56 w-full" />
        </div>
    )
  }

  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Farmer', 'Moderator', 'Sponsor']}>
      <div className="grid gap-6">
        <Card>
          <Form {...profileForm}>
            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><UserIcon /> Profile</CardTitle>
                  <CardDescription>Manage your personal and farm information.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {error && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                  )}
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
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={profileForm.control} name="farmName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Farm Name</FormLabel>
                        <FormControl><Input {...field} placeholder="e.g. Finca La Esmeralda" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={profileForm.control} name="farmLocation" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Farm Location</FormLabel>
                        <FormControl><Input {...field} placeholder="e.g. Anserma, Caldas" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                   <FormField control={profileForm.control} name="mainCrops" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Main Crops</FormLabel>
                        <FormControl><Input {...field} placeholder="e.g. Coffee, Avocado (comma-separated)" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                </CardContent>
                <CardFooter className="border-t px-6 py-4">
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Save Profile
                    </Button>
                </CardFooter>
            </form>
          </Form>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Palette /> Appearance</CardTitle>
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
                          <div className="text-sm text-muted-foreground">{theme === option.value ? 'Current theme' : 'Apply this theme'}</div>
                      </Label>
                      ))}
                  </RadioGroup>
              )}
          </CardContent>
        </Card>
        
        <Card>
          <Form {...locationForm}>
              <form onSubmit={locationForm.handleSubmit(onLocationSubmit)}>
                  <CardHeader>
                      <CardTitle className="flex items-center gap-2"><MapPin /> Location</CardTitle>
                      <CardDescription>Set your location for more accurate features like moon phases.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      {error && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                      {currentLocation && (
                          <div className="p-3 bg-muted rounded-md text-sm text-muted-foreground">Current Location: <span className="font-semibold text-foreground">{currentLocation.city}, {currentLocation.country}</span></div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField control={locationForm.control} name="city" render={({ field }) => (
                              <FormItem><FormLabel>City</FormLabel><FormControl><Input placeholder="e.g., Bogotá" {...field} disabled={isSubmitting} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={locationForm.control} name="country" render={({ field }) => (
                              <FormItem><FormLabel>Country</FormLabel><FormControl><Input placeholder="e.g., Colombia" {...field} disabled={isSubmitting} /></FormControl><FormMessage /></FormItem>
                          )} />
                      </div>
                  </CardContent>
                  <CardFooter className="border-t px-6 py-4">
                      <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Location</Button>
                  </CardFooter>
              </form>
          </Form>
        </Card>

        <Card>
          <Form {...passwordForm}>
              <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}>
                  <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Lock /> Security</CardTitle>
                  <CardDescription>Change your password here. After saving, you'll be logged out.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                  {error && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                  <FormField control={passwordForm.control} name="currentPassword" render={({ field }) => (
                      <FormItem><FormLabel>Current Password</FormLabel><FormControl><Input type="password" {...field} disabled={isSubmitting} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={passwordForm.control} name="newPassword" render={({ field }) => (
                      <FormItem><FormLabel>New Password</FormLabel><FormControl><Input type="password" {...field} disabled={isSubmitting} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={passwordForm.control} name="confirmPassword" render={({ field }) => (
                      <FormItem><FormLabel>Confirm New Password</FormLabel><FormControl><Input type="password" {...field} disabled={isSubmitting} /></FormControl><FormMessage /></FormItem>
                  )} />
                  </CardContent>
                  <CardFooter className="border-t px-6 py-4">
                      <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Password</Button>
                  </CardFooter>
              </form>
          </Form>
        </Card>
      </div>
    </RoleBasedGuard>
  )
}

