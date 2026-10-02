'use client';

import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Star, User, ThumbsUp, Loader2, Send } from 'lucide-react';
import { doc, getDoc, setDoc, updateDoc, arrayUnion, collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase';
import { useFirebase } from '@/firebase/provider';

interface Review {
    id: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    rating: number;
    content: string;
    helpfulCount: number;
    createdAt: Date;
}

interface CourseReviewsProps {
    courseId: string;
    courseTitle: string;
}

export function CourseReviews({ courseId, courseTitle }: CourseReviewsProps) {
    const t = useTranslations('academy.reviews');
    const locale = useLocale();
    const { user } = useFirebase();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [averageRating, setAverageRating] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [userReview, setUserReview] = useState<Review | null>(null);

    // New review form
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [reviewText, setReviewText] = useState('');
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        loadReviews();
    }, [courseId]);

    const loadReviews = async () => {
        setLoading(true);
        try {
            const reviewsRef = collection(db, 'courses', courseId, 'reviews');
            const q = query(reviewsRef, orderBy('createdAt', 'desc'), limit(10));
            const snapshot = await getDocs(q);

            const loadedReviews: Review[] = [];
            let totalRating = 0;

            snapshot.forEach((doc) => {
                const data = doc.data() as Review;
                loadedReviews.push({ ...data, id: doc.id });
                totalRating += data.rating;

                if (user && data.userId === user.uid) {
                    setUserReview(data);
                }
            });

            setReviews(loadedReviews);
            if (loadedReviews.length > 0) {
                setAverageRating(totalRating / loadedReviews.length);
            }
        } catch (error) {
            console.error('Error loading reviews:', error);
        }
        setLoading(false);
    };

    const submitReview = async () => {
        if (!user || rating === 0) return;

        setSubmitting(true);
        try {
            const reviewId = `review_${user.uid}`;
            const review: Review = {
                id: reviewId,
                userId: user.uid,
                userName: user.displayName || 'Anonymous',
                userAvatar: user.photoURL || undefined,
                rating,
                content: reviewText.trim(),
                helpfulCount: 0,
                createdAt: new Date(),
            };

            await setDoc(doc(db, 'courses', courseId, 'reviews', reviewId), review);

            setReviews(prev => [review, ...prev.filter(r => r.userId !== user.uid)]);
            setUserReview(review);
            setShowForm(false);

            // Recalculate average
            const allRatings = reviews.filter(r => r.userId !== user.uid).map(r => r.rating);
            allRatings.push(rating);
            setAverageRating(allRatings.reduce((a, b) => a + b, 0) / allRatings.length);
        } catch (error) {
            console.error('Error submitting review:', error);
        }
        setSubmitting(false);
    };

    const markHelpful = async (reviewId: string) => {
        if (!user) return;

        try {
            const reviewRef = doc(db, 'courses', courseId, 'reviews', reviewId);
            await updateDoc(reviewRef, {
                helpfulCount: reviews.find(r => r.id === reviewId)!.helpfulCount + 1
            });

            setReviews(prev => prev.map(r =>
                r.id === reviewId
                    ? { ...r, helpfulCount: r.helpfulCount + 1 }
                    : r
            ));
        } catch (error) {
            console.error('Error marking helpful:', error);
        }
    };

    const StarRating = ({ value, interactive = false }: { value: number; interactive?: boolean }) => (
        <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    disabled={!interactive}
                    onClick={() => interactive && setRating(star)}
                    onMouseEnter={() => interactive && setHoverRating(star)}
                    onMouseLeave={() => interactive && setHoverRating(0)}
                    className={`${interactive ? 'cursor-pointer' : 'cursor-default'}`}
                >
                    <Star
                        className={`w-5 h-5 ${star <= (interactive ? (hoverRating || rating) : value)
                                ? 'text-yellow-500 fill-yellow-500'
                                : 'text-muted-foreground'
                            } transition-colors`}
                    />
                </button>
            ))}
        </div>
    );

    return (
        <Card className="border-border/50">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <Star className="w-5 h-5 text-yellow-500" />
                        Reviews
                    </CardTitle>
                    {averageRating > 0 && (
                        <div className="flex items-center gap-2">
                            <StarRating value={Math.round(averageRating)} />
                            <span className="font-bold">{averageRating.toFixed(1)}</span>
                            <span className="text-sm text-muted-foreground">
                                ({reviews.length} reviews)
                            </span>
                        </div>
                    )}
                </div>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* Write Review */}
                {user && !userReview && (
                    <div className="space-y-3">
                        {!showForm ? (
                            <Button
                                variant="outline"
                                onClick={() => setShowForm(true)}
                                className="w-full"
                            >
                                {t('write')}
                            </Button>
                        ) : (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="bg-muted/30 rounded-xl p-4 space-y-4"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-medium">{t('yourRating')}</span>
                                    <StarRating value={rating} interactive />
                                </div>
                                <Textarea
                                    placeholder={t('placeholder')}
                                    value={reviewText}
                                    onChange={(e) => setReviewText(e.target.value)}
                                    className="min-h-[100px]"
                                />
                                <div className="flex gap-2 justify-end">
                                    <Button
                                        variant="ghost"
                                        onClick={() => {
                                            setShowForm(false);
                                            setRating(0);
                                            setReviewText('');
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        onClick={submitReview}
                                        disabled={rating === 0 || submitting}
                                    >
                                        {submitting ? (
                                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                        ) : (
                                            <Send className="w-4 h-4 mr-2" />
                                        )}
                                        {t('submit')}
                                    </Button>
                                </div>
                            </motion.div>
                        )}
                    </div>
                )}

                {/* Reviews List */}
                {loading ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                ) : reviews.length > 0 ? (
                    <div className="space-y-4">
                        {reviews.map((review, index) => (
                            <motion.div
                                key={review.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`p-4 rounded-xl ${userReview?.id === review.id
                                        ? 'bg-primary/10 border border-primary/30'
                                        : 'bg-muted/30'
                                    }`}
                            >
                                <div className="flex items-start gap-3">
                                    <div className="relative w-10 h-10 rounded-full overflow-hidden bg-muted">
                                        {review.userAvatar ? (
                                            <Image
                                                src={review.userAvatar}
                                                alt={review.userName}
                                                fill
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <User className="w-5 h-5 text-muted-foreground" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between mb-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium">{review.userName}</span>
                                                {userReview?.id === review.id && (
                                                    <Badge variant="outline" className="text-xs">{t('yours')}</Badge>
                                                )}
                                            </div>
                                            <StarRating value={review.rating} />
                                        </div>
                                        {review.content && (
                                            <p className="text-sm text-muted-foreground mb-2">
                                                {review.content}
                                            </p>
                                        )}
                                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                            <span>
                                                {new Date(review.createdAt).toLocaleDateString(locale)}
                                            </span>
                                            {user && review.userId !== user.uid && (
                                                <button
                                                    onClick={() => markHelpful(review.id)}
                                                    className="flex items-center gap-1 hover:text-primary transition-colors"
                                                >
                                                    <ThumbsUp className="w-3 h-3" />
                                                    Helpful ({review.helpfulCount})
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-muted-foreground py-8">
                        {t('none')}
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
