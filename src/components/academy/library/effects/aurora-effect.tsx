'use client';

import { motion } from 'framer-motion';

/**
 * Aurora Borealis Effect
 * Creates a beautiful northern lights animation
 */
export function AuroraEffect() {
    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {/* Aurora Layer 1 - Green/Cyan */}
            <motion.div
                className="absolute -top-1/4 -left-1/4 w-[150%] h-[150%]"
                style={{
                    background: 'radial-gradient(ellipse at center, rgba(74, 222, 128, 0.3) 0%, transparent 50%)',
                    filter: 'blur(60px)',
                }}
                animate={{
                    x: [0, 100, 0],
                    y: [0, -50, 0],
                    scale: [1, 1.2, 1],
                    rotate: [0, 10, 0],
                }}
                transition={{
                    duration: 15,
                    repeat: Infinity,
                    ease: 'easeInOut',
                }}
            />

            {/* Aurora Layer 2 - Blue */}
            <motion.div
                className="absolute -top-1/4 -right-1/4 w-[150%] h-[150%]"
                style={{
                    background: 'radial-gradient(ellipse at center, rgba(59, 130, 246, 0.3) 0%, transparent 50%)',
                    filter: 'blur(60px)',
                }}
                animate={{
                    x: [0, -80, 0],
                    y: [0, 60, 0],
                    scale: [1.1, 0.9, 1.1],
                    rotate: [0, -15, 0],
                }}
                transition={{
                    duration: 18,
                    repeat: Infinity,
                    ease: 'easeInOut',
                }}
            />

            {/* Aurora Layer 3 - Purple */}
            <motion.div
                className="absolute top-1/4 left-1/4 w-[100%] h-[100%]"
                style={{
                    background: 'radial-gradient(ellipse at center, rgba(168, 85, 247, 0.25) 0%, transparent 50%)',
                    filter: 'blur(80px)',
                }}
                animate={{
                    x: [0, 50, -50, 0],
                    y: [0, -30, 30, 0],
                    scale: [1, 1.3, 0.8, 1],
                }}
                transition={{
                    duration: 20,
                    repeat: Infinity,
                    ease: 'easeInOut',
                }}
            />

            {/* Shimmer overlay */}
            <motion.div
                className="absolute inset-0"
                style={{
                    background: 'linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.05) 50%, transparent 70%)',
                }}
                animate={{
                    x: ['-100%', '100%'],
                }}
                transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: 'linear',
                }}
            />
        </div>
    );
}
