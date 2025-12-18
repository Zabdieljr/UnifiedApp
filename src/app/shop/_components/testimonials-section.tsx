'use client';

import { Star, Quote } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

export type Testimonial = {
    id: string;
    name: string;
    title: string;
    quote: string;
    avatar: string;
};

export type TestimonialsConfig = {
    sectionTitle: string;
    enabled: boolean;
};

interface TestimonialsSectionProps {
    studioMode?: boolean;
    config?: TestimonialsConfig;
    testimonials?: Testimonial[];
    isLoading?: boolean;
}

const defaultConfig: TestimonialsConfig = {
    sectionTitle: 'What Our Customers Say',
    enabled: true,
};

const placeholderTestimonials: Testimonial[] = [
    { id: '1', name: 'Sarah J.', title: 'Wellness Enthusiast', quote: 'These products have transformed my daily routine!', avatar: 'SJ' },
    { id: '2', name: 'Mike T.', title: 'Fitness Coach', quote: 'The quality is unmatched. Highly recommend to all my clients.', avatar: 'MT' },
    { id: '3', name: 'Emma L.', title: 'Yoga Instructor', quote: 'Pure, natural ingredients that you can truly feel the difference.', avatar: 'EL' },
];

export function TestimonialsSection({
    studioMode = false,
    config,
    testimonials,
    isLoading = false,
}: TestimonialsSectionProps) {
    const data = config || defaultConfig;
    const items = testimonials || (studioMode ? placeholderTestimonials : []);

    if (!data.enabled && !studioMode) return null;

    return (
        <section id="testimonials" className="py-16 sm:py-24">
            <h2 className="text-3xl font-bold text-center mb-10 font-headline tracking-tight">
                {data.sectionTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {isLoading &&
                    Array.from({ length: 3 }).map((_, i) => (
                        <Card key={i} className="bg-card/50 border-border/50">
                            <CardHeader className="flex flex-col items-center text-center">
                                <Skeleton className="h-16 w-16 rounded-full mb-4" />
                                <Skeleton className="h-4 w-20 mb-2" />
                                <Skeleton className="h-4 w-24" />
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-full mt-2" />
                                <Skeleton className="h-4 w-3/4 mt-2" />
                            </CardContent>
                        </Card>
                    ))}
                {!isLoading &&
                    items.map((testimonial) => (
                        <Card key={testimonial.id} className="bg-card/50 border-border/50">
                            <CardHeader className="flex flex-col items-center text-center">
                                <Avatar className="mb-4 h-16 w-16">
                                    <AvatarFallback className="bg-primary/20 text-primary font-headline text-xl">
                                        {testimonial.avatar}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex items-center gap-1 mb-2">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                                    ))}
                                </div>
                                <p className="font-semibold font-headline">{testimonial.name}</p>
                                <p className="text-sm text-muted-foreground">{testimonial.title}</p>
                            </CardHeader>
                            <CardContent className="text-center text-muted-foreground italic">
                                <Quote className="inline-block h-5 w-5 -mt-2 mr-1 text-primary/50 transform -scale-x-100" />
                                {testimonial.quote}
                                <Quote className="inline-block h-5 w-5 -mt-2 ml-1 text-primary/50" />
                            </CardContent>
                        </Card>
                    ))}
                {!isLoading && items.length === 0 && (
                    <div className="text-center col-span-full py-12">
                        <p className="text-muted-foreground">No testimonials found.</p>
                        <p className="text-sm text-muted-foreground mt-2">
                            Try adding testimonials from the admin panel.
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}

