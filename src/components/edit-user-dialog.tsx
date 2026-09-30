
'use client';

import { useState, useEffect, ReactNode } from 'react';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FilePenLine, Loader2, AlertTriangle, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getAdvisorsAction, updateUserAction } from '@/app/actions';
import { getRolesAction } from '@/app/actions/role-actions';
import { Role } from '@/app/actions/role-constants';
import { useToast } from '@/hooks/use-toast';
import { UserData } from './users-table';
import { useUser, useFirestore } from '@/firebase';
import { Advisor } from '@/app/(dashboard)/advisors/page';
import { doc, getDoc } from 'firebase/firestore';
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled } from '@/lib/brand/packs';


const formSchema = z.object({
  uid: z.string().min(1),
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email(),
  role: z.string(),
  farmName: z.string().optional(),
  farmLocation: z.string().optional(),
  mainCrops: z.string().optional(), // Input as comma-separated string
  assignedAdvisorId: z.string().optional(),
  // Expert Profile Fields
  expertTitle: z.string().optional(),
  expertSpecialty: z.string().optional(),
  expertBio: z.string().optional(),
  expertRate: z.string().optional(),
});

interface EditUserDialogProps {
  userToEdit: UserData;
  children?: ReactNode; // Make trigger button a child
}

export function EditUserDialog({ userToEdit, children }: EditUserDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { brand } = useBrand();
  const agriculture = isAgricultureEnabled(brand);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [fullUserData, setFullUserData] = useState<any>(null);
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      uid: userToEdit.uid,
      name: userToEdit.displayName || '',
      email: userToEdit.email || '',
      role: userToEdit.role || 'pending',
      farmName: '',
      farmLocation: '',
      mainCrops: '',
      assignedAdvisorId: 'unassigned',
      // Expert Profile Defaults
      expertTitle: '',
      expertSpecialty: '',
      expertBio: '',
      expertRate: '100',
    },
  });

  const selectedRole = form.watch('role');

  useEffect(() => {
    async function fetchInitialData() {
      if (isOpen && firestore) {
        // Fetch advisors and roles in parallel
        const [advisorResult, rolesResult] = await Promise.all([
          getAdvisorsAction(),
          getRolesAction()
        ]);

        if (advisorResult.advisors) {
          setAdvisors(advisorResult.advisors);
        }
        if (rolesResult.roles) {
          setRoles(rolesResult.roles);
        }

        const userDocRef = doc(firestore, "users", userToEdit.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          setFullUserData(userData);
          form.reset({
            uid: userToEdit.uid,
            name: userToEdit.displayName || '',
            email: userToEdit.email || '',
            role: userToEdit.role || 'pending',
            farmName: userData.farmName || '',
            farmLocation: userData.farmLocation || '',
            mainCrops: (userData.mainCrops || []).join(', '),
            assignedAdvisorId: userData.assignedAdvisorId || 'unassigned',
            // Populate Expert Profile
            expertTitle: userData.expertProfile?.title || '',
            expertSpecialty: (userData.expertProfile?.specialties || []).join(', '),
            expertBio: userData.expertProfile?.bio || '',
            expertRate: (userData.expertProfile?.hourlyRate || 100).toString(),
          });
        } else {
          form.reset({
            uid: userToEdit.uid,
            name: userToEdit.displayName || '',
            email: userToEdit.email || '',
            role: userToEdit.role || 'pending',
            farmName: '',
            farmLocation: '',
            mainCrops: '',
            assignedAdvisorId: 'unassigned',
            expertTitle: '',
            expertSpecialty: '',
            expertBio: '',
            expertRate: '100',
          });
        }
        setError(null);
      }
    }
    fetchInitialData();
  }, [userToEdit, form, isOpen, firestore]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!currentUser) {
      setError("You must be logged in to perform this action.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const idToken = await currentUser.getIdToken();

      // 1. Standard Update
      const payload = { ...values, idToken };
      if (payload.assignedAdvisorId === 'unassigned') {
        payload.assignedAdvisorId = '';
      }

      const result = await updateUserAction(payload);

      if (result.error) {
        setError(result.error);
        setIsSubmitting(false);
        return;
      }

      // 2. Expert Profile Update (if Advisor)
      if (values.role === 'Advisor') {
        const { promoteToExpertAction } = await import('@/app/actions/consultation-actions');

        const expertPayload = {
          title: values.expertTitle,
          specialty: values.expertSpecialty?.split(',').map(s => s.trim()).filter(Boolean),
          bio: values.expertBio,
          hourlyRate: parseInt(values.expertRate || '0'),
        };

        const expertResult = await promoteToExpertAction(await getIdTokenOrThrow(), values.uid, expertPayload);
        if (!expertResult.success) {
          setError(expertResult.error || 'Failed to update expert profile');
          setIsSubmitting(false);
          return;
        }
      }

      toast({
        title: 'User Updated',
        description: `User "${values.name}" has been successfully updated.`,
      });
      setIsOpen(false);

    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const trigger = children ? (
    <DialogTrigger asChild>{children}</DialogTrigger>
  ) : (
    <DialogTrigger asChild>
      <Button variant="ghost" size="sm" className='gap-2 w-full justify-start'>
        <FilePenLine className="h-4 w-4" />
        Edit
      </Button>
    </DialogTrigger>
  );


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>
            Update the user's details and CRM information below.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="user@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {roles.length > 0 ? (
                        roles.map((role) => (
                          <SelectItem key={role.name} value={role.name}>
                            {role.name}{role.name === 'Advisor' ? ' (Expert)' : ''}
                          </SelectItem>
                        ))
                      ) : (
                        <>
                          <SelectItem value="pending">pending</SelectItem>
                          <SelectItem value="Member">Member</SelectItem>
                          <SelectItem value="Advisor">Advisor (Expert)</SelectItem>
                          <SelectItem value="Investor">Investor</SelectItem>
                          <SelectItem value="Moderator">Moderator</SelectItem>
                          <SelectItem value="Regular">Regular</SelectItem>
                          <SelectItem value="Sponsor">Sponsor</SelectItem>
                          <SelectItem value="Admin">Admin</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedRole === 'Advisor' && (
              <div className="rounded-lg border p-4 bg-muted/30 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <User className="h-4 w-4 text-violet-500" />
                  <h4 className="font-semibold text-sm">Expert Profile Configuration</h4>
                </div>

                <FormField
                  control={form.control}
                  name="expertTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Senior Agronomist" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="expertRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hourly Rate ($)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="100" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="expertSpecialty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Specialties</FormLabel>
                        <FormControl>
                          <Input placeholder="Soils, Pests (comma sep)" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="expertBio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bio</FormLabel>
                      <FormControl>
                        <Input placeholder="Brief professional bio..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <hr className="my-4" />
            <h3 className="text-lg font-semibold">CRM Details</h3>

            {agriculture && (<>
            <FormField
              control={form.control}
              name="farmName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Farm Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Finca La Esperanza" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="farmLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Farm Location</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Vereda El Jardín, Anserma, Caldas" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="mainCrops"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Main Crops</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Coffee, Avocado, Plantain" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            </>)}

            <FormField
              control={form.control}
              name="assignedAdvisorId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assigned Advisor</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an advisor" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {advisors.map(advisor => (
                        <SelectItem key={advisor.id} value={advisor.id}>
                          {advisor.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />


            <DialogFooter className="pt-4 sticky bottom-0 bg-background pb-0 -mb-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

