
'use client';

import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Review } from '@/lib/shop/products';
import { collection, query, orderBy } from 'firebase/firestore';
import { Star, MessageSquare } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';

interface ReviewsSectionProps {
  productId: string;
}

const StarRating = ({ rating }: { rating: number }) => (
  <div className="flex items-center">
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`h-5 w-5 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
          }`}
      />
    ))}
  </div>
);

export function ReviewsSection({ productId }: ReviewsSectionProps) {
  const firestore = useFirestore();
  const reviewsQuery = useMemoFirebase(
    () =>
      firestore
        ? query(
          collection(firestore, `products/${productId}/reviews`),
          orderBy('createdAt', 'desc')
        )
        : null,
    [firestore, productId]
  );

  const { data: reviews, isLoading } = useCollection<Review>(reviewsQuery);

  if (isLoading) {
    return <ReviewsSkeleton />;
  }

  if (!reviews || reviews.length === 0) {
    return (
      <div className="py-12">
        <div className="text-center max-w-2xl mx-auto">
          <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
          <h2 className="mt-4 text-2xl font-semibold">No Reviews Yet</h2>
          <p className="mt-2 text-muted-foreground">
            Be the first to share your thoughts on this product.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="py-12">
      <h2 className="text-3xl font-bold text-center mb-10 font-headline tracking-tight">
        Customer Reviews
      </h2>
      <div className="space-y-8 max-w-4xl mx-auto">
        {reviews.map((review) => (
          <div key={review.id} className="flex gap-4">
            <Avatar>
              <AvatarFallback>
                {review.displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{review.displayName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(review.createdAt.seconds * 1000), { addSuffix: true })}
                </p>
              </div>
              <StarRating rating={review.rating} />
              <p className="mt-2 text-muted-foreground">{review.comment}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function ReviewsSkeleton() {
  return (
    <div className="py-12">
      <Skeleton className="h-9 w-64 mx-auto mb-10" />
      <div className="space-y-8 max-w-4xl mx-auto">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
