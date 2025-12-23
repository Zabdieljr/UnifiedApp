'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Star, Sparkles, Clock, ThumbsUp, Send, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PostCallRatingProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (rating: number, feedback?: string) => Promise<void>;
    counterpartName: string;
    counterpartPhoto?: string;
    sessionDuration: number; // in seconds
    topic?: string;
}

export function PostCallRating({
    isOpen,
    onClose,
    onSubmit,
    counterpartName,
    counterpartPhoto,
    sessionDuration,
    topic,
}: PostCallRatingProps) {
    const [rating, setRating] = useState(0);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [feedback, setFeedback] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        if (mins < 60) return `${mins} minutes`;
        const hrs = Math.floor(mins / 60);
        const remainingMins = mins % 60;
        return `${hrs}h ${remainingMins}m`;
    };

    const handleSubmit = async () => {
        if (rating === 0) return;

        setIsSubmitting(true);
        try {
            await onSubmit(rating, feedback || undefined);
            setSubmitted(true);
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (error) {
            console.error('Failed to submit rating:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const ratingLabels = [
        '',
        'Poor',
        'Fair',
        'Good',
        'Great',
        'Excellent!'
    ];

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                    className="relative w-full max-w-md bg-gradient-to-b from-zinc-900 to-zinc-950 rounded-3xl border border-zinc-800 shadow-2xl overflow-hidden"
                >
                    {/* Decorative Elements */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500" />
                    <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-fuchsia-500/10 rounded-full blur-3xl" />

                    {/* Close Button */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors z-10"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    <div className="relative p-8">
                        {submitted ? (
                            /* Success State */
                            <motion.div
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="text-center py-8"
                            >
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                                    className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center"
                                >
                                    <ThumbsUp className="h-10 w-10 text-white" />
                                </motion.div>
                                <h3 className="text-2xl font-bold text-white mb-2">Thanks for your feedback!</h3>
                                <p className="text-zinc-400">Your review helps improve our community.</p>
                            </motion.div>
                        ) : (
                            <>
                                {/* Header */}
                                <div className="text-center mb-6">
                                    <motion.div
                                        initial={{ y: -20, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 border border-violet-500/30 mb-4"
                                    >
                                        <Sparkles className="h-4 w-4 text-violet-400" />
                                        <span className="text-sm font-medium text-violet-300">Session Complete</span>
                                    </motion.div>

                                    <h2 className="text-2xl font-bold text-white mb-2">How was your session?</h2>

                                    {/* Session Info */}
                                    <div className="flex items-center justify-center gap-4 text-sm text-zinc-400">
                                        <div className="flex items-center gap-1">
                                            <Clock className="h-4 w-4" />
                                            <span>{formatDuration(sessionDuration)}</span>
                                        </div>
                                        {topic && (
                                            <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-xs">
                                                {topic}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Expert Info */}
                                <div className="flex items-center justify-center gap-3 mb-8">
                                    <Avatar className="h-14 w-14 ring-2 ring-violet-500/30">
                                        <AvatarImage src={counterpartPhoto} />
                                        <AvatarFallback className="bg-violet-900 text-violet-100 text-lg">
                                            {counterpartName?.charAt(0)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="text-left">
                                        <p className="font-semibold text-white">{counterpartName}</p>
                                        <p className="text-sm text-zinc-400">Your Expert</p>
                                    </div>
                                </div>

                                {/* Star Rating */}
                                <div className="text-center mb-6">
                                    <div className="flex items-center justify-center gap-2 mb-3">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <motion.button
                                                key={star}
                                                whileHover={{ scale: 1.2 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={() => setRating(star)}
                                                onMouseEnter={() => setHoveredRating(star)}
                                                onMouseLeave={() => setHoveredRating(0)}
                                                className="p-1 transition-all"
                                            >
                                                <Star
                                                    className={cn(
                                                        "h-10 w-10 transition-all",
                                                        (hoveredRating || rating) >= star
                                                            ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                                                            : "text-zinc-600"
                                                    )}
                                                />
                                            </motion.button>
                                        ))}
                                    </div>
                                    <AnimatePresence mode="wait">
                                        {(hoveredRating || rating) > 0 && (
                                            <motion.p
                                                key={hoveredRating || rating}
                                                initial={{ opacity: 0, y: -10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: 10 }}
                                                className={cn(
                                                    "text-lg font-medium",
                                                    (hoveredRating || rating) >= 4 ? "text-amber-400" : "text-zinc-400"
                                                )}
                                            >
                                                {ratingLabels[hoveredRating || rating]}
                                            </motion.p>
                                        )}
                                    </AnimatePresence>
                                </div>

                                {/* Feedback Text */}
                                <div className="mb-6">
                                    <Textarea
                                        value={feedback}
                                        onChange={(e) => setFeedback(e.target.value)}
                                        placeholder="Tell us more about your experience... (optional)"
                                        className="bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-500 resize-none h-24 focus:ring-violet-500 focus:border-violet-500"
                                    />
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3">
                                    <Button
                                        variant="ghost"
                                        onClick={onClose}
                                        className="flex-1 text-zinc-400 hover:text-white hover:bg-zinc-800"
                                    >
                                        Skip
                                    </Button>
                                    <Button
                                        onClick={handleSubmit}
                                        disabled={rating === 0 || isSubmitting}
                                        className={cn(
                                            "flex-1 gap-2 transition-all",
                                            rating > 0
                                                ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-white shadow-lg"
                                                : "bg-zinc-800 text-zinc-500"
                                        )}
                                    >
                                        <Send className="h-4 w-4" />
                                        {isSubmitting ? 'Submitting...' : 'Submit Review'}
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
