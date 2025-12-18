
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Star, Loader2 } from 'lucide-react';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';


const formSchema = z.object({
  rating: z.number().min(1, 'Please select a rating.'),
  comment: z.string().min(10, 'Comment must be at least 10 characters.').max(500, 'Comment is too long.'),
});

interface ReviewFormProps {
  productId: string;
  productName: string;
}

export function ReviewForm({ productId, productName }: ReviewFormProps) {
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      rating: 0,
      comment: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!firestore || !user) {
        toast({ variant: 'destructive', title: 'You must be logged in to submit a review.'});
        return;
    }
    setIsSubmitting(true);
    
    try {
        const reviewRef = collection(firestore, `products/${productId}/reviews`);
        const reviewData = {
            ...values,
            productId: productId,
            productName: productName,
            userId: user.uid,
            displayName: user.displayName || user.email?.split('@')[0],
            createdAt: serverTimestamp()
        };
        
        await addDocumentNonBlocking(reviewRef, reviewData);
        
        toast({
            title: 'Review Submitted!',
            description: 'Thank you for your feedback.',
        });
        
        form.reset();

    } catch (error: any) {
         toast({
            variant: 'destructive',
            title: 'Submission Failed',
            description: error.message || 'Could not submit your review.',
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <Card className="mt-12 max-w-4xl mx-auto">
        <CardHeader>
            <CardTitle>Write a Review</CardTitle>
            <CardDescription>Share your thoughts about this product with other customers.</CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                control={form.control}
                name="rating"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Your Rating</FormLabel>
                    <FormControl>
                        <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                            <button
                            key={i}
                            type="button"
                            onMouseEnter={() => setHoverRating(i + 1)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => field.onChange(i + 1)}
                            >
                            <Star
                                className={cn(
                                'h-6 w-6 cursor-pointer transition-colors',
                                (hoverRating || field.value) > i
                                    ? 'text-yellow-400 fill-yellow-400'
                                    : 'text-gray-300'
                                )}
                            />
                            </button>
                        ))}
                        </div>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="comment"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Your Review</FormLabel>
                    <FormControl>
                        <Textarea
                        placeholder="What did you like or dislike? What did you use this product for?"
                        {...field}
                        />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Review
                </Button>
            </form>
            </Form>
        </CardContent>
    </Card>
  );
}

