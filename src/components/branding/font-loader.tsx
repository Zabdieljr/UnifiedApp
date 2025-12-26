'use client';

import { useBrand } from '@/context/brand-context';
import { useEffect } from 'react';

export function FontLoader() {
    const { brand } = useBrand();
    const fontFamily = brand.theme.typography.fontFamily;

    useEffect(() => {
        if (!fontFamily) return;

        // Parse font name from "Inter, sans-serif" -> "Inter"
        const fontName = fontFamily.split(',')[0].trim().replace(/['"]/g, '');

        // These are standard websafe fonts we don't need to load
        const webSafeFonts = ['Arial', 'Verdana', 'Helvetica', 'Times New Roman', 'Courier New', 'Georgia', 'Palatino', 'Garamond', 'Bookman', 'Comic Sans MS', 'Trebuchet MS', 'Arial Black', 'Impact'];

        if (webSafeFonts.includes(fontName)) return;

        const linkId = `font-loader-${fontName.replace(/\s+/g, '-')}`;

        if (!document.getElementById(linkId)) {
            const link = document.createElement('link');
            link.id = linkId;
            link.rel = 'stylesheet';
            // Simple Google Fonts URL construction
            link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/\s+/g, '+')}:wght@300;400;500;600;700&display=swap`;
            document.head.appendChild(link);
        }

        // Cleanup isn't strictly necessary as we might want to keep fonts cached, 
        // but we could remove unused ones if we wanted to be strict.
    }, [fontFamily]);

    return null;
}
