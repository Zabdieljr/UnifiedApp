'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { AcademyVideoPlayer } from './academy-video-player';
import { Course, Module, Lesson } from '@/types/academy';
import {
    Monitor,
    Tablet,
    Smartphone,
    Play,
    CheckCircle2,
    Circle,
    Lock,
    Eye,
    EyeOff,
    Pencil,
    ChevronRight,
    ChevronDown,
    Clock,
    Users,
    Star,
    Award,
    Zap,
    Trophy,
    GraduationCap,
    Download,
    Share2,
    RefreshCw,
    Check,
    X,
    Sparkles,
    Target,
    BookOpen,
    Video,
    FileText,
    Headphones,
    AlertCircle,
    LayoutGrid,
    List,
    PartyPopper,
    Flame
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface CoursePreviewStudioProps {
    course: Course;
    onEdit?: (section: string) => void;
}

type DeviceType = 'desktop' | 'tablet' | 'mobile';
type ViewMode = 'preview' | 'test' | 'certificate';

const LESSON_TYPE_ICONS: Record<string, React.ElementType> = {
    video: Video,
    pdf: FileText,
    audio: Headphones,
};

// Parse duration string (e.g., "10:30" or "1:05:30") to seconds
function parseDuration(duration: string): number {
    if (!duration) return 600; // default 10 minutes
    const parts = duration.split(':').map(Number);
    if (parts.length === 2) {
        // mm:ss
        return (parts[0] * 60) + parts[1];
    } else if (parts.length === 3) {
        // hh:mm:ss
        return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
    }
    // Try parsing as just minutes
    const mins = parseInt(duration);
    return isNaN(mins) ? 600 : mins * 60;
}

export function CoursePreviewStudio({ course, onEdit }: CoursePreviewStudioProps) {
    const [device, setDevice] = useState<DeviceType>('desktop');
    const [viewMode, setViewMode] = useState<ViewMode>('preview');
    const [expandedModules, setExpandedModules] = useState<string[]>(course.modules.map(m => m.id));
    const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);
    const [completedLessons, setCompletedLessons] = useState<string[]>([]);
    const [xp, setXp] = useState(0);
    const [showXpPopup, setShowXpPopup] = useState(false);
    const [lastXpGain, setLastXpGain] = useState(0);
    const [streak, setStreak] = useState(0);
    const [showCertificate, setShowCertificate] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [studentView, setStudentView] = useState(false);

    const allLessons = course.modules.flatMap(m => m.lessons);
    const totalLessons = allLessons.length;
    const progress = totalLessons > 0 ? (completedLessons.length / totalLessons) * 100 : 0;
    const isComplete = completedLessons.length === totalLessons && totalLessons > 0;
    const currentLessonIndex = allLessons.findIndex(l => l.id === currentLessonId);
    const hasNextLesson = currentLessonIndex < totalLessons - 1 && currentLessonIndex >= 0;
    const hasPreviousLesson = currentLessonIndex > 0;

    const toggleModule = (moduleId: string) => {
        setExpandedModules(prev =>
            prev.includes(moduleId)
                ? prev.filter(id => id !== moduleId)
                : [...prev, moduleId]
        );
    };

    const selectLesson = (lesson: Lesson) => {
        setCurrentLessonId(lesson.id);
        setIsPlaying(true);
        setViewMode('test');
    };

    const handleNextLesson = () => {
        if (hasNextLesson) {
            const nextLesson = allLessons[currentLessonIndex + 1];
            setCurrentLessonId(nextLesson.id);
        }
    };

    const handlePreviousLesson = () => {
        if (hasPreviousLesson) {
            const prevLesson = allLessons[currentLessonIndex - 1];
            setCurrentLessonId(prevLesson.id);
        }
    };

    const completeLesson = (lessonId: string) => {
        if (!completedLessons.includes(lessonId)) {
            setCompletedLessons(prev => [...prev, lessonId]);

            // Award XP
            const xpGain = 25 + Math.floor(Math.random() * 10);
            setLastXpGain(xpGain);
            setXp(prev => prev + xpGain);
            setShowXpPopup(true);
            setTimeout(() => setShowXpPopup(false), 2000);

            // Increment streak
            setStreak(prev => prev + 1);

            // Check for completion
            const newCompleted = [...completedLessons, lessonId];
            if (newCompleted.length === totalLessons) {
                // Course complete!
                setTimeout(() => {
                    confetti({
                        particleCount: 100,
                        spread: 70,
                        origin: { y: 0.6 }
                    });
                    setShowCertificate(true);
                }, 500);
            }
        }
    };

    const resetProgress = () => {
        setCompletedLessons([]);
        setXp(0);
        setStreak(0);
        setCurrentLessonId(null);
        setShowCertificate(false);
    };

    const currentLesson = allLessons.find(l => l.id === currentLessonId);

    const deviceWidths: Record<DeviceType, string> = {
        desktop: 'w-full',
        tablet: 'max-w-2xl',
        mobile: 'max-w-sm'
    };

    const validationChecks = [
        { label: 'Course title', valid: course.title.length >= 3 },
        { label: 'Description', valid: course.description.length >= 10 },
        { label: 'Thumbnail', valid: !!course.thumbnailUrl },
        { label: 'At least 1 module', valid: course.modules.length > 0 },
        { label: 'Modules have lessons', valid: course.modules.every(m => m.lessons.length > 0) },
        { label: 'Lessons have content', valid: allLessons.every(l => l.url) },
        { label: 'Price set', valid: course.price >= 0 },
    ];

    const validCount = validationChecks.filter(c => c.valid).length;
    const readinessScore = Math.round((validCount / validationChecks.length) * 100);

    return (
        <TooltipProvider>
            <div className="space-y-6">
                {/* Studio Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-r from-primary/10 via-purple-500/10 to-primary/10 border border-primary/20">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-lg shadow-primary/30">
                            <Eye className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">Course Preview Studio</h2>
                            <p className="text-sm text-muted-foreground">Test every aspect of your course</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Device Selector */}
                        <div className="flex gap-1 p-1 bg-muted/50 rounded-lg">
                            {(['desktop', 'tablet', 'mobile'] as DeviceType[]).map((d) => {
                                const Icon = d === 'desktop' ? Monitor : d === 'tablet' ? Tablet : Smartphone;
                                return (
                                    <Button
                                        key={d}
                                        variant={device === d ? 'default' : 'ghost'}
                                        size="sm"
                                        onClick={() => setDevice(d)}
                                        className="gap-1"
                                    >
                                        <Icon className="w-4 h-4" />
                                        <span className="hidden sm:inline capitalize">{d}</span>
                                    </Button>
                                );
                            })}
                        </div>

                        {/* Student View Toggle */}
                        <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg">
                            <span className="text-sm">Student View</span>
                            <Switch checked={studentView} onCheckedChange={setStudentView} />
                        </div>

                        {/* Reset Button */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" size="sm" onClick={resetProgress} className="gap-1">
                                    <RefreshCw className="w-4 h-4" />
                                    Reset
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Reset test progress</TooltipContent>
                        </Tooltip>
                    </div>
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Left Panel - Navigation & Controls */}
                    <div className="lg:col-span-1 space-y-4">
                        {/* View Mode Tabs */}
                        <Card className="border-border/50">
                            <CardContent className="p-3">
                                <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
                                    <TabsList className="grid grid-cols-3 w-full">
                                        <TabsTrigger value="preview" className="text-xs gap-1">
                                            <Eye className="w-3 h-3" />
                                            Preview
                                        </TabsTrigger>
                                        <TabsTrigger value="test" className="text-xs gap-1">
                                            <Play className="w-3 h-3" />
                                            Test
                                        </TabsTrigger>
                                        <TabsTrigger value="certificate" className="text-xs gap-1">
                                            <Award className="w-3 h-3" />
                                            Cert
                                        </TabsTrigger>
                                    </TabsList>
                                </Tabs>
                            </CardContent>
                        </Card>

                        {/* Test Mode Stats */}
                        {viewMode === 'test' && (
                            <Card className="border-border/50 overflow-hidden">
                                <div className="bg-gradient-to-r from-primary/10 to-purple-500/10 p-4">
                                    <h3 className="font-semibold flex items-center gap-2 mb-3">
                                        <Sparkles className="w-4 h-4 text-primary" />
                                        Test Mode Stats
                                    </h3>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-background/50 rounded-lg p-3 text-center">
                                            <Zap className="w-5 h-5 mx-auto text-yellow-500 mb-1" />
                                            <p className="text-lg font-bold">{xp}</p>
                                            <p className="text-xs text-muted-foreground">XP</p>
                                        </div>
                                        <div className="bg-background/50 rounded-lg p-3 text-center">
                                            <Flame className="w-5 h-5 mx-auto text-orange-500 mb-1" />
                                            <p className="text-lg font-bold">{streak}</p>
                                            <p className="text-xs text-muted-foreground">Streak</p>
                                        </div>
                                    </div>

                                    <div className="mt-4">
                                        <div className="flex justify-between text-sm mb-1">
                                            <span>Progress</span>
                                            <span>{Math.round(progress)}%</span>
                                        </div>
                                        <Progress value={progress} className="h-2" />
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {completedLessons.length} / {totalLessons} lessons
                                        </p>
                                    </div>
                                </div>
                            </Card>
                        )}

                        {/* Curriculum Navigation */}
                        <Card className="border-border/50">
                            <CardHeader className="py-3 px-4">
                                <CardTitle className="text-sm flex items-center gap-2">
                                    <BookOpen className="w-4 h-4" />
                                    Curriculum
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-2">
                                <ScrollArea className="h-[300px]">
                                    <div className="space-y-1">
                                        {course.modules.map((module, moduleIndex) => (
                                            <div key={module.id}>
                                                <button
                                                    onClick={() => toggleModule(module.id)}
                                                    className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors text-left"
                                                >
                                                    {expandedModules.includes(module.id) ? (
                                                        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                                                    ) : (
                                                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                                    )}
                                                    <span className="text-xs text-muted-foreground">{String(moduleIndex + 1).padStart(2, '0')}</span>
                                                    <span className="text-sm font-medium truncate flex-1">{module.title}</span>
                                                    <Badge variant="outline" className="text-xs shrink-0">
                                                        {module.lessons.filter(l => completedLessons.includes(l.id)).length}/{module.lessons.length}
                                                    </Badge>
                                                </button>

                                                <AnimatePresence>
                                                    {expandedModules.includes(module.id) && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            className="overflow-hidden"
                                                        >
                                                            <div className="ml-6 space-y-1 py-1">
                                                                {module.lessons.map((lesson) => {
                                                                    const isCompleted = completedLessons.includes(lesson.id);
                                                                    const isCurrent = currentLessonId === lesson.id;
                                                                    const LessonIcon = LESSON_TYPE_ICONS[lesson.type] || Video;

                                                                    return (
                                                                        <button
                                                                            key={lesson.id}
                                                                            onClick={() => selectLesson(lesson)}
                                                                            className={`w-full flex items-center gap-2 p-2 rounded-lg transition-colors text-left text-sm ${isCurrent
                                                                                ? 'bg-primary/10 text-primary'
                                                                                : 'hover:bg-muted/50'
                                                                                }`}
                                                                        >
                                                                            {isCompleted ? (
                                                                                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                                                                            ) : (
                                                                                <LessonIcon className="w-4 h-4 text-muted-foreground shrink-0" />
                                                                            )}
                                                                            <span className="truncate flex-1">{lesson.title}</span>
                                                                            <span className="text-xs text-muted-foreground">{lesson.duration}</span>
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </CardContent>
                        </Card>

                        {/* Validation Checklist */}
                        {!studentView && (
                            <Card className="border-border/50">
                                <CardHeader className="py-3 px-4">
                                    <CardTitle className="text-sm flex items-center justify-between">
                                        <span className="flex items-center gap-2">
                                            <Target className="w-4 h-4" />
                                            Readiness
                                        </span>
                                        <Badge variant={readinessScore === 100 ? 'default' : 'secondary'}>
                                            {readinessScore}%
                                        </Badge>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-3 pt-0">
                                    <div className="space-y-2">
                                        {validationChecks.map((check, i) => (
                                            <div key={i} className="flex items-center gap-2 text-sm">
                                                {check.valid ? (
                                                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                                                ) : (
                                                    <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                                                )}
                                                <span className={check.valid ? 'text-muted-foreground' : ''}>{check.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Right Panel - Preview Area */}
                    <div className="lg:col-span-3">
                        <motion.div
                            className={`mx-auto transition-all duration-300 ${deviceWidths[device]}`}
                            layout
                        >
                            <Card className="border-2 border-border shadow-2xl overflow-hidden">
                                {/* Browser Chrome */}
                                <div className="bg-muted/50 border-b border-border px-4 py-2 flex items-center gap-2">
                                    <div className="flex gap-1.5">
                                        <div className="w-3 h-3 rounded-full bg-red-500" />
                                        <div className="w-3 h-3 rounded-full bg-yellow-500" />
                                        <div className="w-3 h-3 rounded-full bg-green-500" />
                                    </div>
                                    <div className="flex-1 mx-4">
                                        <div className="bg-background rounded-md px-3 py-1 text-xs text-center text-muted-foreground">
                                            academy.mykywa.com/course/{course.id || 'preview'}
                                        </div>
                                    </div>
                                </div>

                                {/* Preview Content */}
                                <CardContent className="p-0 max-h-[700px] overflow-y-auto">
                                    {/* XP Popup */}
                                    <AnimatePresence>
                                        {showXpPopup && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -20, scale: 0.8 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: -20, scale: 0.8 }}
                                                className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2"
                                            >
                                                <Zap className="w-5 h-5" />
                                                <span className="font-bold">+{lastXpGain} XP!</span>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Certificate Preview */}
                                    {viewMode === 'certificate' || showCertificate ? (
                                        <div className="p-8">
                                            <motion.div
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                className="relative bg-gradient-to-br from-amber-50 via-white to-amber-50 dark:from-amber-950/20 dark:via-background dark:to-amber-950/20 rounded-2xl border-4 border-amber-500/50 p-8 shadow-xl"
                                            >
                                                {/* Certificate Border Pattern */}
                                                <div className="absolute inset-2 border-2 border-amber-500/30 rounded-xl" />

                                                <div className="relative text-center space-y-6">
                                                    {/* Header */}
                                                    <div className="flex justify-center">
                                                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg">
                                                            <Award className="w-10 h-10 text-white" />
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <p className="text-sm text-muted-foreground uppercase tracking-widest mb-2">Certificate of Completion</p>
                                                        <h2 className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-amber-800 bg-clip-text text-transparent">
                                                            {course.title}
                                                        </h2>
                                                    </div>

                                                    <Separator className="my-6" />

                                                    <div>
                                                        <p className="text-sm text-muted-foreground mb-1">This is to certify that</p>
                                                        <p className="text-2xl font-bold">Test Student</p>
                                                        <p className="text-sm text-muted-foreground mt-1">
                                                            has successfully completed all {totalLessons} lessons
                                                        </p>
                                                    </div>

                                                    <div className="flex justify-center gap-8 py-4">
                                                        <div className="text-center">
                                                            <Trophy className="w-8 h-8 mx-auto text-amber-500 mb-1" />
                                                            <p className="text-sm font-medium">{xp} XP Earned</p>
                                                        </div>
                                                        <div className="text-center">
                                                            <Clock className="w-8 h-8 mx-auto text-amber-500 mb-1" />
                                                            <p className="text-sm font-medium">{course.duration}</p>
                                                        </div>
                                                        <div className="text-center">
                                                            <GraduationCap className="w-8 h-8 mx-auto text-amber-500 mb-1" />
                                                            <p className="text-sm font-medium">{course.level}</p>
                                                        </div>
                                                    </div>

                                                    <div className="flex justify-center gap-6 pt-4">
                                                        <div className="text-center">
                                                            <div className="w-32 border-b-2 border-muted-foreground/30 mb-1" />
                                                            <p className="text-xs text-muted-foreground">Date</p>
                                                            <p className="text-sm">{new Date().toLocaleDateString()}</p>
                                                        </div>
                                                        <div className="text-center">
                                                            <div className="w-32 border-b-2 border-muted-foreground/30 mb-1" />
                                                            <p className="text-xs text-muted-foreground">Instructor</p>
                                                            <p className="text-sm">{course.instructor?.name || 'Instructor'}</p>
                                                        </div>
                                                    </div>

                                                    {/* Actions */}
                                                    <div className="flex justify-center gap-3 pt-6">
                                                        <Button variant="outline" className="gap-2">
                                                            <Download className="w-4 h-4" />
                                                            Download PDF
                                                        </Button>
                                                        <Button className="gap-2 bg-gradient-to-r from-amber-500 to-amber-600">
                                                            <Share2 className="w-4 h-4" />
                                                            Share
                                                        </Button>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        </div>
                                    ) : currentLesson && viewMode === 'test' ? (
                                        /* Lesson Player - Real Video Player! */
                                        <div className="space-y-4 p-4">
                                            {/* Lesson Header */}
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <Badge variant="outline" className="mb-2">
                                                        Lesson {currentLessonIndex + 1} of {totalLessons}
                                                    </Badge>
                                                    <h3 className="text-lg font-bold">{currentLesson.title}</h3>
                                                    <p className="text-sm text-muted-foreground">{currentLesson.duration}</p>
                                                </div>
                                                {completedLessons.includes(currentLesson.id) ? (
                                                    <Badge className="bg-green-500 gap-1">
                                                        <Check className="w-3 h-3" />
                                                        Completed
                                                    </Badge>
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => completeLesson(currentLesson.id)}
                                                        className="gap-1"
                                                    >
                                                        <CheckCircle2 className="w-4 h-4" />
                                                        Mark Complete
                                                    </Button>
                                                )}
                                            </div>

                                            {/* Video Player */}
                                            {currentLesson.type === 'video' && currentLesson.url ? (
                                                <AcademyVideoPlayer
                                                    url={currentLesson.url}
                                                    title={currentLesson.title}
                                                    onComplete={() => completeLesson(currentLesson.id)}
                                                    onNextLesson={hasNextLesson ? handleNextLesson : undefined}
                                                    onPreviousLesson={hasPreviousLesson ? handlePreviousLesson : undefined}
                                                    hasNextLesson={hasNextLesson}
                                                    hasPreviousLesson={hasPreviousLesson}
                                                    lessonNumber={currentLessonIndex + 1}
                                                    totalLessons={totalLessons}
                                                    estimatedDuration={parseDuration(currentLesson.duration ?? '')}
                                                />
                                            ) : currentLesson.type === 'audio' ? (
                                                <div className="aspect-video bg-gradient-to-br from-primary/20 to-purple-500/20 rounded-xl flex flex-col items-center justify-center">
                                                    <Headphones className="w-16 h-16 text-primary mb-4" />
                                                    <audio controls className="w-full max-w-md" src={currentLesson.url}>
                                                        Your browser does not support audio.
                                                    </audio>
                                                </div>
                                            ) : (
                                                <div className="aspect-video bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-xl flex flex-col items-center justify-center">
                                                    <FileText className="w-16 h-16 text-blue-500 mb-4" />
                                                    <p className="text-muted-foreground mb-4">Reading Material</p>
                                                    <Button variant="outline" className="gap-2">
                                                        <Download className="w-4 h-4" />
                                                        View Document
                                                    </Button>
                                                </div>
                                            )}

                                            {/* Navigation */}
                                            <div className="flex items-center justify-between pt-2">
                                                <Button
                                                    variant="outline"
                                                    onClick={handlePreviousLesson}
                                                    disabled={!hasPreviousLesson}
                                                    className="gap-1"
                                                >
                                                    <ChevronRight className="w-4 h-4 rotate-180" />
                                                    Previous
                                                </Button>
                                                <Button
                                                    onClick={handleNextLesson}
                                                    disabled={!hasNextLesson}
                                                    className="gap-1"
                                                >
                                                    Next Lesson
                                                    <ChevronRight className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        /* Course Landing Preview */
                                        <div>
                                            {/* Hero */}
                                            <div className="relative h-56 bg-gradient-to-br from-primary/20 to-purple-500/20">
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
                                                    <h1 className="text-2xl font-bold line-clamp-2">{course.title || 'Untitled Course'}</h1>
                                                </div>
                                            </div>

                                            <div className="p-6 space-y-6">
                                                {/* Stats */}
                                                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                                    <div className="flex items-center gap-1">
                                                        <Clock className="w-4 h-4" />
                                                        {course.duration || 'TBD'}
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <BookOpen className="w-4 h-4" />
                                                        {totalLessons} lessons
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                                        4.9 (128 reviews)
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Users className="w-4 h-4" />
                                                        1,247 students
                                                    </div>
                                                </div>

                                                {/* Description */}
                                                <p className="text-muted-foreground whitespace-pre-line">
                                                    {course.description || 'No description provided.'}
                                                </p>

                                                {/* Instructor */}
                                                <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-xl">
                                                    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                                                        {course.instructor?.avatarUrl ? (
                                                            <img
                                                                src={course.instructor.avatarUrl}
                                                                alt={course.instructor.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <span className="text-xl font-bold">{(course.instructor?.name || 'I')[0]}</span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium">{course.instructor?.name || 'Instructor'}</p>
                                                        <p className="text-sm text-muted-foreground">Course Instructor</p>
                                                    </div>
                                                </div>

                                                {/* CTA */}
                                                <div className="p-4 bg-muted/30 rounded-xl text-center">
                                                    <p className="text-3xl font-bold mb-3">
                                                        {course.price === 0 ? (
                                                            <span className="text-green-500">Free</span>
                                                        ) : (
                                                            <span>${course.price}</span>
                                                        )}
                                                    </p>
                                                    <Button size="lg" className="w-full max-w-sm">
                                                        {course.price === 0 ? 'Enroll for Free' : 'Get Full Access'}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                </div>
            </div>
        </TooltipProvider>
    );
}
