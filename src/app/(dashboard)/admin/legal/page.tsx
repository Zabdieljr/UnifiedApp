'use client';

/**
 * Admin Legal Studio — Disclaimer Management
 *
 * Route: /admin/legal
 * Role: Admin only
 *
 * Features:
 * - List all disclaimers (active + inactive)
 * - Create new disclaimers from templates or scratch
 * - Edit disclaimer content (markdown)
 * - Publish new versions (triggers re-consent)
 * - Toggle active/inactive status
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    FileText,
    Plus,
    Pencil,
    Eye,
    Upload,
    Trash2,
    Loader2,
    ShieldCheck,
    AlertTriangle,
    BookTemplate,
    CheckCircle2,
    XCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import {
    getAllDisclaimersAction,
    createDisclaimerAction,
    updateDisclaimerAction,
    publishDisclaimerVersionAction,
    deleteDisclaimerAction,
} from '@/app/actions/disclaimer-actions';
import {
    DISCLAIMER_TEMPLATES,
    type Disclaimer,
    type DisclaimerDisplayType,
    type DisclaimerPlacement,
} from '@/types/disclaimer';
import { marked } from 'marked';

// ============================================
// Sub-Components
// ============================================

function StatusBadge({ isActive }: { isActive: boolean }) {
    return isActive ? (
        <Badge variant="default" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Active
        </Badge>
    ) : (
        <Badge variant="secondary" className="bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            <XCircle className="h-3 w-3 mr-1" />
            Draft
        </Badge>
    );
}

// ============================================
// Main Page
// ============================================

export default function AdminLegalPage() {
    const { user } = useUser();
    const { toast } = useToast();

    // State
    const [disclaimers, setDisclaimers] = useState<Disclaimer[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedDisclaimer, setSelectedDisclaimer] = useState<Disclaimer | null>(null);

    // Editor dialog
    const [editorOpen, setEditorOpen] = useState(false);
    const [isNewMode, setIsNewMode] = useState(false);
    const [editorTab, setEditorTab] = useState<string>('edit');

    // Editor form state
    const [formSlug, setFormSlug] = useState('');
    const [formTitle, setFormTitle] = useState('');
    const [formPublicTitle, setFormPublicTitle] = useState('');
    const [formContent, setFormContent] = useState('');
    const [formDisplayType, setFormDisplayType] = useState<DisclaimerDisplayType>('link');
    const [formPlacement, setFormPlacement] = useState<DisclaimerPlacement>('footer');
    const [formIsRequired, setFormIsRequired] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Confirm dialogs
    const [publishDialogOpen, setPublishDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // ============================================
    // Data Fetching
    // ============================================

    const fetchDisclaimers = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const idToken = await user.getIdToken();
            const result = await getAllDisclaimersAction(idToken);
            if (result.disclaimers) {
                setDisclaimers(result.disclaimers);
            } else if (result.error) {
                toast({ title: 'Error', description: result.error, variant: 'destructive' });
            }
        } catch (err: any) {
            toast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsLoading(false);
        }
    }, [user, toast]);

    useEffect(() => {
        fetchDisclaimers();
    }, [fetchDisclaimers]);

    // ============================================
    // Editor Actions
    // ============================================

    const openNewEditor = (template?: typeof DISCLAIMER_TEMPLATES[0]) => {
        setIsNewMode(true);
        setSelectedDisclaimer(null);
        setFormSlug(template?.slug || '');
        setFormTitle(template?.title || '');
        setFormPublicTitle(template?.publicTitle || '');
        setFormContent(template?.content || '');
        setFormDisplayType(template?.displayType || 'link');
        setFormPlacement(template?.placement || 'footer');
        setFormIsRequired(template?.isRequired || false);
        setEditorTab('edit');
        setEditorOpen(true);
    };

    const openEditEditor = (disclaimer: Disclaimer) => {
        setIsNewMode(false);
        setSelectedDisclaimer(disclaimer);
        setFormSlug(disclaimer.slug);
        setFormTitle(disclaimer.title);
        setFormPublicTitle(disclaimer.publicTitle);
        setFormContent(disclaimer.content);
        setFormDisplayType(disclaimer.displayType);
        setFormPlacement(disclaimer.placement);
        setFormIsRequired(disclaimer.isRequired);
        setEditorTab('edit');
        setEditorOpen(true);
    };

    const handleSave = async () => {
        if (!user) return;
        setIsSaving(true);

        try {
            const idToken = await user.getIdToken();

            if (isNewMode) {
                const result = await createDisclaimerAction(idToken, {
                    slug: formSlug,
                    title: formTitle,
                    publicTitle: formPublicTitle,
                    content: formContent,
                    displayType: formDisplayType,
                    placement: formPlacement,
                    isRequired: formIsRequired,
                });

                if (result.error) {
                    toast({ title: 'Error', description: result.error, variant: 'destructive' });
                    return;
                }
                toast({ title: 'Created', description: `"${formTitle}" has been created as a draft.` });
            } else if (selectedDisclaimer) {
                const result = await updateDisclaimerAction(idToken, selectedDisclaimer.id, {
                    title: formTitle,
                    publicTitle: formPublicTitle,
                    content: formContent,
                    displayType: formDisplayType,
                    placement: formPlacement,
                    isRequired: formIsRequired,
                });

                if (result.error) {
                    toast({ title: 'Error', description: result.error, variant: 'destructive' });
                    return;
                }
                toast({ title: 'Saved', description: `"${formTitle}" has been updated.` });
            }

            setEditorOpen(false);
            fetchDisclaimers();
        } catch (err: any) {
            toast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsSaving(false);
        }
    };

    const handlePublish = async () => {
        if (!user || !selectedDisclaimer) return;
        setIsPublishing(true);

        try {
            const idToken = await user.getIdToken();
            const result = await publishDisclaimerVersionAction(idToken, selectedDisclaimer.id);

            if (result.error) {
                toast({ title: 'Error', description: result.error, variant: 'destructive' });
            } else {
                toast({
                    title: 'Published',
                    description: `v${result.newVersion} is now live. Users will be asked to re-consent.`,
                });
                setPublishDialogOpen(false);
                setEditorOpen(false);
                fetchDisclaimers();
            }
        } catch (err: any) {
            toast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsPublishing(false);
        }
    };

    const handleToggleActive = async (disclaimer: Disclaimer) => {
        if (!user) return;
        try {
            const idToken = await user.getIdToken();
            await updateDisclaimerAction(idToken, disclaimer.id, {
                isActive: !disclaimer.isActive,
            });
            toast({
                title: disclaimer.isActive ? 'Deactivated' : 'Activated',
                description: `"${disclaimer.title}" is now ${disclaimer.isActive ? 'a draft' : 'active'}.`,
            });
            fetchDisclaimers();
        } catch (err: any) {
            toast({ title: 'Error', description: err.message, variant: 'destructive' });
        }
    };

    const handleDelete = async () => {
        if (!user || !selectedDisclaimer) return;
        setIsDeleting(true);

        try {
            const idToken = await user.getIdToken();
            const result = await deleteDisclaimerAction(idToken, selectedDisclaimer.id);

            if (result.error) {
                toast({ title: 'Error', description: result.error, variant: 'destructive' });
            } else {
                toast({ title: 'Deleted', description: `"${selectedDisclaimer.title}" has been removed.` });
                setDeleteDialogOpen(false);
                setEditorOpen(false);
                fetchDisclaimers();
            }
        } catch (err: any) {
            toast({ title: 'Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsDeleting(false);
        }
    };

    // ============================================
    // Render
    // ============================================

    const previewHtml = marked.parse(formContent || '', { async: false }) as string;

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
                <div>
                    <h1 className="text-2xl font-bold tracking-tight font-headline flex items-center gap-2">
                        <ShieldCheck className="h-6 w-6 text-primary" />
                        Legal Studio
                    </h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        Manage disclaimers, terms, and privacy policies
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => openNewEditor()}>
                        <Plus className="h-4 w-4 mr-2" />
                        Blank Document
                    </Button>
                    <Select onValueChange={(slug) => {
                        const template = DISCLAIMER_TEMPLATES.find(t => t.slug === slug);
                        if (template) openNewEditor(template);
                    }}>
                        <SelectTrigger className="w-[180px]">
                            <BookTemplate className="h-4 w-4 mr-2" />
                            <SelectValue placeholder="From Template" />
                        </SelectTrigger>
                        <SelectContent>
                            {DISCLAIMER_TEMPLATES.map(t => (
                                <SelectItem key={t.slug} value={t.slug}>
                                    {t.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </motion.div>

            {/* Disclaimer Cards Grid */}
            {isLoading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : disclaimers.length === 0 ? (
                <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No Legal Documents Yet</h3>
                        <p className="text-sm text-muted-foreground mb-6 max-w-md">
                            Create your Terms & Conditions, Privacy Policy, and other legal documents.
                            Use a template to get started quickly.
                        </p>
                        <Button onClick={() => {
                            const tos = DISCLAIMER_TEMPLATES.find(t => t.slug === 'platform-tos');
                            if (tos) openNewEditor(tos);
                        }}>
                            <BookTemplate className="h-4 w-4 mr-2" />
                            Start with Terms & Conditions
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                        {disclaimers.map((d, i) => (
                            <motion.div
                                key={d.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ delay: i * 0.05 }}
                            >
                                <Card className="group hover:shadow-md transition-shadow cursor-pointer">
                                    <CardHeader className="pb-3" onClick={() => openEditEditor(d)}>
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                                    <FileText className="h-4 w-4 text-primary" />
                                                </div>
                                                <div>
                                                    <CardTitle className="text-sm">{d.title}</CardTitle>
                                                    <CardDescription className="text-xs">{d.slug}</CardDescription>
                                                </div>
                                            </div>
                                            <StatusBadge isActive={d.isActive} />
                                        </div>
                                    </CardHeader>
                                    <CardContent className="pt-0">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                <span>v{d.version}</span>
                                                <span>•</span>
                                                <span>{d.displayType}</span>
                                                <span>•</span>
                                                <span>{d.placement}</span>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    onClick={(e) => { e.stopPropagation(); openEditEditor(d); }}
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                                <Switch
                                                    checked={d.isActive}
                                                    onCheckedChange={() => handleToggleActive(d)}
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            {/* ============================================ */}
            {/* Editor Dialog                                */}
            {/* ============================================ */}
            <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
                <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5 text-primary" />
                            {isNewMode ? 'New Legal Document' : `Edit: ${selectedDisclaimer?.title}`}
                        </DialogTitle>
                        <DialogDescription>
                            {isNewMode
                                ? 'Create a new legal document. It will start as a draft.'
                                : `Version ${selectedDisclaimer?.version} • ${selectedDisclaimer?.isActive ? 'Active' : 'Draft'}`
                            }
                        </DialogDescription>
                    </DialogHeader>

                    <Tabs value={editorTab} onValueChange={setEditorTab} className="flex-1 flex flex-col overflow-hidden">
                        <TabsList className="w-full grid grid-cols-3">
                            <TabsTrigger value="edit">
                                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                                Edit
                            </TabsTrigger>
                            <TabsTrigger value="preview">
                                <Eye className="h-3.5 w-3.5 mr-1.5" />
                                Preview
                            </TabsTrigger>
                            <TabsTrigger value="settings">
                                Settings
                            </TabsTrigger>
                        </TabsList>

                        {/* Edit Tab */}
                        <TabsContent value="edit" className="flex-1 overflow-hidden mt-4">
                            <div className="space-y-4 h-full flex flex-col">
                                {isNewMode && (
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="slug">Slug (URL-safe ID)</Label>
                                            <Input
                                                id="slug"
                                                value={formSlug}
                                                onChange={e => setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                                                placeholder="e.g. platform-tos"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="publicTitle">Public Title</Label>
                                            <Input
                                                id="publicTitle"
                                                value={formPublicTitle}
                                                onChange={e => setFormPublicTitle(e.target.value)}
                                                placeholder="e.g. Terms & Conditions"
                                            />
                                        </div>
                                    </div>
                                )}
                                <div>
                                    <Label htmlFor="title">Internal Name</Label>
                                    <Input
                                        id="title"
                                        value={formTitle}
                                        onChange={e => setFormTitle(e.target.value)}
                                        placeholder="Internal admin title"
                                    />
                                </div>
                                <div className="flex-1 min-h-0">
                                    <Label>Content (Markdown)</Label>
                                    <Textarea
                                        value={formContent}
                                        onChange={e => setFormContent(e.target.value)}
                                        className="h-[300px] font-mono text-sm resize-none mt-1.5"
                                        placeholder="Write your legal document in Markdown..."
                                    />
                                </div>
                            </div>
                        </TabsContent>

                        {/* Preview Tab */}
                        <TabsContent value="preview" className="flex-1 overflow-hidden mt-4">
                            <ScrollArea className="h-[400px] border rounded-xl p-6 bg-muted/30">
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                    <h1>{formPublicTitle || 'Untitled'}</h1>
                                    <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
                                </div>
                            </ScrollArea>
                        </TabsContent>

                        {/* Settings Tab */}
                        <TabsContent value="settings" className="mt-4 space-y-6">
                            {!isNewMode && (
                                <div>
                                    <Label htmlFor="editPublicTitle">Public Title</Label>
                                    <Input
                                        id="editPublicTitle"
                                        value={formPublicTitle}
                                        onChange={e => setFormPublicTitle(e.target.value)}
                                        placeholder="User-facing title"
                                    />
                                </div>
                            )}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label>Display Type</Label>
                                    <Select value={formDisplayType} onValueChange={v => setFormDisplayType(v as DisclaimerDisplayType)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="modal">Modal (Blocking)</SelectItem>
                                            <SelectItem value="checkbox">Checkbox (Form)</SelectItem>
                                            <SelectItem value="banner">Banner</SelectItem>
                                            <SelectItem value="link">Link (Passive)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Placement</Label>
                                    <Select value={formPlacement} onValueChange={v => setFormPlacement(v as DisclaimerPlacement)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="registration">Registration</SelectItem>
                                            <SelectItem value="checkout">Checkout</SelectItem>
                                            <SelectItem value="dashboard">Dashboard</SelectItem>
                                            <SelectItem value="footer">Footer</SelectItem>
                                            <SelectItem value="profile">Profile</SelectItem>
                                            <SelectItem value="global">Global</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex items-center justify-between border rounded-xl p-4">
                                <div>
                                    <Label className="text-sm font-medium">Required</Label>
                                    <p className="text-xs text-muted-foreground">
                                        If enabled, users must agree before proceeding
                                    </p>
                                </div>
                                <Switch checked={formIsRequired} onCheckedChange={setFormIsRequired} />
                            </div>

                            {/* Danger Zone */}
                            {!isNewMode && selectedDisclaimer && (
                                <div className="border border-destructive/30 rounded-xl p-4 space-y-3">
                                    <h4 className="text-sm font-medium text-destructive flex items-center gap-1.5">
                                        <AlertTriangle className="h-4 w-4" />
                                        Danger Zone
                                    </h4>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="text-destructive border-destructive/30"
                                            onClick={() => setDeleteDialogOpen(true)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                                            Delete Document
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>

                    <DialogFooter className="flex-row justify-between border-t pt-4">
                        <div>
                            {!isNewMode && selectedDisclaimer && (
                                <Button
                                    variant="outline"
                                    onClick={() => setPublishDialogOpen(true)}
                                    className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-950"
                                >
                                    <Upload className="h-4 w-4 mr-2" />
                                    Publish v{(selectedDisclaimer.version || 1) + 1}
                                </Button>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setEditorOpen(false)}>Cancel</Button>
                            <Button onClick={handleSave} disabled={isSaving || !formTitle || !formSlug}>
                                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                {isNewMode ? 'Create Draft' : 'Save Changes'}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ============================================ */}
            {/* Publish Confirmation Dialog                  */}
            {/* ============================================ */}
            <Dialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
                <DialogContent className="sm:max-w-[440px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-amber-500" />
                            Publish New Version?
                        </DialogTitle>
                        <DialogDescription>
                            Publishing bumps the version to <strong>v{(selectedDisclaimer?.version || 1) + 1}</strong>.
                            This will invalidate all existing user consents for this document and require every user to re-agree.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setPublishDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handlePublish} disabled={isPublishing}>
                            {isPublishing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                            Publish
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ============================================ */}
            {/* Delete Confirmation Dialog                   */}
            {/* ============================================ */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent className="sm:max-w-[440px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <Trash2 className="h-5 w-5" />
                            Delete "{selectedDisclaimer?.title}"?
                        </DialogTitle>
                        <DialogDescription>
                            This action cannot be undone. Existing consent records from users will be preserved,
                            but the disclaimer definition will be permanently removed.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
                            Delete Permanently
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
