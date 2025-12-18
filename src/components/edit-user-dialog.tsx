
'use client';

import { useState, useEffect, ReactNode } from 'react';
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
import { useToast } from '@/hooks/use-toast';
import { UserData } from './users-table';
import { useUser, useFirestore } from '@/firebase';
import { Advisor } from '@/app/(dashboard)/advisors/page';
import { doc, getDoc } from 'firebase/firestore';


const formSchema = z.object({
  uid: z.string().min(1),
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email(),
  role: z.enum(['Admin', 'Farmer', 'Advisor', 'Moderator', 'Sponsor', 'pending']),
  farmName: z.string().optional(),
  farmLocation: z.string().optional(),
  mainCrops: z.string().optional(), // Input as comma-separated string
  assignedAdvisorId: z.string().optional(),
});

interface EditUserDialogProps {
  userToEdit: UserData;
  children?: ReactNode; // Make trigger button a child
}

export function EditUserDialog({ userToEdit, children }: EditUserDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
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
    },
  });

  useEffect(() => {
    async function fetchInitialData() {
        if (isOpen && firestore) {
            // Fetch advisors
            const advisorResult = await getAdvisorsAction();
            if (advisorResult.advisors) {
                setAdvisors(advisorResult.advisors);
            }

            // Fetch full user data to populate CRM fields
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
      
      const payload = { ...values, idToken };
      // If the value is 'unassigned', send an empty string to the action to clear the field in Firestore
      if (payload.assignedAdvisorId === 'unassigned') {
        payload.assignedAdvisorId = '';
      }
      
      const result = await updateUserAction(payload);

      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'User Updated',
          description: `User "${values.name}" has been successfully updated.`,
        });
        setIsOpen(false);
      }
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
                      <SelectItem value="pending">pending</SelectItem>
                      <SelectItem value="Farmer">Farmer</SelectItem>
                      <SelectItem value="Advisor">Advisor</SelectItem>
                      <SelectItem value="Moderator">Moderator</SelectItem>
                      <SelectItem value="Sponsor">Sponsor</SelectItem>
                      <SelectItem value="Admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <hr className="my-4" />
            <h3 className="text-lg font-semibold">CRM Details</h3>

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

