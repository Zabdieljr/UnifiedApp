'use client';

/**
 * Legal Document Viewer
 *
 * Dynamic route that renders any active disclaimer by its slug.
 * Links: /legal/terms, /legal/privacy, /legal/provider
 *
 * Maps URL params to disclaimer slugs:
 *   - terms   -> platform-tos
 *   - privacy -> privacy-policy
 *   - provider -> provider-liability
 */

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getDisclaimerBySlugAction } from '@/app/actions/disclaimer-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Loader2 } from 'lucide-react';
import { marked } from 'marked';

// Map URL slugs to Firestore disclaimer slugs
const SLUG_MAP: Record<string, string> = {
    terms: 'platform-tos',
    privacy: 'privacy-policy',
    provider: 'provider-liability',
    purchase: 'purchase-agreement',
};

export default function LegalDocumentPage() {
    const params = useParams();
    const urlSlug = params?.slug as string;
    const disclaimerSlug = SLUG_MAP[urlSlug] || urlSlug;

    const [document, setDocument] = useState<{
        publicTitle: string;
        content: string;
        version: number;
        updatedAt: Date;
    } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const result = await getDisclaimerBySlugAction(disclaimerSlug);
                if (result.disclaimer) {
                    setDocument({
                        publicTitle: result.disclaimer.publicTitle,
                        content: result.disclaimer.content,
                        version: result.disclaimer.version,
                        updatedAt: result.disclaimer.updatedAt,
                    });
                } else {
                    setNotFound(true);
                }
            } catch {
                setNotFound(true);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [disclaimerSlug]);

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (notFound || !document) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4">
                <FileText className="h-16 w-16 text-muted-foreground" />
                <h1 className="text-2xl font-bold">Document Not Found</h1>
                <p className="text-muted-foreground">This legal document has not been published yet.</p>
                <Button asChild variant="outline">
                    <Link href="/">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Home
                    </Link>
                </Button>
            </div>
        );
    }

    const contentHtml = marked.parse(document.content, { async: false }) as string;

    return (
        <div className="min-h-screen bg-background py-12 px-4">
            <div className="max-w-3xl mx-auto">
                <Button asChild variant="ghost" className="mb-6">
                    <Link href="/">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Link>
                </Button>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl">{document.publicTitle}</CardTitle>
                        <p className="text-xs text-muted-foreground">
                            Version {document.version} • Last updated {new Date(document.updatedAt).toLocaleDateString()}
                        </p>
                    </CardHeader>
                    <CardContent>
                        <div
                            className="prose prose-sm dark:prose-invert max-w-none"
                            dangerouslySetInnerHTML={{ __html: contentHtml }}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
