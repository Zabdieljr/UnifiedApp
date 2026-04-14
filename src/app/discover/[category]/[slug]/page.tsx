import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { adminDb } from '@/firebase/admin';
import { VideoPlayer } from '@/components/discover/video-player';
import { AIMediaPlaceholder } from '@/components/discover/ai-media-placeholder';
import { SocialShare } from '@/components/discover/social-share';
import { CategoryCard } from '@/components/discover/category-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Calendar, Tag, Bot } from 'lucide-react';
import { format } from 'date-fns';
import { DiscoverViewLogger } from './DiscoverViewLogger';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PageProps {
    params: { category: string; slug: string };
}

// ─── Data helpers ──────────────────────────────────────────────────────────────

async function getContentBySlug(category: string, slug: string) {
    // slug is the Firestore document ID
    try {
        const doc = await adminDb.collection('discover_content').doc(slug).get();
        if (!doc.exists) return null;
        const d = doc.data()!;
        if (d.status !== 'published') return null;
        if (d.category !== category) return null;
        return {
            id: doc.id,
            title:        d.title         ?? '',
            description:  d.description   ?? '',
            category:     d.category      ?? category,
            type:         d.type          ?? 'article',
            mediaURL:     d.mediaURL      ?? '',
            thumbnailURL: d.thumbnailURL  ?? '',
            tags:         (d.tags         ?? []) as string[],
            publishedAt:  d.publishedAt?.toDate?.()?.toISOString() ?? null,
        };
    } catch {
        return null;
    }
}

// ─── OpenGraph Metadata ───────────────────────────────────────────────────────

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const content = await getContentBySlug(params.category, params.slug);

    const title       = content?.title       ?? 'Discover';
    const description = content?.description ?? 'Explore content on the Discover Hub.';
    const imageUrl    = content?.thumbnailURL ?? undefined;

    const pageUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/discover/${params.category}/${params.slug}`;

    return {
        title: `${title} | Discover Hub`,
        description,
        openGraph: {
            title,
            description,
            url: pageUrl,
            type: 'article',
            images: imageUrl ? [{ url: imageUrl, width: 1200, height: 630, alt: title }] : [],
        },
        twitter: {
            card: imageUrl ? 'summary_large_image' : 'summary',
            title,
            description,
            images: imageUrl ? [imageUrl] : [],
        },
    };
}

// ─── Static params (optional — only for known slugs) ─────────────────────────

// Keeping this empty means fully dynamic on every request (fine for a CMS).
export async function generateStaticParams() {
    return [];
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ContentSlugPage({ params }: PageProps) {
    const content = await getContentBySlug(params.category, params.slug);

    if (!content) notFound();

    const pageUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/discover/${params.category}/${params.slug}`;

    return (
        <div className="min-h-screen bg-black text-white">
            <DiscoverViewLogger
                contentId={content.id}
                category={content.category}
                type={content.type}
                title={content.title}
            />
            <div className="max-w-3xl mx-auto px-6 md:px-10 py-12">
                {/* Back link */}
                <Link
                    href={`/discover/${params.category}`}
                    className="inline-flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors mb-8"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to {params.category}
                </Link>

                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-2 mb-4 flex-wrap">
                        <Badge className="bg-white/8 text-white/50 border-white/10 text-[10px] capitalize">
                            {content.type}
                        </Badge>
                        <Badge className="bg-white/8 text-white/50 border-white/10 text-[10px] capitalize">
                            {content.category}
                        </Badge>
                        {content.publishedAt && (
                            <span className="flex items-center gap-1 text-[10px] text-white/30">
                                <Calendar className="h-3 w-3" />
                                {format(new Date(content.publishedAt), 'MMMM d, yyyy')}
                            </span>
                        )}
                    </div>

                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 leading-snug">
                        {content.title}
                    </h1>

                    <p className="text-base text-white/50 leading-relaxed mb-4">
                        {content.description}
                    </p>

                    {/* Share */}
                    <SocialShare url={pageUrl} title={content.title} />
                </div>

                {/* Media */}
                <div className="mb-10 rounded-2xl overflow-hidden">
                    {content.mediaURL && (content.type === 'video' || content.type === 'podcast') ? (
                        <VideoPlayer
                            src={content.mediaURL}
                            poster={content.thumbnailURL || undefined}
                            title={content.title}
                            className="w-full"
                        />
                    ) : content.thumbnailURL ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                            src={content.thumbnailURL}
                            alt={content.title}
                            className="w-full rounded-2xl object-cover max-h-[480px]"
                        />
                    ) : (
                        <AIMediaPlaceholder
                            type={content.type === 'image' ? 'image' : content.type === 'video' ? 'video' : content.type === 'podcast' ? 'podcast' : 'generic'}
                            label={content.title}
                            aspect="aspect-video"
                        />
                    )}
                </div>

                {/* Tags */}
                {content.tags.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap mb-10">
                        <Tag className="h-3.5 w-3.5 text-white/30" />
                        {content.tags.map(tag => (
                            <span
                                key={tag}
                                className="text-[10px] px-2.5 py-1 rounded-full border border-white/10 text-white/40 bg-white/[0.04] capitalize"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                )}

                {/* CTA */}
                <div className="border border-white/[0.07] rounded-2xl p-8 text-center bg-white/[0.02]">
                    <p className="text-sm font-semibold mb-2">Want to access the full platform?</p>
                    <p className="text-xs text-white/40 mb-6">Sign in to unlock all content, live rooms, expert consultations, and AI tools.</p>
                    <Button asChild className="rounded-full bg-white text-black hover:bg-white/90 px-8">
                        <Link href="/">Get Access</Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}
