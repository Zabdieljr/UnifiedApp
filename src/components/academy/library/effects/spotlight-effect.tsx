'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, useSpring, useMotionValue } from 'framer-motion';

/**
 * Spotlight Effect
 * Creates a mouse-following spotlight/glow effect
 */
export function SpotlightEffect() {
    const containerRef = useRef<HTMLDivElement>(null);
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    // Smooth spring animation for position
    const x = useSpring(mouseX, { stiffness: 100, damping: 30 });
    const y = useSpring(mouseY, { stiffness: 100, damping: 30 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!containerRef.current) return;

            const rect = containerRef.current.getBoundingClientRect();
            const centerX = e.clientX - rect.left;
            const centerY = e.clientY - rect.top;

            mouseX.set(centerX);
            mouseY.set(centerY);
        };

        const container = containerRef.current;
        if (container) {
            container.addEventListener('mousemove', handleMouseMove);
        }

        return () => {
            if (container) {
                container.removeEventListener('mousemove', handleMouseMove);
            }
        };
    }, [mouseX, mouseY]);

    return (
        <div ref={containerRef} className="absolute inset-0 overflow-hidden pointer-events-none">
            {/* Main spotlight */}
            <motion.div
                className="absolute pointer-events-none"
                style={{
                    x,
                    y,
                    width: 400,
                    height: 400,
                    marginLeft: -200,
                    marginTop: -200,
                    background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 30%, transparent 60%)',
                    filter: 'blur(20px)',
                }}
            />

            {/* Secondary glow ring */}
            <motion.div
                className="absolute pointer-events-none"
                style={{
                    x,
                    y,
                    width: 600,
                    height: 600,
                    marginLeft: -300,
                    marginTop: -300,
                    background: 'radial-gradient(circle, transparent 30%, rgba(255,255,255,0.03) 50%, transparent 70%)',
                }}
            />

            {/* Ambient glow that stays visible even without mouse */}
            <div
                className="absolute inset-0"
                style={{
                    background: 'radial-gradient(ellipse at 30% 50%, rgba(255,255,255,0.08) 0%, transparent 50%)',
                }}
            />
        </div>
    );
}
