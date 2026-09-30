'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Trophy, Zap, Star, Target, BookOpen, Award, Clock } from 'lucide-react';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, increment } from 'firebase/firestore';
import { db } from '@/firebase';

export interface LearningStats {
    currentStreak: number;
    longestStreak: number;
    totalXP: number;
    level: number;
    lessonsCompleted: number;
    coursesCompleted: number;
    totalLearningTime: number; // in minutes
    lastActivityDate: string; // YYYY-MM-DD
    achievements: string[];
}

const LEVELS = [
    { name: 'Novice', minXP: 0, icon: '⭐' },
    { name: 'Learner', minXP: 100, icon: '📚' },
    { name: 'Scholar', minXP: 500, icon: '🎓' },
    { name: 'Expert', minXP: 1500, icon: '🏆' },
    { name: 'Master', minXP: 5000, icon: '👑' },
    { name: 'Legend', minXP: 10000, icon: '⭐' },
];

const ACHIEVEMENTS = {
    FIRST_LESSON: { id: 'first_lesson', name: 'First Steps', description: 'Complete your first lesson', icon: '🎯', xp: 10 },
    FIRST_COURSE: { id: 'first_course', name: 'Graduate', description: 'Complete your first course', icon: '🎓', xp: 100 },
    STREAK_7: { id: 'streak_7', name: 'On Fire', description: 'Maintain a 7-day streak', icon: '🔥', xp: 50 },
    STREAK_30: { id: 'streak_30', name: 'Dedicated', description: 'Maintain a 30-day streak', icon: '💪', xp: 200 },
    SPEED_LEARNER: { id: 'speed_learner', name: 'Speed Learner', description: 'Complete 5 lessons in one day', icon: '⚡', xp: 75 },
    NIGHT_OWL: { id: 'night_owl', name: 'Night Owl', description: 'Learn after midnight', icon: '🦉', xp: 25 },
    EARLY_BIRD: { id: 'early_bird', name: 'Early Bird', description: 'Learn before 7 AM', icon: '🐦', xp: 25 },
    PERFECTIONIST: { id: 'perfectionist', name: 'Perfectionist', description: 'Complete 5 courses', icon: '💎', xp: 500 },
};

export function getLevelFromXP(xp: number): typeof LEVELS[0] {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (xp >= LEVELS[i].minXP) return LEVELS[i];
    }
    return LEVELS[0];
}

export function getXPToNextLevel(xp: number): { current: number; next: number; progress: number } {
    const currentLevel = getLevelFromXP(xp);
    const currentIndex = LEVELS.findIndex(l => l.name === currentLevel.name);
    const nextLevel = LEVELS[currentIndex + 1];

    if (!nextLevel) return { current: xp, next: xp, progress: 100 };

    const xpIntoLevel = xp - currentLevel.minXP;
    const xpNeeded = nextLevel.minXP - currentLevel.minXP;

    return {
        current: xpIntoLevel,
        next: xpNeeded,
        progress: (xpIntoLevel / xpNeeded) * 100
    };
}

export async function initializeLearningStats(userId: string): Promise<LearningStats> {
    const statsRef = doc(db, 'users', userId, 'academy', 'stats');
    const statsDoc = await getDoc(statsRef);

    if (statsDoc.exists()) {
        return statsDoc.data() as LearningStats;
    }

    const initialStats: LearningStats = {
        currentStreak: 0,
        longestStreak: 0,
        totalXP: 0,
        level: 1,
        lessonsCompleted: 0,
        coursesCompleted: 0,
        totalLearningTime: 0,
        lastActivityDate: '',
        achievements: [],
    };

    await setDoc(statsRef, initialStats);
    return initialStats;
}

