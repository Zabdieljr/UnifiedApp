'use client';

import { useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';

interface ConfettiCelebrationProps {
    trigger: boolean;
    type?: 'burst' | 'fireworks' | 'stars';
    duration?: number;
}

export function ConfettiCelebration({
    trigger,
    type = 'burst',
    duration = 3000
}: ConfettiCelebrationProps) {

    const fireBurst = useCallback(() => {
        const count = 200;
        const defaults = {
            origin: { y: 0.7 },
            zIndex: 9999,
        };

        function fire(particleRatio: number, opts: confetti.Options) {
            confetti({
                ...defaults,
                ...opts,
                particleCount: Math.floor(count * particleRatio),
            });
        }

        fire(0.25, { spread: 26, startVelocity: 55 });
        fire(0.2, { spread: 60 });
        fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
        fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
        fire(0.1, { spread: 120, startVelocity: 45 });
    }, []);

    const fireFireworks = useCallback(() => {
        const duration = 3000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

        const interval = setInterval(() => {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);

            confetti({
                ...defaults,
                particleCount,
                origin: { x: Math.random() * 0.4 + 0.1, y: Math.random() - 0.2 },
            });
            confetti({
                ...defaults,
                particleCount,
                origin: { x: Math.random() * 0.4 + 0.5, y: Math.random() - 0.2 },
            });
        }, 250);
    }, []);

    const fireStars = useCallback(() => {
        const defaults = {
            spread: 360,
            ticks: 100,
            gravity: 0,
            decay: 0.94,
            startVelocity: 30,
            colors: ['#FFE400', '#FFBD00', '#E89400', '#FFCA6C', '#FDFFB8'],
            zIndex: 9999,
        };

        function shoot() {
            confetti({
                ...defaults,
                particleCount: 40,
                scalar: 1.2,
                shapes: ['star'],
            });

            confetti({
                ...defaults,
                particleCount: 20,
                scalar: 0.75,
                shapes: ['circle'],
            });
        }

        setTimeout(shoot, 0);
        setTimeout(shoot, 100);
        setTimeout(shoot, 200);
    }, []);

    useEffect(() => {
        if (trigger) {
            switch (type) {
                case 'fireworks':
                    fireFireworks();
                    break;
                case 'stars':
                    fireStars();
                    break;
                case 'burst':
                default:
                    fireBurst();
                    break;
            }
        }
    }, [trigger, type, fireBurst, fireFireworks, fireStars]);

    // This component doesn't render anything visible
    return null;
}

// Utility function to trigger confetti programmatically
export function triggerConfetti(type: 'burst' | 'fireworks' | 'stars' = 'burst') {
    const count = 200;
    const defaults = {
        origin: { y: 0.7 },
        zIndex: 9999,
    };

    if (type === 'burst') {
        confetti({
            ...defaults,
            particleCount: count,
            spread: 100,
        });
    } else if (type === 'stars') {
        confetti({
            spread: 360,
            ticks: 100,
            gravity: 0,
            decay: 0.94,
            startVelocity: 30,
            particleCount: 50,
            shapes: ['star'],
            colors: ['#FFE400', '#FFBD00', '#E89400', '#FFCA6C', '#FDFFB8'],
            zIndex: 9999,
        });
    }
}
