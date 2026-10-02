'use client';

import { Course } from '@/types/academy';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PlayCircle, Clock, BarChart, CheckCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface CourseCardProps {
    course: Course;
    progress?: number; // 0-100 if enrolled
    priority?: boolean;
}

export function CourseCard({ course, progress, priority = false }: CourseCardProps) {
    const t = useTranslations('academy');
    const tl = useTranslations('academy.levels');
    const isEnrolled = progress !== undefined;

    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 300 }}
        >
            <Link href={`/academy/${course.id}/details`}>
                <Card className="h-full overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-xl hover:border-primary/50 transition-all duration-300 group">
                    <div className="relative aspect-video overflow-hidden">
                        <Image
                            src={course.thumbnailUrl || '/placeholder-course.jpg'}
                            alt={course.title}
                            fill
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            priority={priority}
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                            <PlayCircle className="w-12 h-12 text-white drop-shadow-lg scale-90 group-hover:scale-100 transition-transform" />
                        </div>

                        <div className="absolute top-2 right-2 flex gap-2">
                            {course.price === 0 ? (
                                <Badge variant="secondary" className="bg-green-500/90 text-white hover:bg-green-500 backdrop-blur-md">
                                    {t('free')}
                                </Badge>
                            ) : (
                                <Badge variant="secondary" className="bg-black/50 text-white backdrop-blur-md">
                                    ${course.price}
                                </Badge>
                            )}
                        </div>
                    </div>

                    <CardHeader className="p-4 pb-2">
                        <div className="flex justify-between items-start mb-2">
                            <Badge variant="outline" className="text-xs font-normal border-primary/20 text-muted-foreground">
                                {course.level && tl.has(course.level) ? tl(course.level) : course.level}
                            </Badge>
                            {isEnrolled && (
                                <div className="flex items-center text-xs text-primary font-medium">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    {t('enrolled')}
                                </div>
                            )}
                        </div>
                        <h3 className="font-bold text-lg leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                            {course.title}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                            {course.description}
                        </p>
                    </CardHeader>

                    <CardContent className="p-4 pt-0">
                        {/* Progress bar if enrolled */}
                        {isEnrolled && (
                            <div className="mt-2 mb-3">
                                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                    <span>{t('progress')}</span>
                                    <span>{Math.round(progress)}%</span>
                                </div>
                                <Progress value={progress} className="h-1.5" />
                            </div>
                        )}

                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                            <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {course.duration}
                            </div>
                            <div className="flex items-center gap-1">
                                <BarChart className="w-3 h-3" />
                                {t('modules', { count: course.modules.length })}
                            </div>
                        </div>
                    </CardContent>

                    <CardFooter className="p-4 pt-0 flex items-center justify-between border-t border-border/50 mt-auto pt-3">
                        <div className="flex items-center gap-2">
                            <div className="relative w-6 h-6 rounded-full overflow-hidden border border-border">
                                <Image
                                    src={course.instructor.avatarUrl || '/placeholder-user.jpg'}
                                    alt={course.instructor.name}
                                    fill
                                    className="object-cover"
                                    sizes="24px"
                                />
                            </div>
                            <span className="text-xs font-medium text-muted-foreground">{course.instructor.name}</span>
                        </div>
                    </CardFooter>
                </Card>
            </Link>
        </motion.div>
    );
}
