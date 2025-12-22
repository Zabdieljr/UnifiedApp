'use client';

import { useState, use, useEffect } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Course } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import { useFirebase } from '@/firebase/provider';
import { useToast } from '@/hooks/use-toast';
import {
    purchaseCourseAction,
    validatePromoCodeAction,
} from '@/app/actions/subscription-actions';
import {
    ArrowLeft,
    CreditCard,
    Lock,
    Shield,
    CheckCircle2,
    Loader2,
    Sparkles,
    Award,
    Clock,
    GraduationCap,
} from 'lucide-react';

export default function CourseCheckoutPage({ params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = use(params);
    const { user } = useFirebase();
    const { toast } = useToast();

    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [promoCode, setPromoCode] = useState('');
    const [discount, setDiscount] = useState(0);
    const [applyingPromo, setApplyingPromo] = useState(false);

    useEffect(() => {
        const loadCourse = async () => {
            const data = await academyService.getCourseById(courseId);
            if (data) {
                // If free course, redirect back to details
                if (data.price === 0) {
                    window.location.href = `/academy/${courseId}/details`;
                    return;
                }
                setCourse(data);
            }
            setLoading(false);
        };
        loadCourse();
    }, [courseId]);

    const handleApplyPromo = async () => {
        if (!promoCode.trim()) return;

        setApplyingPromo(true);
        try {
            const result = await validatePromoCodeAction(promoCode);
            if (result.valid && result.discount) {
                setDiscount(result.discount);
                toast({
                    title: 'Promo code applied!',
                    description: result.description || `${result.discount}% discount applied.`,
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Invalid promo code',
                    description: result.error || 'This code is not valid.',
                });
            }
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to validate promo code.',
            });
        } finally {
            setApplyingPromo(false);
        }
    };

    const handlePurchase = async () => {
        if (!user || !course) return;

        setProcessing(true);

        try {
            const result = await purchaseCourseAction({
                userId: user.uid,
                courseId: course.id,
                courseName: course.title,
                price: course.price,
                currency: 'USD',
                promoCode: promoCode || undefined,
            });

            if (result.success) {
                toast({
                    title: 'Purchase successful!',
                    description: 'You now have access to this course.',
                });
                // Redirect to course player
                window.location.href = `/academy/${courseId}`;
            } else if (result.requiresAction && result.clientSecret) {
                // Handle 3D Secure or additional authentication
                toast({
                    title: 'Additional verification required',
                    description: 'Please complete the payment verification.',
                });
                // TODO: Implement Stripe 3D Secure flow
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Purchase failed',
                    description: result.error || 'Please try again.',
                });
            }
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Payment Failed',
                description: error.message || 'Please try again.',
            });
        } finally {
            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    if (!course) {
        return <div className="flex h-screen items-center justify-center">Course not found</div>;
    }

    const finalPrice = course.price - (course.price * discount / 100);

    return (
        <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
            <div className="container mx-auto px-6 py-8 max-w-5xl">
                {/* Header */}
                <Link
                    href={`/academy/${courseId}/details`}
                    className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors mb-8"
                >
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Back to Course
                </Link>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column - Checkout Form */}
                    <div className="lg:col-span-2 space-y-6">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <CreditCard className="w-5 h-5" />
                                        Secure Checkout
                                    </CardTitle>
                                    <CardDescription>
                                        Complete your purchase to get instant access
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* User Info */}
                                    {user && (
                                        <div className="p-4 bg-muted/50 rounded-lg">
                                            <p className="text-sm text-muted-foreground">Purchasing as</p>
                                            <p className="font-medium">{user.email}</p>
                                        </div>
                                    )}

                                    {/* Promo Code */}
                                    <div className="space-y-2">
                                        <Label>Promo Code (Optional)</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                placeholder="Enter promo code"
                                                value={promoCode}
                                                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                                            />
                                            <Button variant="outline" onClick={handleApplyPromo}>
                                                Apply
                                            </Button>
                                        </div>
                                        {discount > 0 && (
                                            <p className="text-sm text-green-600 flex items-center gap-1">
                                                <CheckCircle2 className="w-4 h-4" />
                                                {discount}% discount applied!
                                            </p>
                                        )}
                                    </div>

                                    <Separator />

                                    {/* Purchase Button */}
                                    <div className="space-y-4">
                                        <Button
                                            className="w-full h-14 text-lg bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
                                            onClick={handlePurchase}
                                            disabled={processing || !user}
                                        >
                                            {processing ? (
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                            ) : (
                                                <>
                                                    <Lock className="w-5 h-5 mr-2" />
                                                    Complete Purchase - ${finalPrice.toFixed(2)}
                                                </>
                                            )}
                                        </Button>

                                        {!user && (
                                            <p className="text-center text-sm text-muted-foreground">
                                                Please <Link href="/login" className="text-primary hover:underline">sign in</Link> to purchase.
                                            </p>
                                        )}

                                        {/* Trust Badges */}
                                        <div className="flex items-center justify-center gap-6 pt-4">
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <Shield className="w-4 h-4 text-green-500" />
                                                Secure Payment
                                            </div>
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <Award className="w-4 h-4 text-yellow-500" />
                                                30-Day Guarantee
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    {/* Right Column - Order Summary */}
                    <div className="lg:col-span-1">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                        >
                            <Card className="sticky top-24">
                                <CardHeader>
                                    <CardTitle className="text-lg">Order Summary</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {/* Course Preview */}
                                    <div className="flex gap-4">
                                        <div className="relative w-20 h-20 rounded-lg overflow-hidden shrink-0">
                                            <Image
                                                src={course.thumbnailUrl}
                                                alt={course.title}
                                                fill
                                                className="object-cover"
                                            />
                                        </div>
                                        <div>
                                            <h3 className="font-medium line-clamp-2">{course.title}</h3>
                                            <p className="text-sm text-muted-foreground">
                                                by {course.instructor.name}
                                            </p>
                                        </div>
                                    </div>

                                    <Separator />

                                    {/* Course Details */}
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="flex items-center gap-1 text-muted-foreground">
                                                <Clock className="w-4 h-4" />
                                                Duration
                                            </span>
                                            <span>{course.duration}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="flex items-center gap-1 text-muted-foreground">
                                                <GraduationCap className="w-4 h-4" />
                                                Lessons
                                            </span>
                                            <span>{course.modules.reduce((acc, m) => acc + m.lessons.length, 0)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Level</span>
                                            <Badge variant="secondary">{course.level}</Badge>
                                        </div>
                                    </div>

                                    <Separator />

                                    {/* Pricing */}
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Subtotal</span>
                                            <span>${course.price.toFixed(2)}</span>
                                        </div>
                                        {discount > 0 && (
                                            <div className="flex justify-between text-sm text-green-600">
                                                <span>Discount ({discount}%)</span>
                                                <span>-${(course.price * discount / 100).toFixed(2)}</span>
                                            </div>
                                        )}
                                        <Separator />
                                        <div className="flex justify-between font-bold text-lg">
                                            <span>Total</span>
                                            <span>${finalPrice.toFixed(2)}</span>
                                        </div>
                                    </div>

                                    {/* What's Included */}
                                    <div className="pt-4 space-y-2">
                                        <p className="text-sm font-medium flex items-center gap-1">
                                            <Sparkles className="w-4 h-4 text-primary" />
                                            What's Included
                                        </p>
                                        {[
                                            'Lifetime access',
                                            'Certificate of completion',
                                            'All course materials',
                                            'Community access',
                                        ].map((item, i) => (
                                            <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                                {item}
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    );
}
