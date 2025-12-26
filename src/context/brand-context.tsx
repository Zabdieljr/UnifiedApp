'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useTheme } from 'next-themes';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import {
    BrandConfig,
    DEFAULT_BRAND_CONFIG,
    BORDER_RADIUS_OPTIONS,
    ColorPalette
} from '@/types/branding';

interface BrandContextValue {
    brand: BrandConfig;
    isLoading: boolean;
    error: string | null;
    updateBrand: (updates: Partial<BrandConfig>) => Promise<void>;
    updateTheme: (updates: Partial<BrandConfig['theme']>) => Promise<void>;
    updateColors: (colors: Partial<ColorPalette>) => Promise<void>;
    updateTypography: (typography: Partial<BrandConfig['theme']['typography']>) => void;
    updateShape: (shape: Partial<BrandConfig['theme']['shape']>) => void;
    applyPreset: (presetName: string) => void;
    resetToDefault: () => Promise<void>;
    isDirty: boolean;
    saveBrand: () => Promise<void>;
}

const BrandContext = createContext<BrandContextValue | undefined>(undefined);

/**
 * Convert hex color to HSL CSS variable format
 */
function hexToHsl(hex: string): string {
    // Remove # if present
    hex = hex.replace('#', '');

    // Parse hex
    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

        switch (max) {
            case r:
                h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
                break;
            case g:
                h = ((b - r) / d + 2) / 6;
                break;
            case b:
                h = ((r - g) / d + 4) / 6;
                break;
        }
    }

    return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Apply brand colors to CSS custom properties
 */
