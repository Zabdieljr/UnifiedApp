'use client';

import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { getLibraryDocuments } from '@/app/actions/library-actions';
import { lookupEmailsAction, airdropAccessAction, FoundUser } from '@/lib/firebase/access';
import { CSVUploader } from '@/components/admin/access/CSVUploader';
import { AccessPreviewTable } from '@/components/admin/access/AccessPreviewTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Loader2, KeyRound, Zap, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type Step = 'select' | 'upload' | 'preview' | 'done';

export default function AccessOpsPage() {
    const { user } = useUser();
    const { toast } = useToast();

    const [documents, setDocuments] = useState<any[]>([]);
    const [selectedDocId, setSelectedDocId] = useState('');
    const [selectedDocTitle, setSelectedDocTitle] = useState('');

    const [emails, setEmails] = useState<string[]>([]);
    const [found, setFound] = useState<FoundUser[]>([]);
    const [notFound, setNotFound] = useState<string[]>([]);

    const [isLooking, setIsLooking] = useState(false);
    const [isAirdropping, setIsAirdropping] = useState(false);
    const [grantedCount, setGrantedCount] = useState(0);

    const step: Step =
        grantedCount > 0 ? 'done' :
        found.length > 0 || notFound.length > 0 ? 'preview' :
        emails.length > 0 ? 'upload' :
        selectedDocId ? 'upload' : 'select';

    // Load library documents
    useEffect(() => {
        getLibraryDocuments().then(setDocuments).catch(console.error);
    }, []);

    const handleDocSelect = (docId: string) => {
        const doc = documents.find(d => d.id === docId);
        setSelectedDocId(docId);
        setSelectedDocTitle(doc?.title ?? '');
        setEmails([]);
        setFound([]);
        setNotFound([]);
        setGrantedCount(0);
    };

    const handleEmailsParsed = useCallback(async (parsed: string[]) => {
        setEmails(parsed);
        setFound([]);
        setNotFound([]);
        setGrantedCount(0);

        if (parsed.length === 0) return;
        if (!user) return;

        setIsLooking(true);
        try {
            const idToken = await user.getIdToken();
            const result = await lookupEmailsAction(idToken, parsed);
            if ('error' in result) {
                toast({ title: 'Lookup failed', description: result.error, variant: 'destructive' });
                return;
            }
            setFound(result.found);
            setNotFound(result.notFound);
        } catch (e: any) {
            toast({ title: 'Error', description: e.message, variant: 'destructive' });
        } finally {
            setIsLooking(false);
        }
    }, [user, toast]);

    const handleAirdrop = async () => {
        if (!user || !selectedDocId || found.length === 0) return;

        setIsAirdropping(true);
        try {
            const idToken = await user.getIdToken();
            const result = await airdropAccessAction(
                idToken,
                selectedDocId,
                selectedDocTitle,
                found.map(u => u.uid)
            );
            if ('error' in result) {
                toast({ title: 'Airdrop failed', description: result.error, variant: 'destructive' });
                return;
            }
            setGrantedCount(result.granted);
            toast({ title: 'Airdrop complete', description: `${result.granted} users now have access.` });
        } catch (e: any) {
            toast({ title: 'Error', description: e.message, variant: 'destructive' });
        } finally {
            setIsAirdropping(false);
        }
    };

    const reset = () => {
        setSelectedDocId('');
        setSelectedDocTitle('');
        setEmails([]);
        setFound([]);
        setNotFound([]);
        setGrantedCount(0);
    };

    return (
        <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <KeyRound className="h-5 w-5 text-primary" />
                </div>
                <div>
                    <h1 className="text-xl font-bold">Magic Drop</h1>
                    <p className="text-sm text-muted-foreground">Grant library access to buyers from your external shop</p>
                </div>
            </div>

            {/* Step 1 — Select document */}
            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base">1. Target Document</CardTitle>
                        {selectedDocId && (
                            <Badge variant="secondary" className="bg-green-500/10 text-green-600">Selected</Badge>
                        )}
                    </div>
                    <CardDescription>Choose which library document to unlock for buyers.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Select value={selectedDocId} onValueChange={handleDocSelect} disabled={isAirdropping || grantedCount > 0}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a document…" />
                        </SelectTrigger>
                        <SelectContent>
                            {documents.map(doc => (
                                <SelectItem key={doc.id} value={doc.id}>
                                    {doc.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </CardContent>
            </Card>

            {/* Step 2 — Upload CSV */}
            <AnimatePresence>
                {selectedDocId && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 12 }}
                    >
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-base">2. Drop Buyer List</CardTitle>
                                    {emails.length > 0 && (
                                        <Badge variant="secondary">{emails.length} emails</Badge>
                                    )}
                                </div>
                                <CardDescription>
                                    Export buyers from your shop as CSV. We'll match them to app accounts instantly.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <CSVUploader onParsed={handleEmailsParsed} disabled={isAirdropping || grantedCount > 0} />
                                {isLooking && (
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Looking up {emails.length} emails…
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Step 3 — Preview */}
            <AnimatePresence>
                {(found.length > 0 || notFound.length > 0) && !isLooking && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 12 }}
                        className="space-y-4"
                    >
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base">3. Preview & Execute</CardTitle>
                                <CardDescription>
                                    Review the split before writing to the database. Only app users receive access immediately.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <AccessPreviewTable found={found} notFound={notFound} />

                                {grantedCount === 0 ? (
                                    <Button
                                        onClick={handleAirdrop}
                                        disabled={isAirdropping || found.length === 0}
                                        className="w-full gap-2"
                                    >
                                        {isAirdropping ? (
                                            <><Loader2 className="h-4 w-4 animate-spin" /> Airdropping…</>
                                        ) : (
                                            <><Zap className="h-4 w-4" /> Execute Airdrop ({found.length} users)</>
                                        )}
                                    </Button>
                                ) : (
                                    <div className="flex items-center justify-between rounded-xl bg-green-500/10 border border-green-500/20 px-4 py-3">
                                        <div className="flex items-center gap-2 text-green-600">
                                            <CheckCircle2 className="h-5 w-5" />
                                            <span className="font-medium text-sm">
                                                {grantedCount} users granted access to "{selectedDocTitle}"
                                            </span>
                                        </div>
                                        <Button variant="outline" size="sm" onClick={reset}>
                                            New Airdrop
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
