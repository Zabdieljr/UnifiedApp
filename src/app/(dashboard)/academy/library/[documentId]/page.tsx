'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { SecurePdfViewer } from '@/components/academy/library/secure-pdf-viewer';
import { getLibraryDocument, checkDocumentAccess, getLibraryDocumentFileUrl } from '@/app/actions/library-actions';
import { LibraryDocument, getGradientPreset } from '@/types/library';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
    ArrowLeft,
    Loader2,
    FileX,
    BookOpen,
    Clock,
    FileText,
    Calendar,
    User,
    Eye,
    Sparkles,
    ChevronRight,
    X,
    Lock,
    DollarSign,
    Share2,
    Pencil
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useFirebase } from '@/firebase/provider';
import { useRole } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { ParticlesEffect, WavesEffect, AuroraEffect, SpotlightEffect } from '@/components/academy/library/effects';
import { getIdTokenOrThrow } from '@/firebase/id-token';

/**
 * Document Landing Page - Premium Design
 * 
 * Features:
 * - Dynamic gradient backgrounds from presets
 * - Access control with pricing display
 * - Animated effects (future phases)
 * - Full-screen viewer modal
 */
export default function DocumentLandingPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useFirebase();
    const { userRole } = useRole();
    const { toast } = useToast();

    const handleShare = async () => {
        await navigator.clipboard.writeText(window.location.href);
        toast({ title: 'Link copied!', description: 'Share link copied to clipboard.' });
    };
    const documentId = params.documentId as string;

    const [document, setDocument] = useState<LibraryDocument | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [isOpening, setIsOpening] = useState(false);
    const [hasAccess, setHasAccess] = useState(false);
    const [accessReason, setAccessReason] = useState<string>('');

    useEffect(() => {
        const fetchDocument = async () => {
            try {
                const doc = await getLibraryDocument(documentId);
                if (!doc) {
                    setError('Document not found');
                } else {
                    setDocument(doc);

                    // Check access
                    if (user) {
                        const access = await checkDocumentAccess(await getIdTokenOrThrow(), documentId);
                        setHasAccess(access.hasAccess);
                        setAccessReason(access.reason || '');
                    }
                }
            } catch (err) {
                console.error('[DocumentLanding] Error:', err);
                setError('Failed to load document');
            } finally {
                setLoading(false);
            }
        };

        if (documentId) {
            fetchDocument();
        }
    }, [documentId, user, userRole]);

    // The file link is fetched only when reading starts: the server checks access and returns a
    // short-lived signed link (listings never include it).
    const openViewer = async () => {
        if (fileUrl) {
            setIsViewerOpen(true);
            return;
        }
        setIsOpening(true);
        try {
            const result = await getLibraryDocumentFileUrl(await getIdTokenOrThrow(), documentId);
            if ('error' in result) {
                toast({ variant: 'destructive', title: 'Cannot open document', description: result.error });
                return;
            }
            setFileUrl(result.url);
            setIsViewerOpen(true);
        } catch (err) {
            console.error('[DocumentLanding] Error opening document:', err);
            toast({ variant: 'destructive', title: 'Cannot open document', description: 'Please try again.' });
        } finally {
            setIsOpening(false);
        }
    };

    // Get gradient style from preset or custom
    const getGradientStyle = () => {
        if (!document) return {};

        if (document.heroStyle === 'image' && document.heroImageUrl) {
            // Updated to 'center top' to prioritize faces/heads in the image
            return { backgroundImage: `url(${document.heroImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center top' };
        }

        // Use gradient preset - use helper function for proper typing
        const preset = getGradientPreset(document.gradientPreset);
        return {
            background: `linear-gradient(135deg, ${preset.from}, ${preset.via}, ${preset.to})`
        };
    };

    const getCategoryIcon = (category?: string) => {
        const icons: Record<string, string> = {
            'Guides': '📖', 'Research': '🔬', 'Manuals': '📋', 'Templates': '📄',
            'Reports': '📊', 'Courses': '🎓', 'Ebooks': '📚', 'Other': '📁',
        };
        return icons[category || 'Other'] || '📄';
    };

    const formatFileSize = (bytes?: number) => {
        if (!bytes) return null;
        const mb = bytes / (1024 * 1024);
        return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
    };

    const formatPrice = (priceInCents?: number) => {
        if (!priceInCents) return 'Free';
        return `$${(priceInCents / 100).toFixed(2)}`;
    };

    const getAccessBadge = () => {
        if (!document) return null;

        switch (document.accessType) {
            case 'free':
                return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">🆓 Free</Badge>;
            case 'paid':
                return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">💰 {formatPrice(document.price)}</Badge>;
            case 'subscription':
                return <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">🔄 Subscription</Badge>;
            case 'role':
                return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">🔐 Members Only</Badge>;
            case 'external':
                return <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">🛒 External Purchase</Badge>;
            default:
                return null;
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center gap-4"
                >
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                    <p className="text-muted-foreground">Loading document...</p>
                </motion.div>
            </div>
        );
    }

    if (error || !document) {
        return (
            <div className="min-h-screen flex items-center justify-center p-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center space-y-6 max-w-md"
                >
                    <div className="w-20 h-20 mx-auto rounded-3xl bg-destructive/10 flex items-center justify-center">
                        <FileX className="h-10 w-10 text-destructive" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold mb-2">{error || 'Document not found'}</h2>
                        <p className="text-muted-foreground">
                            The document you're looking for doesn't exist or has been removed.
                        </p>
                    </div>
                    <Link href="/academy/library">
                        <Button variant="outline" className="rounded-full gap-2 px-6">
                            <ArrowLeft className="w-4 h-4" />
                            Back to Library
                        </Button>
                    </Link>
                </motion.div>
            </div>
        );
    }

    return (
        <>
            <div className="min-h-screen">
                {/* Hero Section */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="relative overflow-hidden"
                    style={getGradientStyle()}
                >
                    {/* Dark overlay */}
                    <div className="absolute inset-0 bg-black/40" />

                    {/* Hero Effect */}
                    {document.heroEffect === 'particles' && <ParticlesEffect />}
                    {document.heroEffect === 'waves' && <WavesEffect />}
                    {document.heroEffect === 'aurora' && <AuroraEffect />}
                    {document.heroEffect === 'spotlight' && <SpotlightEffect />}

                    {/* Fallback animated orbs (when no effect selected) */}
                    {(!document.heroEffect || document.heroEffect === 'none') && (
                        <div className="absolute inset-0 overflow-hidden pointer-events-none">
                            <div className="absolute top-1/4 -left-20 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse" />
                            <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-white/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                        </div>
                    )}

                    {/* Content */}
                    <div className="relative z-10 px-6 py-12 md:py-24 max-w-4xl mx-auto text-white min-h-[60vh] md:min-h-0 flex flex-col justify-center">
                        {/* Back Button */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="mb-8"
                        >
                            <Link href="/academy/library">
                                <Button variant="ghost" className="rounded-full gap-2 text-white/80 hover:text-white hover:bg-white/10">
                                    <ArrowLeft className="w-4 h-4" />
                                    Back to Library
                                </Button>
                            </Link>
                            {/* Edit button for admins */}
                            {(userRole === 'Admin' || userRole === 'Moderator') && (
                                <Link href={`/academy/library/studio/edit/${documentId}`} className="ml-2">
                                    <Button variant="ghost" className="rounded-full gap-2 text-white/80 hover:text-white hover:bg-white/10">
                                        <Pencil className="w-4 h-4" />
                                        Edit
                                    </Button>
                                </Link>
                            )}
                        </motion.div>

                        {/* Badges */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="mb-6 flex flex-wrap gap-2"
                        >
                            <Badge className="bg-white/20 text-white border-white/20 backdrop-blur-sm px-4 py-1.5">
                                <span className="mr-2">{getCategoryIcon(document.category)}</span>
                                {document.category || 'Document'}
                            </Badge>
                            {getAccessBadge()}
                        </motion.div>

                        {/* Title */}
                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="text-4xl md:text-6xl font-bold tracking-tight mb-4"
                        >
                            {document.title}
                        </motion.h1>

                        {/* Tagline */}
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="text-xl md:text-2xl text-white/80 max-w-2xl mb-8"
                        >
                            {document.tagline || document.description || 'Explore this valuable resource from our library.'}
                        </motion.p>

                        {/* CTA Buttons */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 }}
                            className="flex flex-wrap gap-4"
                        >
                            {hasAccess || document.accessType === 'free' ? (
                                <Button
                                    size="lg"
                                    onClick={openViewer}
                                    disabled={isOpening}
                                    className="rounded-full px-8 h-14 text-lg bg-white text-black hover:bg-white/90 shadow-2xl gap-2"
                                >
                                    <BookOpen className="w-5 h-5" />
                                    Start Reading
                                    <ChevronRight className="w-5 h-5" />
                                </Button>
                            ) : document.accessType === 'paid' ? (
                                <Button
                                    size="lg"
                                    className="rounded-full px-8 h-14 text-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-2xl gap-2"
                                >
                                    <DollarSign className="w-5 h-5" />
                                    Purchase for {formatPrice(document.price)}
                                </Button>
                            ) : document.accessType === 'external' ? (
                                <Button
                                    size="lg"
                                    className="rounded-full px-8 h-14 text-lg bg-white/20 text-white backdrop-blur-sm gap-2"
                                    disabled
                                >
                                    <Lock className="w-5 h-5" />
                                    Available to external buyers
                                </Button>
                            ) : (
                                <Button
                                    size="lg"
                                    className="rounded-full px-8 h-14 text-lg bg-white/20 text-white backdrop-blur-sm gap-2"
                                    disabled
                                >
                                    <Lock className="w-5 h-5" />
                                    {accessReason || 'Access Restricted'}
                                </Button>
                            )}
                            <Button
                                size="lg"
                                onClick={handleShare}
                                className="rounded-full px-6 h-14 text-lg bg-transparent border border-white/30 text-white hover:bg-white/10 gap-2"
                            >
                                <Share2 className="w-5 h-5" />
                                Share
                            </Button>
                        </motion.div>
                    </div>
                </motion.div>

                {/* Details Section */}
                <div className="px-6 py-12 max-w-4xl mx-auto space-y-12">
                    {/* Quick Stats */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="grid grid-cols-2 md:grid-cols-4 gap-4"
                    >
                        {document.pageCount && document.pageCount > 0 && (
                            <Card className="p-4 text-center bg-card/50 border-border/50">
                                <FileText className="w-5 h-5 mx-auto mb-2 text-primary" />
                                <div className="text-2xl font-bold">{document.pageCount}</div>
                                <div className="text-xs text-muted-foreground">Pages</div>
                            </Card>
                        )}
                        {document.readingTime && document.readingTime > 0 && (
                            <Card className="p-4 text-center bg-card/50 border-border/50">
                                <Clock className="w-5 h-5 mx-auto mb-2 text-primary" />
                                <div className="text-2xl font-bold">{document.readingTime}</div>
                                <div className="text-xs text-muted-foreground">Min Read</div>
                            </Card>
                        )}
                        {formatFileSize(document.fileSize) && (
                            <Card className="p-4 text-center bg-card/50 border-border/50">
                                <FileText className="w-5 h-5 mx-auto mb-2 text-primary" />
                                <div className="text-2xl font-bold">{formatFileSize(document.fileSize)}</div>
                                <div className="text-xs text-muted-foreground">Size</div>
                            </Card>
                        )}
                        <Card className="p-4 text-center bg-card/50 border-border/50">
                            <Eye className="w-5 h-5 mx-auto mb-2 text-primary" />
                            <div className="text-2xl font-bold">{document.viewCount || 0}</div>
                            <div className="text-xs text-muted-foreground">Views</div>
                        </Card>
                    </motion.div>

                    {/* Extended Description */}
                    {document.longDescription && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.6 }}
                            className="space-y-4"
                        >
                            <h2 className="text-2xl font-bold">About This Document</h2>
                            <p className="text-muted-foreground leading-relaxed text-lg">
                                {document.longDescription}
                            </p>
                        </motion.div>
                    )}

                    {/* Highlights */}
                    {document.highlights && document.highlights.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.7 }}
                            className="space-y-4"
                        >
                            <h2 className="text-2xl font-bold">What You'll Learn</h2>
                            <div className="grid gap-3">
                                {document.highlights.map((highlight, index) => (
                                    <div key={index} className="flex items-start gap-3">
                                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                                            <Sparkles className="w-3 h-3 text-primary" />
                                        </div>
                                        <span className="text-muted-foreground">{highlight}</span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Metadata Footer */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8 }}
                        className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground pt-8 border-t"
                    >
                        {document.author && (
                            <div className="flex items-center gap-2">
                                <User className="w-4 h-4" />
                                <span>{document.author}</span>
                            </div>
                        )}
                        {document.createdAt && (
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4" />
                                <span>Added {formatDistanceToNow(new Date(document.createdAt), { addSuffix: true })}</span>
                            </div>
                        )}
                    </motion.div>

                    {/* Bottom CTA */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.9 }}
                        className="text-center py-8"
                    >
                        {(hasAccess || document.accessType === 'free') && (
                            <Button
                                size="lg"
                                onClick={openViewer}
                                disabled={isOpening}
                                className="rounded-full px-12 h-14 text-lg shadow-lg shadow-primary/20 gap-2"
                            >
                                <BookOpen className="w-5 h-5" />
                                Start Reading
                            </Button>
                        )}
                    </motion.div>
                </div>
            </div>

            {/* Full-Screen PDF Viewer Modal */}
            <AnimatePresence>
                {isViewerOpen && fileUrl && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black"
                    >
                        {/* Close Button - Fixed Top Left */}
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="fixed top-4 left-4 z-[100]"
                        >
                            <Button
                                variant="ghost"
                                onClick={() => setIsViewerOpen(false)}
                                className="rounded-full bg-white/20 hover:bg-white/30 text-white h-12 px-5 gap-2 backdrop-blur-sm border border-white/10"
                            >
                                <X className="w-5 h-5" />
                                <span className="font-medium">Close</span>
                            </Button>
                        </motion.div>

                        <SecurePdfViewer
                            url={fileUrl}
                            title={document.title}
                            className="h-screen rounded-none"
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
