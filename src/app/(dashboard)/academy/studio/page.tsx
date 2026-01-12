'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Course } from '@/types/academy';
import { academyService } from '@/services/academy-service';
import {
    Plus,
    Search,
    MoreVertical,
    Pencil,
    Trash2,
    Eye,
    EyeOff,
    GraduationCap,
    Users,
    BookOpen,
    TrendingUp,
    Loader2,
    Sparkles
} from 'lucide-react';

export default function CourseStudioPage() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [totalStudents, setTotalStudents] = useState(0);

    useEffect(() => {
        loadCourses();
        loadStats();
    }, []);

    const loadCourses = async () => {
        setLoading(true);
        const data = await academyService.getAllCourses();
        setCourses(data);
        setLoading(false);
    };

    const loadStats = async () => {
        const stats = await academyService.getGlobalStats();
        setTotalStudents(stats.totalStudents);
    };

    const handleDelete = async (courseId: string) => {
        setDeletingId(courseId);
        await academyService.deleteCourse(courseId);
        setCourses(courses.filter(c => c.id !== courseId));
        setDeletingId(null);
    };

    const handleTogglePublish = async (course: Course) => {
        if (course.isPublished) {
            await academyService.unpublishCourse(course.id);
        } else {
            await academyService.publishCourse(course.id);
        }
        loadCourses();
    };

    const filteredCourses = courses.filter(c =>
        c.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const stats = {
        totalCourses: courses.length,
        published: courses.filter(c => c.isPublished).length,
        totalLessons: courses.reduce((acc, c) => acc + c.modules.reduce((a, m) => a + m.lessons.length, 0), 0),
        totalStudents
    };

    return (
        <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
            <div className="space-y-6">
                {/* Header */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-purple-600 to-indigo-700 p-6 md:p-8">
                    <div className="absolute inset-0 overflow-hidden">
                        <div className="absolute -top-1/2 -right-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
                        <div className="absolute -bottom-1/2 -left-1/4 w-80 h-80 bg-purple-400/20 rounded-full blur-3xl" />
                    </div>

                    <div className="relative z-10">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                            <div>
                                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center gap-3">
                                    <Sparkles className="h-8 w-8" />
                                    Course Studio
                                </h1>
                                <p className="text-white/80">
                                    Create and manage your courses
                                </p>
                            </div>

                            <Link href="/academy/studio/create">
                                <Button size="lg" className="bg-white text-purple-700 hover:bg-white/90 shadow-lg">
                                    <Plus className="mr-2 h-5 w-5" />
                                    Create Course
                                </Button>
                            </Link>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                                <BookOpen className="h-5 w-5 text-white/80 mb-2" />
                                <p className="text-2xl font-bold text-white">{stats.totalCourses}</p>
                                <p className="text-xs text-white/70">Total Courses</p>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                                <Eye className="h-5 w-5 text-white/80 mb-2" />
                                <p className="text-2xl font-bold text-white">{stats.published}</p>
                                <p className="text-xs text-white/70">Published</p>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                                <GraduationCap className="h-5 w-5 text-white/80 mb-2" />
                                <p className="text-2xl font-bold text-white">{stats.totalLessons}</p>
                                <p className="text-xs text-white/70">Total Lessons</p>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                                <Users className="h-5 w-5 text-white/80 mb-2" />
                                <p className="text-2xl font-bold text-white">{stats.totalStudents}</p>
                                <p className="text-xs text-white/70">Students</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Search */}
                <div className="flex gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            placeholder="Search courses..."
                            className="pl-10"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                {/* Courses Grid */}
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                    </div>
                ) : filteredCourses.length === 0 ? (
                    <Card className="border-dashed border-2">
                        <CardContent className="flex flex-col items-center justify-center py-12">
                            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                                <BookOpen className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <h3 className="font-medium mb-2">No courses yet</h3>
                            <p className="text-sm text-muted-foreground mb-4">Create your first course to get started</p>
                            <Link href="/academy/studio/create">
                                <Button>
                                    <Plus className="w-4 h-4 mr-2" />
                                    Create Course
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredCourses.map((course, index) => (
                            <motion.div
                                key={course.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                            >
                                <Card className="overflow-hidden border-border/50 hover:border-primary/50 transition-all duration-300 group">
                                    {/* Thumbnail */}
                                    <div className="relative aspect-video">
                                        <img
                                            src={course.thumbnailUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800'}
                                            alt={course.title}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                                        {/* Status Badge */}
                                        <div className="absolute top-3 left-3">
                                            {course.isPublished ? (
                                                <Badge className="bg-green-500 text-white">Published</Badge>
                                            ) : (
                                                <Badge variant="secondary">Draft</Badge>
                                            )}
                                        </div>

                                        {/* Actions */}
                                        <div className="absolute top-3 right-3">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="secondary" size="icon" className="h-8 w-8">
                                                        <MoreVertical className="w-4 h-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/academy/studio/edit/${course.id}`}>
                                                            <Pencil className="w-4 h-4 mr-2" />
                                                            Edit
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/academy/studio/preview/${course.id}`}>
                                                            <Eye className="w-4 h-4 mr-2" />
                                                            Preview Studio
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleTogglePublish(course)}>
                                                        {course.isPublished ? (
                                                            <>
                                                                <EyeOff className="w-4 h-4 mr-2" />
                                                                Unpublish
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Eye className="w-4 h-4 mr-2" />
                                                                Publish
                                                            </>
                                                        )}
                                                    </DropdownMenuItem>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                                                                <Trash2 className="w-4 h-4 mr-2" />
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Delete Course?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This action cannot be undone. This will permanently delete the course and all its content.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction
                                                                    onClick={() => handleDelete(course.id)}
                                                                    className="bg-destructive text-destructive-foreground"
                                                                >
                                                                    {deletingId === course.id ? (
                                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                                    ) : (
                                                                        'Delete'
                                                                    )}
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>

                                        {/* Price */}
                                        <div className="absolute bottom-3 right-3">
                                            <Badge variant="secondary" className="bg-black/50 text-white">
                                                {course.price === 0 ? 'Free' : `$${course.price}`}
                                            </Badge>
                                        </div>
                                    </div>

                                    {/* Content */}
                                    <CardContent className="p-4">
                                        <h3 className="font-bold line-clamp-1 mb-1">{course.title}</h3>
                                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                                            {course.description}
                                        </p>

                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                            <div className="flex items-center gap-3">
                                                <span>{course.modules.length} modules</span>
                                                <span>•</span>
                                                <span>{course.modules.reduce((a, m) => a + m.lessons.length, 0)} lessons</span>
                                            </div>
                                            <Badge variant="outline">{course.level}</Badge>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </RoleBasedGuard>
    );
}
