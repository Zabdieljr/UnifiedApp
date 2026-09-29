'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FilePenLine, Loader2, AlertTriangle, Plus } from 'lucide-react';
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { createOrUpdatePestTopicAction, PestTopic } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
    name: z.string().min(1, "Name is required."),
    translationKey: z.string().min(1, "Translation Key is required."),
});

interface PestTopicDialogProps {
    topic?: PestTopic;
    onSaved?: () => void;
}

export function PestTopicDialog({ topic, onSaved }: PestTopicDialogProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: topic?.name || '',
            translationKey: topic?.translationKey || '',
        },
    });

    useEffect(() => {
        if (isOpen) {
            form.reset({
                name: topic?.name || '',
                translationKey: topic?.translationKey || '',
            });
            setError(null);
        }
    }, [topic, form, isOpen]);

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsSubmitting(true);
        setError(null);
        try {
            const formData = new FormData();
            if (topic?.id) formData.append('id', topic.id);
            formData.append('name', values.name);
            formData.append('translationKey', values.translationKey);

            const fileInput = document.getElementById('topic-image') as HTMLInputElement;
            if (fileInput && fileInput.files && fileInput.files[0]) {
                formData.append('image', fileInput.files[0]);
            }

            const result = await createOrUpdatePestTopicAction(await getIdTokenOrThrow(), formData);

            if (result.error) {
                setError(result.error);
            } else {
                toast({
                    title: topic ? 'Topic Updated' : 'Topic Created',
                    description: `Topic "${values.name}" has been successfully saved.`,
                });
                setIsOpen(false);
                if (onSaved) onSaved();
            }
        } catch (e: any) {
            setError(e.message || 'An unexpected error occurred.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {topic ? (
                    <Button variant="ghost" size="icon">
                        <FilePenLine className="h-4 w-4" />
                    </Button>
                ) : (
                    <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Topic
                    </Button>
                )}

            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{topic ? 'Edit Topic' : 'Create Topic'}</DialogTitle>
                    <DialogDescription>
                        {topic ? 'Update the topic details below.' : 'Add a new pest topic.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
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
                                    <FormLabel>Name *</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g. Morphology" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="translationKey"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Translation Key *</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g. MORPHOLOGY" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormItem>
                            <FormLabel>Icon</FormLabel>
                            <Input id="topic-image" type="file" accept="image/*" />
                        </FormItem>

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="outline">
                                    Cancel
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

