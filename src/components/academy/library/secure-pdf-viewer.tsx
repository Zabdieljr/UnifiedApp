'use client';

import { useState, useCallback, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, Minimize2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

// Set up PDF.js worker — use import.meta.url so webpack/turbopack bundles and
// serves the worker from the same origin, avoiding CDN failures and CSP issues.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
).toString();

interface SecurePdfViewerProps {
    url: string;
    title?: string;
    className?: string;
}

/**
 * Secure PDF Viewer Component
 * 
 * Renders PDFs on canvas to prevent easy downloading.
 * Features:
 * - Canvas-based rendering (no native PDF controls)
 * - Right-click disabled
 * - Text selection disabled
 * - Print blocking via CSS
 * - Minimalist, elegant UI inspired by Apple's design philosophy
 */
export function SecurePdfViewer({ url, title, className }: SecurePdfViewerProps) {
    const [numPages, setNumPages] = useState<number>(0);
    const [pageNumber, setPageNumber] = useState<number>(1);
    const [scale, setScale] = useState<number>(1.0);
    const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    // Use proxy URL to bypass CORS
    const proxyUrl = `/api/library/pdf-proxy?url=${encodeURIComponent(url)}`;

    const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
        setNumPages(numPages);
        setIsLoading(false);
        setError(null);
    }, []);

    const onDocumentLoadError = useCallback((error: Error) => {
        console.error('[SecurePdfViewer] Load error:', error);
        setError('Failed to load document. Please try again.');
        setIsLoading(false);
    }, []);

    const goToPrevPage = () => setPageNumber(prev => Math.max(1, prev - 1));
    const goToNextPage = () => setPageNumber(prev => Math.min(numPages, prev + 1));
    const zoomIn = () => setScale(prev => Math.min(2.5, prev + 0.25));
    const zoomOut = () => setScale(prev => Math.max(0.5, prev - 0.25));

    const toggleFullscreen = useCallback(() => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            setIsFullscreen(true);
        } else {
            document.exitFullscreen();
            setIsFullscreen(false);
        }
    }, []);

    // Handle fullscreen changes
    useEffect(() => {
        const handler = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handler);
        return () => document.removeEventListener('fullscreenchange', handler);
    }, []);

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') goToPrevPage();
            if (e.key === 'ArrowRight') goToNextPage();
            if (e.key === '+' || e.key === '=') zoomIn();
            if (e.key === '-') zoomOut();
            if (e.key === 'Escape' && isFullscreen) toggleFullscreen();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [numPages, isFullscreen, toggleFullscreen]);

    // Block right-click context menu
    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        return false;
    };

    return (
        <div
            className={cn(
                "relative flex flex-col bg-neutral-950 rounded-2xl overflow-hidden select-none",
                isFullscreen ? "fixed inset-0 z-50 rounded-none" : "h-[80vh]",
                className
            )}
            onContextMenu={handleContextMenu}
            style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
        >
            {/* Print Blocking Style */}
            <style jsx global>{`
                @media print {
                    body * {
                        visibility: hidden !important;
                    }
                }
            `}</style>

            {/* Transparent overlay to prevent drag */}
            <div className="absolute inset-0 z-10 pointer-events-none" />

            {/* Header Controls - Minimalist Design */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-20 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/80 to-transparent"
            >
                {title && (
                    <h2 className="text-white/90 font-medium text-lg truncate max-w-md">
                        {title}
                    </h2>
                )}
                <div className="flex items-center gap-1 ml-auto">
                    {/* Zoom Controls */}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={zoomOut}
                        disabled={scale <= 0.5}
                        className="text-white/70 hover:text-white hover:bg-white/10 rounded-full h-9 w-9"
                    >
                        <ZoomOut className="h-4 w-4" />
                    </Button>
                    <span className="text-white/60 text-sm min-w-[3rem] text-center font-mono">
                        {Math.round(scale * 100)}%
                    </span>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={zoomIn}
                        disabled={scale >= 2.5}
                        className="text-white/70 hover:text-white hover:bg-white/10 rounded-full h-9 w-9"
                    >
                        <ZoomIn className="h-4 w-4" />
                    </Button>

                    <div className="w-px h-5 bg-white/20 mx-2" />

                    {/* Fullscreen Toggle */}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleFullscreen}
                        className="text-white/70 hover:text-white hover:bg-white/10 rounded-full h-9 w-9"
                    >
                        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </Button>
                </div>
            </motion.div>

            {/* PDF Content Area */}
            <div className="flex-1 overflow-auto flex items-center justify-center relative z-0 py-8">
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-neutral-950">
                        <div className="flex flex-col items-center gap-4">
                            <Loader2 className="h-8 w-8 animate-spin text-white/50" />
                            <p className="text-white/50 text-sm">Loading document...</p>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="absolute inset-0 flex items-center justify-center bg-neutral-950">
                        <div className="text-center">
                            <p className="text-red-400 mb-4">{error}</p>
                            <Button variant="outline" onClick={() => window.location.reload()}>
                                Retry
                            </Button>
                        </div>
                    </div>
                )}

                <Document
                    file={proxyUrl}
                    onLoadSuccess={onDocumentLoadSuccess}
                    onLoadError={onDocumentLoadError}
                    loading=""
                    className="flex justify-center"
                >
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={pageNumber}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.2 }}
                        >
                            <Page
                                pageNumber={pageNumber}
                                scale={scale}
                                renderTextLayer={false}
                                renderAnnotationLayer={false}
                                className="shadow-2xl rounded-lg overflow-hidden"
                            />
                        </motion.div>
                    </AnimatePresence>
                </Document>
            </div>

            {/* Bottom Navigation - Floating Pill Design */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20"
            >
                <div className="flex items-center gap-2 bg-black/60 backdrop-blur-xl border border-white/10 rounded-full px-2 py-1.5 shadow-2xl">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={goToPrevPage}
                        disabled={pageNumber <= 1}
                        className="text-white/70 hover:text-white hover:bg-white/10 rounded-full h-8 w-8 disabled:opacity-30"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </Button>

                    <div className="flex items-center gap-1.5 px-3">
                        <span className="text-white font-medium text-sm">{pageNumber}</span>
                        <span className="text-white/40 text-sm">/</span>
                        <span className="text-white/60 text-sm">{numPages}</span>
                    </div>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={goToNextPage}
                        disabled={pageNumber >= numPages}
                        className="text-white/70 hover:text-white hover:bg-white/10 rounded-full h-8 w-8 disabled:opacity-30"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </motion.div>
        </div>
    );
}
