'use client';

import { Course, Module, Lesson } from '@/types/academy';
import { useTranslations } from 'next-intl';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { CheckCircle, PlayCircle, Lock, FileText, FileAudio, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface AcademySidebarProps {
    course: Course;
    currentLessonId: string;
    completedLessonIds: string[];
    onSelectLesson: (lessonId: string) => void;
}

export function AcademySidebar({ course, currentLessonId, completedLessonIds, onSelectLesson }: AcademySidebarProps) {
    const t = useTranslations('academy');
    const getLessonIcon = (type: string) => {
        switch (type) {
            case 'video': return PlayCircle;
            case 'pdf': return FileText;
            case 'audio': return FileAudio;
            default: return PlayCircle;
        }
    }

    return (
        <div className="h-full flex flex-col bg-card border-r border-border/50">
            <div className="p-4 border-b border-border/50">
                <h3 className="font-semibold text-lg line-clamp-1">{course.title}</h3>
                <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                    {(() => {
                        const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
                        const progressPercent = totalLessons > 0 ? Math.round((completedLessonIds.length / totalLessons) * 100) : 0;
                        return (
                            <>
                                <div className="h-1.5 flex-1 bg-secondary rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-primary transition-all duration-500"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>
                                <span>{progressPercent}%</span>
                            </>
                        );
                    })()}
                </div>
            </div>


            <ScrollArea className="flex-1">
                <Accordion type="single" collapsible defaultValue={course.modules[0]?.id} className="w-full">
                    {course.modules.map((module, index) => (
                        <AccordionItem key={module.id} value={module.id} className="border-b-border/30">
                            <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/30 transition-colors">
                                <div className="flex flex-col items-start text-left">
                                    <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{t('module', { n: index + 1 })}</span>
                                    <span className="text-sm font-medium mt-0.5 line-clamp-1">{module.title}</span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-0 pb-0">
                                <div className="flex flex-col">
                                    {module.lessons.map((lesson) => {
                                        const isCompleted = completedLessonIds.includes(lesson.id);
                                        const isActive = currentLessonId === lesson.id;
                                        const Icon = getLessonIcon(lesson.type);

                                        return (
                                            <motion.button
                                                key={lesson.id}
                                                onClick={() => onSelectLesson(lesson.id)}
                                                className={cn(
                                                    "relative flex items-center gap-3 px-4 py-3 text-sm transition-all border-l-2 text-left",
                                                    isActive
                                                        ? "bg-primary/5 border-primary text-primary"
                                                        : "border-transparent hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                                                )}
                                                whileHover={{ x: 4 }}
                                            >
                                                <div className={cn(
                                                    "shrink-0",
                                                    isCompleted ? "text-green-500" : (isActive ? "text-primary" : "opacity-50")
                                                )}>
                                                    {isCompleted ? <CheckCircle className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <p className={cn("truncate font-medium", isActive && "font-semibold")}>
                                                        {lesson.title}
                                                    </p>
                                                    <span className="text-xs opacity-70 flex items-center gap-1">
                                                        {lesson.duration}
                                                    </span>
                                                </div>

                                                {isActive && (
                                                    <motion.div layoutId="activeLessonIndicator" className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                                                )}
                                            </motion.button>
                                        );
                                    })}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </ScrollArea>
        </div>
    );
}
