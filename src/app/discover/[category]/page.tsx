import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { adminDb } from '@/firebase/admin';
import { ArrowLeft } from 'lucide-react';
import { CategoryGrid } from './CategoryGrid';

// ─── Allowed categories ───────────────────────────────────────────────────────

const VALID_CATEGORIES = ['community', 'academy', 'experts', 'ai', 'core'] as const;
type ValidCategory = typeof VALID_CATEGORIES[number];

const CATEGORY_META: Record<ValidCategory, { label: string; description: string }> = {
    community: { label: 'The Community',  description: 'Live rooms, messaging, topics, and the member network.' },
    academy:   { label: 'The Academy',    description: 'Expert-curated courses, media libraries, and creator tools.' },
    experts:   { label: 'The Experts',    description: 'One-on-one consultations and expert advisor sessions.' },
    ai:        { label: 'The AI Edge',    description: 'AI consultant, moon phase planner, pest identification, and smart summaries.' },
    core:      { label: 'The Core',       description: 'Shop, subscriptions, credits, and account management.' },
};

// ─── Metadata ─────────────────────────────────────────────────────────────────

interface Props { params: { category: string } }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const cat = params.category as ValidCategory;
    const meta = CATEGORY_META[cat];
    if (!meta) return { title: 'Discover Hub' };
    return {
        title: `${meta.label} | Discover Hub`,
        description: meta.description,
        openGraph: {
            title: `${meta.label} | Discover Hub`,
            description: meta.description,
            type: 'website',
        },
    };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function CategoryPage({ params }: Props) {
    const cat = params.category as ValidCategory;
    if (!VALID_CATEGORIES.includes(cat)) notFound();

    const meta = CATEGORY_META[cat];

    // Fetch published content for this category
    let items: Array<{
        id: string; title: string; description: string;
        type: string; thumbnailURL?: string; publishedAt?: string;
    }> = [];

    try {
        const snap = await adminDb
            .collection('discover_content')
            .where('status', '==', 'published')
            .where('category', '==', cat)
            .orderBy('publishedAt', 'desc')
            .limit(24)
            .get();

        items = snap.docs.map(doc => {
            const d = doc.data();
            return {
                id:           doc.id,
                title:        d.title        ?? '',
                description:  d.description  ?? '',
                type:         d.type         ?? 'article',
                thumbnailURL: d.thumbnailURL ?? undefined,
                publishedAt:  d.publishedAt?.toDate?.()?.toISOString() ?? undefined,
            };
        });
    } catch {
        // No index yet — show empty state
    }

    return (
        <div className="min-h-screen bg-black text-white">
            <div className="max-w-6xl mx-auto px-6 md:px-10 py-12">
                {/* Back */}
                <Link
                    href="/discover"
                    className="inline-flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors mb-10"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    All Categories
                </Link>

                {/* Header */}
                <div className="mb-12">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/25 mb-3">
                        {cat}
                    </p>
                    <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">{meta.label}</h1>
                    <p className="text-base text-white/45 max-w-xl leading-relaxed">{meta.description}</p>
                </div>

                {/* Grid with search/filter */}
                <CategoryGrid items={items} category={cat} />
            </div>
        </div>
    );
}
