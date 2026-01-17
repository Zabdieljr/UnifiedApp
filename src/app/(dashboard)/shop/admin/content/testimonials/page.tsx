'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Plus, Trash2, Edit, Star } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from '@/components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

type Testimonial = {
    id: string;
    name: string;
    title: string;
    quote: string;
    avatar: string;
};

const formSchema = z.object({
    name: z.string().min(1, 'Name is required.'),
    title: z.string().min(1, 'Title is required.'),
    quote: z.string().min(10, 'Quote must be at least 10 characters.'),
    avatar: z.string().min(1, 'Avatar initials are required.').max(2, 'Max 2 characters.'),
});

type FormValues = z.infer<typeof formSchema>;

export default function TestimonialsPage() {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const firestore = useFirestore();
    const { toast } = useToast();

    const testimonialsQuery = useMemoFirebase(
        () => (firestore ? collection(firestore, 'testimonials') : null),
        [firestore]
    );
    const { data: testimonials, isLoading } = useCollection<Testimonial>(testimonialsQuery);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: { name: '', title: '', quote: '', avatar: '' },
    });

    useEffect(() => {
        if (isDialogOpen && editingTestimonial) {
            form.reset({
                name: editingTestimonial.name,
                title: editingTestimonial.title,
                quote: editingTestimonial.quote,
                avatar: editingTestimonial.avatar,
            });
        } else if (isDialogOpen) {
            form.reset({ name: '', title: '', quote: '', avatar: '' });
        }
    }, [isDialogOpen, editingTestimonial, form]);

    const handleOpenCreate = () => {
        setEditingTestimonial(null);
        setIsDialogOpen(true);
    };

    const handleOpenEdit = (testimonial: Testimonial) => {
        setEditingTestimonial(testimonial);
        setIsDialogOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!firestore) return;
        setDeletingId(id);
        try {
            await deleteDoc(doc(firestore, 'testimonials', id));
            toast({ title: 'Testimonial Deleted' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete.' });
        } finally {
            setDeletingId(null);
        }
    };

    const onSubmit = async (values: FormValues) => {
        if (!firestore) return;
        setIsSaving(true);

        const docRef = editingTestimonial
            ? doc(firestore, 'testimonials', editingTestimonial.id)
            : doc(collection(firestore, 'testimonials'));

        const dataToSave = {
            ...values,
            id: docRef.id,
        };

        setDocumentNonBlocking(docRef, dataToSave, { merge: true });

        toast({
            title: editingTestimonial ? 'Testimonial Updated' : 'Testimonial Created',
            description: `"${values.name}" has been saved.`,
        });

        setTimeout(() => {
            setIsSaving(false);
            setIsDialogOpen(false);
        }, 500);
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button asChild variant="outline" size="icon">
                        <Link href="/shop/admin/content">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight font-headline">Testimonials</h1>
                        <p className="text-muted-foreground">Manage customer testimonials for the homepage.</p>
                    </div>
                </div>
                <Button onClick={handleOpenCreate}>
                    <Plus className="mr-2 h-4 w-4" /> Add Testimonial
                </Button>
            </div>

            {isLoading && (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((i) => (
                        <Card key={i}>
                            <CardHeader className="flex flex-row items-center gap-4">
                                <Skeleton className="h-12 w-12 rounded-full" />
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-3 w-16" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-3/4 mt-2" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {!isLoading && testimonials && testimonials.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {testimonials.map((testimonial) => (
                        <Card key={testimonial.id} className="relative group">
                            <CardHeader className="flex flex-row items-center gap-4">
                                <Avatar className="h-12 w-12">
                                    <AvatarFallback className="bg-primary/20 text-primary font-headline">
                                        {testimonial.avatar}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <CardTitle className="text-base">{testimonial.name}</CardTitle>
                                    <CardDescription>{testimonial.title}</CardDescription>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="flex gap-0.5 mb-2">
                                    {[1, 2, 3, 4, 5].map((i) => (
                                        <Star key={i} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                    ))}
                                </div>
                                <p className="text-sm text-muted-foreground italic">"{testimonial.quote}"</p>
                            </CardContent>
                            <div className="absolute top-2 right-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex gap-1">
                                <Button size="icon" variant="ghost" onClick={() => handleOpenEdit(testimonial)}>
                                    <Edit className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button size="icon" variant="ghost" className="text-destructive">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete Testimonial?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently remove "{testimonial.name}"'s testimonial.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                                onClick={() => handleDelete(testimonial.id)}
                                                className="bg-destructive hover:bg-destructive/90"
                                                disabled={deletingId === testimonial.id}
                                            >
                                                {deletingId === testimonial.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {!isLoading && (!testimonials || testimonials.length === 0) && (
                <Card className="py-16">
                    <CardContent className="text-center">
                        <p className="text-muted-foreground">No testimonials yet.</p>
                        <Button onClick={handleOpenCreate} className="mt-4">
                            <Plus className="mr-2 h-4 w-4" /> Add Your First Testimonial
                        </Button>
                    </CardContent>
                </Card>
            )}

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingTestimonial ? 'Edit Testimonial' : 'Add Testimonial'}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Customer Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., Sarah J." {...field} disabled={isSaving} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="title"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Title / Role</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., Skincare Enthusiast" {...field} disabled={isSaving} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="avatar"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Avatar Initials</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., SJ" maxLength={2} {...field} disabled={isSaving} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="quote"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Quote</FormLabel>
                                        <FormControl>
                                            <Textarea
                                                placeholder="What did this customer say about your products?"
                                                rows={3}
                                                {...field}
                                                disabled={isSaving}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary" disabled={isSaving}>
                                        Cancel
                                    </Button>
                                </DialogClose>
                                <Button type="submit" disabled={isSaving}>
                                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {editingTestimonial ? 'Save Changes' : 'Add Testimonial'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
