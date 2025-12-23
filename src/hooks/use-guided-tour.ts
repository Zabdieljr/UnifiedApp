'use client';

import { useCallback, useEffect, useRef } from 'react';
import { driver, DriveStep, Config } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useRouter } from 'next/navigation';
import { recordGuidedTourStartAction } from '@/app/actions/support-actions';
import { useUser } from '@/firebase';

// Define tour steps for different pages
const DASHBOARD_TOUR_STEPS: DriveStep[] = [
    {
        element: '[data-tour="sidebar"]',
        popover: {
            title: '📍 Navigation Sidebar',
            description: 'Access all sections of the app from here. Browse community, academy, shop, and more!',
            side: 'right',
            align: 'start',
        },
    },
    {
        element: '[data-tour="notifications"]',
        popover: {
            title: '🔔 Notifications',
            description: 'Stay updated with new messages, comments, and activity in your communities.',
            side: 'bottom',
            align: 'center',
        },
    },
    {
        element: '[data-tour="user-menu"]',
        popover: {
            title: '👤 Your Profile',
            description: 'Manage your account, settings, and personalize your experience.',
            side: 'bottom',
            align: 'end',
        },
    },
    {
        element: '[data-tour="search"]',
        popover: {
            title: '🔍 Search',
            description: 'Find courses, posts, users, and content across the entire platform.',
            side: 'bottom',
            align: 'center',
        },
    },
    {
        element: '[data-tour="support-menu"]',
        popover: {
            title: '💬 Need Help?',
            description: 'Access support options anytime - chat with us, contact support, or restart this tour!',
            side: 'left',
            align: 'end',
        },
    },
];

const COMMUNITY_TOUR_STEPS: DriveStep[] = [
    {
        element: '[data-tour="create-post"]',
        popover: {
            title: '✍️ Create a Post',
            description: 'Share your thoughts, questions, or discoveries with the community.',
            side: 'bottom',
            align: 'center',
        },
    },
    {
        element: '[data-tour="topic-browser"]',
        popover: {
            title: '📂 Topic Browser',
            description: 'Explore topics to find discussions that interest you. Filter posts by category.',
            side: 'bottom',
            align: 'start',
        },
    },
    {
        element: '[data-tour="community-search"]',
        popover: {
            title: '🔎 Search Posts',
            description: 'Search for specific posts, authors, or keywords to find exactly what you need.',
            side: 'bottom',
            align: 'center',
        },
    },
    {
        element: '[data-tour="post-feed"]',
        popover: {
            title: '📰 Community Feed',
            description: 'Browse posts from the community. Like, comment, share, and engage with others!',
            side: 'top',
            align: 'center',
        },
    },
    {
        element: '[data-tour="trending-sidebar"]',
        popover: {
            title: '🔥 Trending Now',
            description: 'See what\'s popular in the community. Discover top posts and active discussions.',
            side: 'left',
            align: 'start',
        },
    },
];

const ACADEMY_TOUR_STEPS: DriveStep[] = [
    {
        element: '[data-tour="course-catalog"]',
        popover: {
            title: '📚 Course Catalog',
            description: 'Browse all available courses. Filter by level, category, or instructor.',
            side: 'bottom',
            align: 'center',
        },
    },
    {
        element: '[data-tour="continue-learning"]',
        popover: {
            title: '▶️ Continue Learning',
            description: 'Pick up where you left off. Your progress is saved automatically.',
            side: 'bottom',
            align: 'center',
        },
    },
    {
        element: '[data-tour="course-progress"]',
        popover: {
            title: '📊 Your Progress',
            description: 'Track your learning journey. See completed lessons and certificates earned.',
            side: 'left',
            align: 'start',
        },
    },
];

const SHOP_TOUR_STEPS: DriveStep[] = [
    {
        element: '[data-tour="shop-categories"]',
        popover: {
            title: '🏷️ Shop Categories',
            description: 'Browse products by category to find exactly what you need.',
            side: 'right',
            align: 'start',
        },
    },
    {
        element: '[data-tour="shop-search"]',
        popover: {
            title: '🔍 Search Products',
            description: 'Find products quickly by name, description, or SKU.',
            side: 'bottom',
            align: 'center',
        },
    },
    {
        element: '[data-tour="shop-cart"]',
        popover: {
            title: '🛒 Shopping Cart',
            description: 'View your cart and proceed to checkout when you\'re ready.',
            side: 'bottom',
            align: 'end',
        },
    },
    {
        element: '[data-tour="product-grid"]',
        popover: {
            title: '🛍️ Product Gallery',
            description: 'Browse our curated selection. Click any product for details and reviews.',
            side: 'top',
            align: 'center',
        },
    },
];


export interface UseGuidedTourOptions {
    onComplete?: () => void;
    onClose?: () => void;
}

export function useGuidedTour(options: UseGuidedTourOptions = {}) {
    const { user } = useUser();
    const router = useRouter();
    const driverRef = useRef<ReturnType<typeof driver> | null>(null);

    const getTourSteps = useCallback((): DriveStep[] => {
        const pathname = window.location.pathname;

        if (pathname.includes('/community')) {
            return [...DASHBOARD_TOUR_STEPS, ...COMMUNITY_TOUR_STEPS];
        } else if (pathname.includes('/academy')) {
            return [...DASHBOARD_TOUR_STEPS, ...ACADEMY_TOUR_STEPS];
        } else if (pathname.includes('/shop')) {
            return [...DASHBOARD_TOUR_STEPS, ...SHOP_TOUR_STEPS];
        }

        return DASHBOARD_TOUR_STEPS;
    }, []);

    const startTour = useCallback(async () => {
        // Record analytics
        await recordGuidedTourStartAction(user?.uid);

        const steps = getTourSteps();

        // Filter out steps for elements that don't exist
        const validSteps = steps.filter(step => {
            if (step.element) {
                return document.querySelector(step.element as string) !== null;
            }
            return true;
        });

        if (validSteps.length === 0) {
            console.warn('[GuidedTour] No valid tour elements found on this page');
            return;
        }

        const driverConfig: Config = {
            showProgress: true,
            showButtons: ['next', 'previous', 'close'],
            steps: validSteps,
            animate: true,
            overlayColor: 'rgba(0, 0, 0, 0.75)',
            stagePadding: 8,
            stageRadius: 12,
            popoverClass: 'guided-tour-popover',
            onDestroyed: () => {
                options.onComplete?.();
            },
            onCloseClick: () => {
                options.onClose?.();
            },
        };

        driverRef.current = driver(driverConfig);
        driverRef.current.drive();
    }, [user?.uid, getTourSteps, options]);

    const stopTour = useCallback(() => {
        if (driverRef.current) {
            driverRef.current.destroy();
            driverRef.current = null;
        }
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopTour();
        };
    }, [stopTour]);

    return {
        startTour,
        stopTour,
        isActive: driverRef.current?.isActive() || false,
    };
}