export async function recordLearningActivity(
    userId: string,
    type: 'lesson_complete' | 'course_complete' | 'time_spent',
    value: number = 1
): Promise<{ xpEarned: number; newAchievements: string[]; levelUp: boolean }> {
    const statsRef = doc(db, 'users', userId, 'academy', 'stats');
    const statsDoc = await getDoc(statsRef);
    const stats = statsDoc.exists() ? statsDoc.data() as LearningStats : await initializeLearningStats(userId);

    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    let xpEarned = 0;
    const newAchievements: string[] = [];
    const oldLevel = getLevelFromXP(stats.totalXP);

    // Update streak
    let newStreak = stats.currentStreak;
    if (stats.lastActivityDate === yesterday) {
        newStreak = stats.currentStreak + 1;
    } else if (stats.lastActivityDate !== today) {
        newStreak = 1;
    }

    // Calculate XP based on activity type
    switch (type) {
        case 'lesson_complete':
            xpEarned = 25;
            stats.lessonsCompleted += 1;

            // Check first lesson achievement
            if (stats.lessonsCompleted === 1 && !stats.achievements.includes(ACHIEVEMENTS.FIRST_LESSON.id)) {
                newAchievements.push(ACHIEVEMENTS.FIRST_LESSON.id);
                xpEarned += ACHIEVEMENTS.FIRST_LESSON.xp;
            }
            break;

        case 'course_complete':
            xpEarned = 100;
            stats.coursesCompleted += 1;

            // Check first course achievement
            if (stats.coursesCompleted === 1 && !stats.achievements.includes(ACHIEVEMENTS.FIRST_COURSE.id)) {
                newAchievements.push(ACHIEVEMENTS.FIRST_COURSE.id);
                xpEarned += ACHIEVEMENTS.FIRST_COURSE.xp;
            }

            // Check perfectionist
            if (stats.coursesCompleted >= 5 && !stats.achievements.includes(ACHIEVEMENTS.PERFECTIONIST.id)) {
                newAchievements.push(ACHIEVEMENTS.PERFECTIONIST.id);
                xpEarned += ACHIEVEMENTS.PERFECTIONIST.xp;
            }
            break;

        case 'time_spent':
            xpEarned = Math.floor(value / 5); // 1 XP per 5 minutes
            stats.totalLearningTime += value;
            break;
    }

    // Check streak achievements
    if (newStreak >= 7 && !stats.achievements.includes(ACHIEVEMENTS.STREAK_7.id)) {
        newAchievements.push(ACHIEVEMENTS.STREAK_7.id);
        xpEarned += ACHIEVEMENTS.STREAK_7.xp;
    }
    if (newStreak >= 30 && !stats.achievements.includes(ACHIEVEMENTS.STREAK_30.id)) {
        newAchievements.push(ACHIEVEMENTS.STREAK_30.id);
        xpEarned += ACHIEVEMENTS.STREAK_30.xp;
    }

    // Check time-based achievements
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 5 && !stats.achievements.includes(ACHIEVEMENTS.NIGHT_OWL.id)) {
        newAchievements.push(ACHIEVEMENTS.NIGHT_OWL.id);
        xpEarned += ACHIEVEMENTS.NIGHT_OWL.xp;
    }
    if (hour >= 5 && hour < 7 && !stats.achievements.includes(ACHIEVEMENTS.EARLY_BIRD.id)) {
        newAchievements.push(ACHIEVEMENTS.EARLY_BIRD.id);
        xpEarned += ACHIEVEMENTS.EARLY_BIRD.xp;
    }

    // Streak bonus XP
    if (newStreak > 1) {
        xpEarned += Math.min(newStreak * 2, 20); // Up to 20 bonus XP for streak
    }

    const newTotalXP = stats.totalXP + xpEarned;
    const newLevel = getLevelFromXP(newTotalXP);
    const levelUp = newLevel.name !== oldLevel.name;

    // Update Firestore
    await updateDoc(statsRef, {
        currentStreak: newStreak,
        longestStreak: Math.max(stats.longestStreak, newStreak),
        totalXP: newTotalXP,
        level: LEVELS.findIndex(l => l.name === newLevel.name) + 1,
        lessonsCompleted: stats.lessonsCompleted,
        coursesCompleted: stats.coursesCompleted,
        totalLearningTime: stats.totalLearningTime,
        lastActivityDate: today,
        achievements: [...stats.achievements, ...newAchievements],
    });

    return { xpEarned, newAchievements, levelUp };
}

