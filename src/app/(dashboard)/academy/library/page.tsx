'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Search,
    Loader2,
    BookOpen,
    Sparkles,
    FolderOpen,
    Plus,
    Library,
    Clapperboard,
    Globe
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { LibraryDocument, LIBRARY_CATEGORIES } from '@/types/library';
import { getLibraryDocuments } from '@/app/actions/library-actions';
import { useToast } from '@/hooks/use-toast';
import { usePermissions } from '@/hooks/use-permissions';
import { DocumentCard } from '@/components/academy/library/document-card';

export default function LibraryPage() {
    const [documents, setDocuments] = useState<LibraryDocument[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [languageFilter, setLanguageFilter] = useState('all');
    const [activeTab, setActiveTab] = useState('all');
    const { toast } = useToast();
    const { hasPermission } = usePermissions();

    const canManageLibrary = hasPermission('Academy', 'edit');

    useEffect(() => {
        fetchDocuments();
    }, []);

    const fetchDocuments = async () => {
        setLoading(true);
        try {
            const data = await getLibraryDocuments();
            setDocuments(data);
        } catch (error) {
            console.error('[LibraryPage] Error:', error);
            toast({
                title: "Error",
                description: "Failed to load documents.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    // Filter documents based on search, category, language, and tab
    const filteredDocuments = documents.filter(doc => {
        const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            doc.description?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = categoryFilter === 'all' || doc.category === categoryFilter;
        const matchesLanguage = languageFilter === 'all' || doc.language === languageFilter;
        // Tab filtering - for now all are "free", but can extend later
        const matchesTab = activeTab === 'all' ||
            (activeTab === 'guides' && doc.category === 'Guides') ||
            (activeTab === 'research' && doc.category === 'Research');
        return matchesSearch && matchesCategory && matchesLanguage && matchesTab;
    });

    // Extract unique categories and languages from documents
    const availableCategories = ['all', ...new Set(documents.map(d => d.category).filter(Boolean))] as string[];
    const availableLanguages = ['all', ...new Set(documents.map(d => d.language).filter(Boolean))] as string[];

    return (
        <div className="min-h-screen bg-transparent p-6 space-y-8">
            {/* Hero Section - Matching Academy Style */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/10 p-8 md:p-12 mb-8"
            >
                <div className="relative z-10 max-w-2xl space-y-4">
                    <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                        <Library className="mr-2 h-3.5 w-3.5" />
                        Document Library
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70">
                        Your Digital Bookshelf.
                    </h1>
                    <p className="text-lg text-muted-foreground leading-relaxed">
                        Browse our curated collection of guides, research papers, and resources. All free, all designed to elevate your knowledge.
                    </p>
                    <div className="flex flex-wrap gap-4 pt-4">
                        <Button size="lg" className="rounded-full px-8 shadow-lg shadow-primary/20">
                            <Sparkles className="w-4 h-4 mr-2" />
                            Browse Collection
                        </Button>
                        <Link href="/academy">
                            <Button variant="outline" size="lg" className="rounded-full px-8">
                                <BookOpen className="w-4 h-4 mr-2" />
                                Back to Academy
                            </Button>
                        </Link>

                        {/* Only show Studio button if user has permission */}
                        {canManageLibrary && (
                            <Link href="/academy/library/studio">
                                <Button variant="outline" size="lg" className="rounded-full px-8 gap-2 border-primary/50 text-primary hover:bg-primary/10">
                                    <Clapperboard className="w-4 h-4" />
                                    Document Studio
                                </Button>
                            </Link>
                        )}
                    </div>
                </div>
                {/* Decorative pulsing gradient */}
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse" />
            </motion.div>

            {/* Controls - Matching Academy Style */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between sticky top-0 py-4 bg-background/80 backdrop-blur-lg z-20 -mx-6 px-6 border-b border-border/40">
                <Tabs defaultValue="all" className="w-full md:w-auto" onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-3 md:w-[400px]">
                        <TabsTrigger value="all">All Documents</TabsTrigger>
                        <TabsTrigger value="guides">Guides</TabsTrigger>
                        <TabsTrigger value="research">Research</TabsTrigger>
                    </TabsList>
                </Tabs>

                <div className="relative w-full md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search documents..."
                        className="pl-9 bg-secondary/50 border-transparent focus:border-primary/50 transition-all rounded-full"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Category Filter */}
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-full md:w-[160px] rounded-full bg-secondary/50 border-transparent">
                        <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {LIBRARY_CATEGORIES.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {/* Language Filter */}
                <Select value={languageFilter} onValueChange={setLanguageFilter}>
                    <SelectTrigger className="w-full md:w-[160px] rounded-full bg-secondary/50 border-transparent">
                        <div className="flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5" />
                            <SelectValue placeholder="Language" />
                        </div>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Languages</SelectItem>
                        {availableLanguages.filter(l => l !== 'all').map(lang => (
                            <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Document Grid */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                </div>
            ) : documents.length === 0 ? (
                <div className="text-center py-20 border rounded-xl border-dashed">
                    <FolderOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">No Documents Yet</h3>
                    <p className="text-muted-foreground mb-6">
                        The library is currently empty. Add your first document to get started.
                    </p>
                    {canManageLibrary && (
                        <Link href="/academy/library/studio">
                            <Button>
                                <Plus className="w-4 h-4 mr-2" />
                                Add First Document
                            </Button>
                        </Link>
                    )}
                </div>
            ) : filteredDocuments.length === 0 ? (
                <div className="text-center py-20 border rounded-xl border-dashed">
                    <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">No Results Found</h3>
                    <p className="text-muted-foreground mb-6">
                        No documents match your current filters. Try adjusting your search.
                    </p>
                    <Button variant="outline" onClick={() => { setSearchQuery(''); setCategoryFilter('all'); setActiveTab('all'); }}>
                        Clear Filters
                    </Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-20">
                    {filteredDocuments.map((doc, index) => (
                        <motion.div
                            key={doc.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <DocumentCard document={doc} priority={index < 4} />
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
}
