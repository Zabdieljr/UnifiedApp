'use client';

import { useState, useCallback } from 'react';
import { motion, Reorder, useDragControls } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Module, Lesson, LessonType } from '@/types/academy';
import {
    GripVertical,
    Plus,
    Trash2,
    ChevronDown,
    ChevronUp,
    Video,
    FileText,
    Headphones,
    Link,
    Eye,
    Clock,
    Pencil,
    X,
    Check
} from 'lucide-react';

interface ModuleBuilderProps {
    modules: Module[];
    onChange: (modules: Module[]) => void;
}

const LESSON_TYPES: { value: LessonType; label: string; icon: React.ElementType }[] = [
    { value: 'video', label: 'Video', icon: Video },
    { value: 'pdf', label: 'PDF', icon: FileText },
    { value: 'audio', label: 'Audio', icon: Headphones },
    { value: 'link', label: 'Link', icon: Link },
];

function generateId() {
    return Math.random().toString(36).substring(2, 9);
}

export function ModuleBuilder({ modules, onChange }: ModuleBuilderProps) {
    const [openModules, setOpenModules] = useState<string[]>([]);
    const [editingLesson, setEditingLesson] = useState<string | null>(null);

    const addModule = () => {
        const newModule: Module = {
            id: generateId(),
            title: `Module ${modules.length + 1}`,
            lessons: []
        };
        onChange([...modules, newModule]);
        setOpenModules([...openModules, newModule.id]);
    };

    const updateModule = (moduleId: string, updates: Partial<Module>) => {
        onChange(modules.map(m => m.id === moduleId ? { ...m, ...updates } : m));
    };

    const deleteModule = (moduleId: string) => {
        onChange(modules.filter(m => m.id !== moduleId));
    };

    const addLesson = (moduleId: string) => {
        const module = modules.find(m => m.id === moduleId);
        if (!module) return;

        const newLesson: Lesson = {
            id: generateId(),
            title: `Lesson ${module.lessons.length + 1}`,
            type: 'video',
            url: '',
            duration: '5:00',
            isFree: false
        };

        updateModule(moduleId, { lessons: [...module.lessons, newLesson] });
        setEditingLesson(newLesson.id);
    };

    const updateLesson = (moduleId: string, lessonId: string, updates: Partial<Lesson>) => {
        const module = modules.find(m => m.id === moduleId);
        if (!module) return;

        const updatedLessons = module.lessons.map(l =>
            l.id === lessonId ? { ...l, ...updates } : l
        );

        updateModule(moduleId, { lessons: updatedLessons });
    };

    const deleteLesson = (moduleId: string, lessonId: string) => {
        const module = modules.find(m => m.id === moduleId);
        if (!module) return;

        updateModule(moduleId, { lessons: module.lessons.filter(l => l.id !== lessonId) });
    };

    const toggleModule = (moduleId: string) => {
        setOpenModules(prev =>
            prev.includes(moduleId)
                ? prev.filter(id => id !== moduleId)
                : [...prev, moduleId]
        );
    };

    const reorderModules = (newOrder: Module[]) => {
        onChange(newOrder);
    };

    const reorderLessons = (moduleId: string, newOrder: Lesson[]) => {
        updateModule(moduleId, { lessons: newOrder });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold">Course Curriculum</h2>
                    <p className="text-sm text-muted-foreground">
                        Drag to reorder modules and lessons
                    </p>
                </div>
                <Button onClick={addModule} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Module
                </Button>
            </div>

            {modules.length === 0 ? (
                <Card className="border-dashed border-2 border-muted-foreground/30">
                    <CardContent className="flex flex-col items-center justify-center py-12">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                            <Plus className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <h3 className="font-medium mb-2">No modules yet</h3>
                        <p className="text-sm text-muted-foreground mb-4">Start building your curriculum</p>
                        <Button onClick={addModule}>Add First Module</Button>
                    </CardContent>
                </Card>
            ) : (
                <Reorder.Group axis="y" values={modules} onReorder={reorderModules} className="space-y-4">
                    {modules.map((module, moduleIndex) => (
                        <Reorder.Item key={module.id} value={module}>
                            <Card className="border-border/50 overflow-hidden">
                                <Collapsible open={openModules.includes(module.id)}>
                                    <CardHeader className="bg-muted/30 p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded">
                                                <GripVertical className="w-5 h-5 text-muted-foreground" />
                                            </div>

                                            <Badge variant="outline" className="shrink-0">
                                                {String(moduleIndex + 1).padStart(2, '0')}
                                            </Badge>

                                            <Input
                                                value={module.title}
                                                onChange={(e) => updateModule(module.id, { title: e.target.value })}
                                                className="flex-1 font-medium border-0 bg-transparent focus-visible:ring-0 p-0 h-auto"
                                            />

                                            <Badge variant="secondary">
                                                {module.lessons.length} lessons
                                            </Badge>

                                            <CollapsibleTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => toggleModule(module.id)}
                                                >
                                                    {openModules.includes(module.id) ? (
                                                        <ChevronUp className="w-4 h-4" />
                                                    ) : (
                                                        <ChevronDown className="w-4 h-4" />
                                                    )}
                                                </Button>
                                            </CollapsibleTrigger>

                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-destructive hover:text-destructive"
                                                onClick={() => deleteModule(module.id)}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </CardHeader>

                                    <CollapsibleContent>
                                        <CardContent className="p-4 space-y-3">
                                            {module.lessons.length === 0 ? (
                                                <div className="text-center py-6 text-muted-foreground">
                                                    <p className="mb-2">No lessons in this module</p>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => addLesson(module.id)}
                                                    >
                                                        <Plus className="w-4 h-4 mr-2" />
                                                        Add Lesson
                                                    </Button>
                                                </div>
                                            ) : (
                                                <Reorder.Group
                                                    axis="y"
                                                    values={module.lessons}
                                                    onReorder={(newOrder) => reorderLessons(module.id, newOrder)}
                                                    className="space-y-2"
                                                >
                                                    {module.lessons.map((lesson, lessonIndex) => (
                                                        <Reorder.Item key={lesson.id} value={lesson}>
                                                            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg group">
                                                                <div className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <GripVertical className="w-4 h-4 text-muted-foreground" />
                                                                </div>

                                                                <span className="text-sm text-muted-foreground w-6">
                                                                    {String(lessonIndex + 1).padStart(2, '0')}
                                                                </span>

                                                                {editingLesson === lesson.id ? (
                                                                    <div className="flex-1 space-y-3 p-2 bg-background rounded-lg border">
                                                                        <Input
                                                                            value={lesson.title}
                                                                            onChange={(e) => updateLesson(module.id, lesson.id, { title: e.target.value })}
                                                                            placeholder="Lesson title"
                                                                        />

                                                                        <div className="grid grid-cols-2 gap-3">
                                                                            <Select
                                                                                value={lesson.type}
                                                                                onValueChange={(v) => updateLesson(module.id, lesson.id, { type: v as LessonType })}
                                                                            >
                                                                                <SelectTrigger>
                                                                                    <SelectValue />
                                                                                </SelectTrigger>
                                                                                <SelectContent>
                                                                                    {LESSON_TYPES.map(type => (
                                                                                        <SelectItem key={type.value} value={type.value}>
                                                                                            <div className="flex items-center gap-2">
                                                                                                <type.icon className="w-4 h-4" />
                                                                                                {type.label}
                                                                                            </div>
                                                                                        </SelectItem>
                                                                                    ))}
                                                                                </SelectContent>
                                                                            </Select>

                                                                            <Input
                                                                                value={lesson.duration}
                                                                                onChange={(e) => updateLesson(module.id, lesson.id, { duration: e.target.value })}
                                                                                placeholder="Duration (e.g., 10:00)"
                                                                            />
                                                                        </div>

                                                                        <Input
                                                                            value={lesson.url}
                                                                            onChange={(e) => updateLesson(module.id, lesson.id, { url: e.target.value })}
                                                                            placeholder="Content URL (video, PDF, etc.)"
                                                                        />

                                                                        <div className="flex items-center justify-between">
                                                                            <div className="flex items-center gap-2">
                                                                                <Switch
                                                                                    checked={lesson.isFree}
                                                                                    onCheckedChange={(v) => updateLesson(module.id, lesson.id, { isFree: v })}
                                                                                />
                                                                                <Label className="text-sm">Free Preview</Label>
                                                                            </div>

                                                                            <Button
                                                                                size="sm"
                                                                                onClick={() => setEditingLesson(null)}
                                                                            >
                                                                                <Check className="w-4 h-4 mr-1" />
                                                                                Done
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <>
                                                                        {(() => {
                                                                            const TypeIcon = LESSON_TYPES.find(t => t.value === lesson.type)?.icon || Video;
                                                                            return <TypeIcon className="w-4 h-4 text-muted-foreground" />;
                                                                        })()}

                                                                        <span className="flex-1 text-sm">{lesson.title}</span>

                                                                        {lesson.isFree && (
                                                                            <Badge variant="outline" className="text-xs">
                                                                                <Eye className="w-3 h-3 mr-1" />
                                                                                Preview
                                                                            </Badge>
                                                                        )}

                                                                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                                            <Clock className="w-3 h-3" />
                                                                            {lesson.duration}
                                                                        </span>

                                                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="icon"
                                                                                className="h-8 w-8"
                                                                                onClick={() => setEditingLesson(lesson.id)}
                                                                            >
                                                                                <Pencil className="w-3 h-3" />
                                                                            </Button>
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="icon"
                                                                                className="h-8 w-8 text-destructive"
                                                                                onClick={() => deleteLesson(module.id, lesson.id)}
                                                                            >
                                                                                <Trash2 className="w-3 h-3" />
                                                                            </Button>
                                                                        </div>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </Reorder.Item>
                                                    ))}
                                                </Reorder.Group>
                                            )}

                                            {module.lessons.length > 0 && (
                                                <Button
                                                    variant="ghost"
                                                    className="w-full border border-dashed border-muted-foreground/30 hover:border-primary"
                                                    onClick={() => addLesson(module.id)}
                                                >
                                                    <Plus className="w-4 h-4 mr-2" />
                                                    Add Lesson
                                                </Button>
                                            )}
                                        </CardContent>
                                    </CollapsibleContent>
                                </Collapsible>
                            </Card>
                        </Reorder.Item>
                    ))}
                </Reorder.Group>
            )}
        </div>
    );
}