// Streak Display Component
interface StreakBadgeProps {
    streak: number;
    size?: 'sm' | 'md' | 'lg';
}

export function StreakBadge({ streak, size = 'md' }: StreakBadgeProps) {
    const sizeClasses = {
        sm: 'text-sm px-2 py-0.5',
        md: 'text-base px-3 py-1',
        lg: 'text-lg px-4 py-2'
    };

    const isActive = streak > 0;

    return (
        <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className={`inline-flex items-center gap-1.5 rounded-full font-bold ${sizeClasses[size]} ${isActive
                    ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white'
                    : 'bg-muted text-muted-foreground'
                }`}
        >
            <motion.div
                animate={isActive ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}
            >
                <Flame className={size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4'} />
            </motion.div>
            <span>{streak}</span>
        </motion.div>
    );
}

// XP Progress Component
interface XPProgressProps {
    stats: LearningStats;
    showDetails?: boolean;
}

export function XPProgress({ stats, showDetails = true }: XPProgressProps) {
    const level = getLevelFromXP(stats.totalXP);
    const progress = getXPToNextLevel(stats.totalXP);

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-2xl">{level.icon}</span>
                    <div>
                        <p className="font-bold">{level.name}</p>
                        {showDetails && (
                            <p className="text-xs text-muted-foreground">{stats.totalXP.toLocaleString()} XP</p>
                        )}
                    </div>
                </div>
                <StreakBadge streak={stats.currentStreak} />
            </div>

            <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress.progress}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-purple-500 rounded-full"
                />
            </div>

            {showDetails && progress.progress < 100 && (
                <p className="text-xs text-muted-foreground text-center">
                    {progress.current.toLocaleString()} / {progress.next.toLocaleString()} XP to next level
                </p>
            )}
        </div>
    );
}

// Achievement Badge Component
interface AchievementBadgeProps {
    achievementId: string;
    earned?: boolean;
    size?: 'sm' | 'md';
}

export function AchievementBadge({ achievementId, earned = true, size = 'md' }: AchievementBadgeProps) {
    const achievement = Object.values(ACHIEVEMENTS).find(a => a.id === achievementId);
    if (!achievement) return null;

    return (
        <motion.div
            whileHover={{ scale: 1.05 }}
            className={`relative flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${earned
                    ? 'bg-primary/10 border-primary/30'
                    : 'bg-muted/50 border-border/50 opacity-50 grayscale'
                } ${size === 'sm' ? 'p-2' : 'p-3'}`}
        >
            <span className={size === 'sm' ? 'text-xl' : 'text-3xl'}>{achievement.icon}</span>
            <p className={`font-medium text-center mt-1 ${size === 'sm' ? 'text-xs' : 'text-sm'}`}>
                {achievement.name}
            </p>
            {!earned && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-xl">
                    <span className="text-2xl">🔒</span>
                </div>
            )}
        </motion.div>
    );
}

// XP Earned Animation
interface XPEarnedPopupProps {
    xp: number;
    onComplete?: () => void;
}

export function XPEarnedPopup({ xp, onComplete }: XPEarnedPopupProps) {
    useEffect(() => {
        const timer = setTimeout(() => onComplete?.(), 2000);
        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed bottom-24 right-6 z-50 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-2"
        >
            <Zap className="w-5 h-5" />
            +{xp} XP
        </motion.div>
    );
}

// Level Up Celebration
interface LevelUpCelebrationProps {
    newLevel: typeof LEVELS[0];
    onClose: () => void;
}

export function LevelUpCelebration({ newLevel, onClose }: LevelUpCelebrationProps) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", duration: 0.8 }}
                className="text-center"
                onClick={e => e.stopPropagation()}
            >
                <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="text-8xl mb-4"
                >
                    {newLevel.icon}
                </motion.div>
                <h2 className="text-4xl font-bold text-white mb-2">Level Up!</h2>
                <p className="text-2xl text-primary font-bold">{newLevel.name}</p>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onClose}
                    className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-full font-medium"
                >
                    Awesome!
                </motion.button>
            </motion.div>
        </motion.div>
    );
}

export { ACHIEVEMENTS, LEVELS };