function applyBrandToDOM(brand: BrandConfig, resolvedTheme: string | undefined) {
    const root = document.documentElement;
    const isDark = resolvedTheme === 'dark';

    // Get all color keys from the default config (or the current brand config)
    const keys = Object.keys(brand.theme.colors) as (keyof ColorPalette)[];

    keys.forEach(key => {
        const cssVar = `--${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
        let value: string | undefined;

        if (isDark) {
            // In dark mode:
            // 1. Try specific dark override
            value = brand.theme.darkColors?.[key];

            // 2. If missing, decide based on key type
            if (!value) {
                // Heuristic: Preserve brand identity colors, reset surfaces to system defaults
                // Primary, accent, and rings typically should stay consistent unless overridden
                // Backgrounds, cards, popovers, borders, and foregrounds should revert to globals.css defaults (dark ones)
                if (['primary', 'primaryForeground', 'accent', 'accentForeground', 'ring', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'].includes(key as string)) {
                    value = brand.theme.colors[key];
                }
                // Else: value remains undefined (background, card, foreground, etc.) -> removeProperty
            }
        } else {
            // Light mode: use defined colors
            value = brand.theme.colors[key];
        }

        if (value) {
            root.style.setProperty(cssVar, hexToHsl(value));
        } else {
            // Remove the property to let globals.css (tailwind classes) take over
            root.style.removeProperty(cssVar);
        }
    });

    // Apply typography
    root.style.setProperty('--font-family', brand.theme.typography.fontFamily);
    if (brand.theme.typography.headingFontFamily) {
        root.style.setProperty('--heading-font-family', brand.theme.typography.headingFontFamily);
    }

    // Apply border radius
    const radiusOption = BORDER_RADIUS_OPTIONS.find(
        opt => opt.value === brand.theme.shape.borderRadius
    );
    if (radiusOption) {
        root.style.setProperty('--radius', radiusOption.css);
    }
}

export function BrandProvider({ children }: { children: React.ReactNode }) {
    const firestore = useFirestore();
    const { user } = useUser();
    const { resolvedTheme } = useTheme();

    const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND_CONFIG);
    const [savedBrand, setSavedBrand] = useState<BrandConfig>(DEFAULT_BRAND_CONFIG);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Check if there are unsaved changes
    const isDirty = useMemo(() => {
        return JSON.stringify(brand) !== JSON.stringify(savedBrand);
    }, [brand, savedBrand]);

    // Load brand configuration from Firestore
    useEffect(() => {
        async function loadBrand() {
            if (!firestore) return;

            setIsLoading(true);
            setError(null);

            try {
                const brandDoc = await getDoc(doc(firestore, 'settings', 'brand'));

                if (brandDoc.exists()) {
                    const data = brandDoc.data() as BrandConfig;
                    const mergedBrand = {
                        ...DEFAULT_BRAND_CONFIG,
                        ...data,
                        theme: {
                            ...DEFAULT_BRAND_CONFIG.theme,
                            ...data.theme,
                            colors: {
                                ...DEFAULT_BRAND_CONFIG.theme.colors,
                                ...data.theme?.colors,
                            },
                            typography: {
                                ...DEFAULT_BRAND_CONFIG.theme.typography,
                                ...data.theme?.typography,
                            },
                            shape: {
                                ...DEFAULT_BRAND_CONFIG.theme.shape,
                                ...data.theme?.shape,
                            },
                        },
                    };
                    setBrand(mergedBrand);
                    setSavedBrand(mergedBrand);
                    applyBrandToDOM(mergedBrand, resolvedTheme);
                } else {
                    // No brand config exists, use defaults
                    applyBrandToDOM(DEFAULT_BRAND_CONFIG, resolvedTheme);
                }
            } catch (err) {
                console.error('Error loading brand config:', err);
                setError('Failed to load brand settings');
            } finally {
                setIsLoading(false);
            }
        }

        loadBrand();
    }, [firestore, resolvedTheme]);

    // Apply brand changes to DOM whenever brand updates or theme changes
    useEffect(() => {
        if (!isLoading) {
            applyBrandToDOM(brand, resolvedTheme);
        }
    }, [brand, isLoading, resolvedTheme]);

    // Update entire brand
    const updateBrand = useCallback(async (updates: Partial<BrandConfig>) => {
        setBrand(prev => ({ ...prev, ...updates }));
    }, []);

    // Update just theme settings
    const updateTheme = useCallback(async (updates: Partial<BrandConfig['theme']>) => {
        setBrand(prev => ({
            ...prev,
            theme: {
                ...prev.theme,
                ...updates,
            },
        }));
    }, []);

    // Update just colors
    const updateColors = useCallback(async (colors: Partial<ColorPalette>) => {
        setBrand(prev => ({
            ...prev,
            theme: {
                ...prev.theme,
                colors: {
                    ...prev.theme.colors,
                    ...colors,
                },
            },
        }));
    }, []);

    // Update typography
    const updateTypography = useCallback((typography: Partial<BrandConfig['theme']['typography']>) => {
        setBrand(prev => ({
            ...prev,
            theme: {
                ...prev.theme,
                typography: {
                    ...prev.theme.typography,
                    ...typography,
                },
            },
        }));
    }, []);

    // Update shape
    const updateShape = useCallback((shape: Partial<BrandConfig['theme']['shape']>) => {
        setBrand(prev => ({
            ...prev,
            theme: {
                ...prev.theme,
                shape: {
                    ...prev.theme.shape,
                    ...shape,
                },
            },
        }));
    }, []);

    // Apply a preset theme
    const applyPreset = useCallback((presetName: string) => {
        // Import dynamically to avoid circular dependency
        import('@/types/branding').then(({ BRAND_PRESETS }) => {
            const preset = BRAND_PRESETS[presetName];
            if (preset) {
                setBrand(prev => ({
                    ...prev,
                    theme: {
                        ...prev.theme,
                        ...preset,
                        colors: {
                            ...prev.theme.colors,
                            ...preset.colors,
                        },
                    },
                }));
            }
        });
    }, []);

    // Save brand to Firestore
    const saveBrand = useCallback(async () => {
        if (!firestore) return;

        try {
            await setDoc(doc(firestore, 'settings', 'brand'), {
                ...brand,
                updatedAt: serverTimestamp(),
            });
            setSavedBrand(brand);
        } catch (err) {
            console.error('Error saving brand config:', err);
            throw new Error('Failed to save brand settings');
        }
    }, [firestore, brand]);

    // Reset to defaults
    const resetToDefault = useCallback(async () => {
        setBrand(DEFAULT_BRAND_CONFIG);
        if (firestore) {
            await setDoc(doc(firestore, 'settings', 'brand'), {
                ...DEFAULT_BRAND_CONFIG,
                updatedAt: serverTimestamp(),
            });
            setSavedBrand(DEFAULT_BRAND_CONFIG);
        }
    }, [firestore]);

    const value = useMemo((): BrandContextValue => ({
        brand,
        isLoading,
        error,
        updateBrand,
        updateTheme,
        updateColors,
        updateTypography,
        updateShape,
        applyPreset,
        resetToDefault,
        isDirty,
        saveBrand,
    }), [brand, isLoading, error, updateBrand, updateTheme, updateColors, updateTypography, updateShape, applyPreset, resetToDefault, isDirty, saveBrand]);

    return (
        <BrandContext.Provider value={value}>
            {children}
        </BrandContext.Provider>
    );
}

/**
 * Hook to access brand configuration and update functions
 */
export function useBrand(): BrandContextValue {
    const context = useContext(BrandContext);

    if (context === undefined) {
        throw new Error('useBrand must be used within a BrandProvider');
    }

    return context;
}

/**
 * Hook to access just the brand values (no update functions)
 */
export function useBrandValues() {
    const { brand, isLoading } = useBrand();
    return { brand, isLoading };
}

/**
 * Hook to get custom terminology
 */
export function useTerminology() {
    const { brand } = useBrand();
    return brand.terminology;
}
