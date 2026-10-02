'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    StickyNote,
    Save,
    Trash2,
    Plus,
    ChevronDown,
    ChevronUp,
    Download,
    Loader2,
    Check
} from 'lucide-react';
import { doc, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '@/firebase';

interface Note {
    id: string;
    lessonId: string;
    content: string;
    timestamp?: number; // Video timestamp in seconds
    createdAt: Date;
    updatedAt: Date;
}

interface LessonNotesProps {
    userId: string;
    courseId: string;
    lessonId: string;
    lessonTitle: string;
    videoTimestamp?: number; // Current video time
    onTimestampClick?: (timestamp: number) => void;
}

export function LessonNotes({
    userId,
    courseId,
    lessonId,
    lessonTitle,
    videoTimestamp,
    onTimestampClick
}: LessonNotesProps) {
    const t = useTranslations('academy.notes');
    const [notes, setNotes] = useState<Note[]>([]);
    const [newNote, setNewNote] = useState('');
    const [isExpanded, setIsExpanded] = useState(true);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const notesDocRef = doc(db, 'users', userId, 'courseNotes', courseId);

    useEffect(() => {
        loadNotes();
    }, [userId, courseId, lessonId]);

    const loadNotes = async () => {
        setLoading(true);
        try {
            const docSnap = await getDoc(notesDocRef);
            if (docSnap.exists()) {
                const allNotes = docSnap.data().notes as Note[] || [];
                const lessonNotes = allNotes.filter(n => n.lessonId === lessonId);
                setNotes(lessonNotes.sort((a, b) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                ));
            }
        } catch (error) {
            console.error('Error loading notes:', error);
        }
        setLoading(false);
    };

    const addNote = async () => {
        if (!newNote.trim()) return;

        setSaving(true);
        const note: Note = {
            id: `note_${Date.now()}`,
            lessonId,
            content: newNote.trim(),
            timestamp: videoTimestamp,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        try {
            const docSnap = await getDoc(notesDocRef);
            if (docSnap.exists()) {
                await updateDoc(notesDocRef, {
                    notes: arrayUnion(note)
                });
            } else {
                await setDoc(notesDocRef, { notes: [note] });
            }

            setNotes(prev => [note, ...prev]);
            setNewNote('');
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 2000);
        } catch (error) {
            console.error('Error saving note:', error);
        }
        setSaving(false);
    };

    const deleteNote = async (noteId: string) => {
        const noteToDelete = notes.find(n => n.id === noteId);
        if (!noteToDelete) return;

        try {
            await updateDoc(notesDocRef, {
                notes: arrayRemove(noteToDelete)
            });
            setNotes(prev => prev.filter(n => n.id !== noteId));
        } catch (error) {
            console.error('Error deleting note:', error);
        }
    };

    const formatTimestamp = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const exportNotes = () => {
        const content = notes.map(n => {
            const ts = n.timestamp ? `[${formatTimestamp(n.timestamp)}] ` : '';
            return `${ts}${n.content}`;
        }).join('\n\n');

        const blob = new Blob([`# Notes: ${lessonTitle}\n\n${content}`], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `notes-${lessonTitle.replace(/\s+/g, '-').toLowerCase()}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
            {/* Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <StickyNote className="w-4 h-4 text-primary" />
                    <span className="font-medium">{t('title')}</span>
                    {notes.length > 0 && (
                        <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                            {notes.length}
                        </span>
                    )}
                </div>
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="p-4 pt-0 space-y-4">
                            {/* New Note Input */}
                            <div className="space-y-2">
                                <Textarea
                                    ref={textareaRef}
                                    placeholder={t('placeholder')}
                                    value={newNote}
                                    onChange={(e) => setNewNote(e.target.value)}
                                    className="min-h-[80px] resize-none"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && e.ctrlKey) {
                                            addNote();
                                        }
                                    }}
                                />
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">
                                        {videoTimestamp !== undefined && (
                                            <>@ {formatTimestamp(videoTimestamp)}</>
                                        )}
                                    </span>
                                    <Button
                                        size="sm"
                                        onClick={addNote}
                                        disabled={!newNote.trim() || saving}
                                        className="gap-1.5"
                                    >
                                        {saving ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : saveSuccess ? (
                                            <Check className="w-3 h-3" />
                                        ) : (
                                            <Plus className="w-3 h-3" />
                                        )}
                                        {t('add')}
                                    </Button>
                                </div>
                            </div>

                            {/* Notes List */}
                            {loading ? (
                                <div className="flex justify-center py-4">
                                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                                </div>
                            ) : notes.length > 0 ? (
                                <ScrollArea className="max-h-[300px]">
                                    <div className="space-y-3">
                                        {notes.map((note) => (
                                            <motion.div
                                                key={note.id}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, x: -20 }}
                                                className="group bg-muted/30 rounded-lg p-3 relative"
                                            >
                                                {note.timestamp !== undefined && (
                                                    <button
                                                        onClick={() => onTimestampClick?.(note.timestamp!)}
                                                        className="text-xs text-primary hover:underline mb-1 block"
                                                    >
                                                        @ {formatTimestamp(note.timestamp)}
                                                    </button>
                                                )}
                                                <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                                                <button
                                                    onClick={() => deleteNote(note.id)}
                                                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            </motion.div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            ) : (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    {t('none')}
                                </p>
                            )}

                            {/* Export Button */}
                            {notes.length > 0 && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={exportNotes}
                                    className="w-full gap-1.5"
                                >
                                    <Download className="w-3 h-3" />
                                    {t('export')}
                                </Button>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
