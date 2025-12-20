'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Course } from '@/types/academy';
import {
    Monitor,
    Smartphone,
    Clock,
    GraduationCap,
    Star,
    CheckCircle2,
    Play,
    Lock,
    User
} from 'lucide-react';

interface CoursePreviewProps {
    course: Course;
}

export function CoursePreview({ course }: CoursePreviewProps) {
    const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

    const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

    return (
        <div className="space-y-4">
            {/* Device Toggle */}
            <div className="flex items-center justify-between">
                <h3 className="font-medium">Course Preview</h3>
                <div className="flex gap-1 p-1 bg-muted rounded-lg">
                    <Button
                        variant={device === 'desktop' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setDevice('desktop')}
                        className="gap-2"
                    >
                        <Monitor className="w-4 h-4" />
                        Desktop
                    </Button>
                    <Button
                        variant={device === 'mobile' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setDevice('mobile')}
                        className="gap-2"
                    >
                        <Smartphone className="w-4 h-4" />
                        Mobile
                    </Button>
                </div>
            </div>

            {/* Preview Container */}
            <motion.div
                className={`mx-auto transition-all duration-300 ${device === 'mobile' ? 'max-w-sm' : 'w-full'
                    }`}
                layout
            >
                <Card className="overflow-hidden border-2 border-border shadow-xl">
                    {/* Browser Chrome */}
                    <div className="bg-muted/50 border-b border-border px-4 py-2 flex items-center gap-2">
                        <div className="flex gap-1.5">
                            <div className="w-3 h-3 rounded-full bg-red-500" />
                            <div className="w-3 h-3 rounded-full bg-yellow-500" />
                            <div className="w-3 h-3 rounded-full bg-green-500" />
                        </div>
                        <div className="flex-1 text-center text-xs text-muted-foreground">
                            academy/course/{course.id || 'preview'}
                        </div>
                    </div>

                    {/* Course Page Preview */}
                    <CardContent className="p-0 max-h-[600px] overflow-y-auto">
                        {/* Hero */}
                        <div className="relative h-48 bg-gradient-to-br from-primary/20 to-purple-500/20">
                            {course.thumbnailUrl && (
                                <img
                                    src={course.thumbnailUrl}
                                    alt={course.title}
                                    className="absolute inset-0 w-full h-full object-cover"
                                />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />

                            <div className="absolute bottom-4 left-4 right-4">
                                <div className="flex gap-2 mb-2">
                                    <Badge variant="secondary" className="bg-primary/20 text-primary">
                                        {course.level}
                                    </Badge>
                                    {course.price === 0 && (
                                        <Badge className="bg-green-500/20 text-green-500">Free</Badge>
                                    )}
                                </div>
                                <h1 className="text-xl font-bold line-clamp-2">{course.title || 'Untitled Course'}</h1>
                            </div>
                        </div>

                        <div className="p-4 space-y-4">
                            {/* Stats */}
                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {course.duration || 'TBD'}
                                </div>
                                <div className="flex items-center gap-1">
                                    <GraduationCap className="w-4 h-4" />
                                    {totalLessons} lessons
                                </div>
                                <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 text-yellow-500" />
                                    4.9
                                </div>
                            </div>

                            {/* Description */}
                            <p className="text-sm text-muted-foreground line-clamp-3">
                                {course.description || 'No description provided.'}
                            </p>

                            {/* Instructor */}
                            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                                    {course.instructor?.avatarUrl ? (
                                        <img
                                            src={course.instructor.avatarUrl}
                                            alt={course.instructor.name}
                                            className="w-full h-full rounded-full object-cover"
                                        />
                                    ) : (
                                        <User className="w-5 h-5 text-muted-foreground" />
                                    )}
                                </div>
                                <div>
                                    <p className="text-sm font-medium">{course.instructor?.name || 'Instructor'}</p>
                                    <p className="text-xs text-muted-foreground">Instructor</p>
                                </div>
                            </div>

                            {/* What You'll Learn */}
                            <div className="space-y-2">
                                <h3 className="font-medium text-sm">What You'll Learn</h3>
                                <div className="grid grid-cols-1 gap-2">
                                    {['Master core concepts', 'Build real projects', 'Get certified'].map((item, i) => (
                                        <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                                            {item}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Curriculum Preview */}
                            <div className="space-y-2">
                                <h3 className="font-medium text-sm">Curriculum</h3>
                                <Accordion type="single" collapsible className="space-y-1">
                                    {course.modules.slice(0, 3).map((module, index) => (
                                        <AccordionItem
                                            key={module.id}
                                            value={module.id}
                                            className="bg-muted/30 rounded-lg overflow-hidden border-0"
                                        >
                                            <AccordionTrigger className="px-3 py-2 hover:no-underline text-sm">
                                                <div className="flex items-center gap-2 text-left">
                                                    <span className="text-xs text-muted-foreground">
                                                        {String(index + 1).padStart(2, '0')}
                                                    </span>
                                                    <span>{module.title}</span>
                                                    <Badge variant="outline" className="text-xs ml-auto mr-2">
                                                        {module.lessons.length}
                                                    </Badge>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="px-3 pb-2">
                                                <div className="space-y-1">
                                                    {module.lessons.slice(0, 3).map((lesson) => (
                                                        <div
                                                            key={lesson.id}
                                                            className="flex items-center gap-2 p-2 text-xs rounded bg-background/50"
                                                        >
                                                            {lesson.isFree ? (
                                                                <Play className="w-3 h-3 text-primary" />
                                                            ) : (
                                                                <Lock className="w-3 h-3 text-muted-foreground" />
                                                            )}
                                                            <span className="flex-1">{lesson.title}</span>
                                                            <span className="text-muted-foreground">{lesson.duration}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                                {course.modules.length > 3 && (
                                    <p className="text-xs text-center text-muted-foreground py-2">
                                        +{course.modules.length - 3} more modules
                                    </p>
                                )}
                            </div>

                            {/* CTA */}
                            <div className="p-3 bg-muted/30 rounded-lg text-center">
                                <p className="text-2xl font-bold mb-2">
                                    {course.price === 0 ? (
                                        <span className="text-green-500">Free</span>
                                    ) : (
                                        <span>${course.price}</span>
                                    )}
                                </p>
                                <Button className="w-full">
                                    {course.price === 0 ? 'Enroll for Free' : 'Get Access'}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
