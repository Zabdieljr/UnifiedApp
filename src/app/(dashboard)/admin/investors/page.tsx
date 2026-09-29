'use client';

import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/firebase';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
    TrendingUp,
    Plus,
    Trash2,
    Save,
    Loader2,
    RefreshCw,
    CheckCircle2,
    Clock,
    Circle,
    AlertCircle,
    GripVertical,
    FileText,
    BarChart3,
    DollarSign,
    Users,
    Pencil,
    X,
    Megaphone,
    Flag,
    Newspaper,
    Pin,
    PieChart as PieChartIcon,
    Settings2,
    Smartphone,
    Package,
    ScrollText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import {
    getInvestorListAction,
    getInvestorProfileAction,
    savePaymentAction,
    deletePaymentAction,
    updateInvestorMetaAction,
    getHubSettingsAction,
    saveProjectPhasesAction,
    saveTermsAction,
    getBroadcastsAction,
    saveBroadcastAction,
    deleteBroadcastAction,
    saveHubCapAction,
    saveCertificateSettingsAction,
    getAppReleasesAction,
    saveAppReleaseAction,
    deleteAppReleaseAction,
    type InvestorUser,
    type InvestorProfile,
    type HubSettings,
    type InvestorPayment,
    type ProjectPhase,
    type InvestmentTerm,
    type InvestorBroadcast,
    type AppRelease,
} from '@/app/actions/investor-actions';
import { assignRoleAction } from '@/app/actions/role-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// ─── Static fallback phases (same as investors/page.tsx) ──────────────────────

const DEFAULT_PHASES: ProjectPhase[] = [
    { id: 'fe-1', track: 'frontend', phase: 'Foundation', description: 'Auth system, role-based access, core layout, Firestore schema design', status: 'complete', completedAt: 'Nov 2025', sortOrder: 1 },
    { id: 'fe-2', track: 'frontend', phase: 'Community Platform', description: 'Posts, comments, reactions, topics, member directory, follow system', status: 'complete', completedAt: 'Jan 2026', sortOrder: 2 },
    { id: 'fe-3', track: 'frontend', phase: 'Commerce & Academy', description: 'Shop, credits, subscription plans, Academy library with PDF viewer', status: 'complete', completedAt: 'Mar 2026', sortOrder: 3 },
    { id: 'fe-4', track: 'frontend', phase: 'Live & Real-time', description: 'Live streaming, audio rooms, video consultations, real-time chat', status: 'active', eta: 'May 2026', sortOrder: 4 },
    { id: 'fe-5', track: 'frontend', phase: 'AI & Analytics', description: 'AI consultant, feed summaries, analytics dashboards, CRM integration', status: 'upcoming', eta: 'Jul 2026', sortOrder: 5 },
    { id: 'mob-1', track: 'mobile', phase: 'Core App', description: 'Authentication, navigation shell, community feed, member profiles', status: 'complete', completedAt: 'Feb 2026', sortOrder: 6 },
    { id: 'mob-2', track: 'mobile', phase: 'Notifications & Chat', description: 'Push notifications, in-app messaging, real-time status indicators', status: 'active', eta: 'May 2026', sortOrder: 7 },
    { id: 'mob-3', track: 'mobile', phase: 'Commerce Integration', description: 'Shop, cart, order history, credits wallet, subscription management', status: 'upcoming', eta: 'Jun 2026', sortOrder: 8 },
    { id: 'mob-4', track: 'mobile', phase: 'Live & Media', description: 'Live stream viewer, video calls, audio rooms, media gallery', status: 'upcoming', eta: 'Aug 2026', sortOrder: 9 },
];

const DEFAULT_TERMS: InvestmentTerm[] = [
    { id: 't1', title: 'Share Structure', body: 'Each share represents a fixed equity unit in the project with a nominal value of COP $500,000. Shares are non-transferable without written consent from all founding partners.' },
    { id: 't2', title: 'Monthly Contribution', body: 'The minimum monthly contribution is one (1) share per month. Additional shares may be purchased in the same cycle upon mutual agreement.' },
    { id: 't3', title: 'Revenue Distribution', body: 'Net profits are distributed proportionally to share ownership on a quarterly basis, following a 90-day reconciliation period after each quarter close.' },
    { id: 't4', title: 'Governance Rights', body: 'Each share carries one vote on major project decisions, including product pivots, partnership agreements, and equity restructuring.' },
    { id: 't5', title: 'Buyback Clause', body: 'Either party may initiate a share buyback at the then-current agreed valuation with 60 days written notice. Buyback price is determined by an independent audit if parties cannot agree.' },
    { id: 't6', title: 'Confidentiality', body: 'All financial details, source code, business strategies, and user data shared within this hub are strictly confidential and governed by the signed NDA.' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCOP(n: number) {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(n);
}

function genId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

const STATUS_OPTIONS: { value: InvestorPayment['status']; label: string }[] = [
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
];

const PHASE_STATUS_OPTIONS: { value: ProjectPhase['status']; label: string }[] = [
    { value: 'complete', label: 'Complete' },
    { value: 'active', label: 'Active' },
    { value: 'upcoming', label: 'Upcoming' },
];

function StatusBadge({ status }: { status: InvestorPayment['status'] }) {
    const cfg = {
        confirmed: { className: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/20', icon: CheckCircle2 },
        pending: { className: 'bg-amber-500/15 text-amber-600 border-amber-500/20', icon: Clock },
        processing: { className: 'bg-blue-500/15 text-blue-600 border-blue-500/20', icon: AlertCircle },
    }[status];
    const Icon = cfg.icon;
    return (
        <Badge className={cn('border text-xs', cfg.className)}>
            <Icon className="h-3 w-3 mr-1" />{status}
        </Badge>
    );
}

// ─── Accounting Tab ────────────────────────────────────────────────────────────

function AccountingTab() {
    const { user } = useUser();
    const { toast } = useToast();
    const [investors, setInvestors] = useState<InvestorUser[]>([]);
    const [selectedId, setSelectedId] = useState<string>('');
    const [profile, setProfile] = useState<InvestorProfile | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingPayment, setEditingPayment] = useState<InvestorPayment | null>(null);
    const [showForm, setShowForm] = useState(false);

    // Certificate metadata editor state
    const [certMeta, setCertMeta] = useState<Pick<InvestorProfile, 'investorName' | 'shareValueCOP' | 'investmentStartDate' | 'certificateNumber' | 'buyerNIT' | 'notarizedDocumentURL'> | null>(null);
    const [isSavingMeta, setIsSavingMeta] = useState(false);

    // New/edit payment form state
    const [form, setForm] = useState<Omit<InvestorPayment, 'id'>>({
        date: new Date().toISOString().split('T')[0],
        shares: 1,
        amountCOP: 500_000,
        status: 'confirmed',
        description: '',
    });

    useEffect(() => {
        getIdTokenOrThrow().then(t => getInvestorListAction(t)).then(res => {
            if (res.investors) setInvestors(res.investors);
        });
    }, []);

    useEffect(() => {
        if (!selectedId) { setProfile(null); setCertMeta(null); return; }
        setIsLoading(true);
        getIdTokenOrThrow().then(t => getInvestorProfileAction(t, selectedId)).then(res => {
            if (res.profile) {
                setProfile(res.profile);
                setCertMeta({
                    investorName: res.profile.investorName,
                    shareValueCOP: res.profile.shareValueCOP,
                    investmentStartDate: res.profile.investmentStartDate,
                    certificateNumber: res.profile.certificateNumber,
                    buyerNIT: res.profile.buyerNIT ?? '',
                    notarizedDocumentURL: res.profile.notarizedDocumentURL ?? '',
                });
            }
            setIsLoading(false);
        });
    }, [selectedId]);

    const handleSaveMeta = async () => {
        if (!selectedId || !certMeta) return;
        setIsSavingMeta(true);
        const res = await updateInvestorMetaAction(await getIdTokenOrThrow(), selectedId, certMeta);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Certificate details saved' });
            // Refresh so shares count stays in sync
            const profileRes = await getInvestorProfileAction(await getIdTokenOrThrow(), selectedId);
            if (profileRes.profile) setProfile(profileRes.profile);
        }
        setIsSavingMeta(false);
    };

    const openAdd = () => {
        setEditingPayment(null);
        setForm({ date: new Date().toISOString().split('T')[0], shares: 1, amountCOP: 500_000, status: 'confirmed', description: '' });
        setShowForm(true);
    };

    const openEdit = (p: InvestorPayment) => {
        setEditingPayment(p);
        setForm({ date: p.date, shares: p.shares, amountCOP: p.amountCOP, status: p.status, description: p.description });
        setShowForm(true);
    };

    const handleSave = async () => {
        if (!selectedId || !form.description) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Please fill in all required fields.' });
            return;
        }
        setIsSaving(true);
        const payment: InvestorPayment = { id: editingPayment?.id ?? genId(), ...form };
        const res = await savePaymentAction(await getIdTokenOrThrow(), selectedId, payment);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: editingPayment ? 'Payment updated' : 'Payment recorded', description: `${formatCOP(form.amountCOP)} · ${form.shares} share(s)` });
            setShowForm(false);
            // Refresh profile
            const profileRes = await getInvestorProfileAction(await getIdTokenOrThrow(), selectedId);
            if (profileRes.profile) setProfile(profileRes.profile);
        }
        setIsSaving(false);
    };

    const handleDelete = async (paymentId: string) => {
        if (!selectedId) return;
        setIsSaving(true);
        const res = await deletePaymentAction(await getIdTokenOrThrow(), selectedId, paymentId);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Payment deleted' });
            const profileRes = await getInvestorProfileAction(await getIdTokenOrThrow(), selectedId);
            if (profileRes.profile) setProfile(profileRes.profile);
        }
        setIsSaving(false);
    };

    const totalInvested = profile?.payments.filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amountCOP, 0) ?? 0;

    return (
        <div className="space-y-6">
            {/* Investor selector */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" />Select Investor</CardTitle>
                </CardHeader>
                <CardContent>
                    {investors.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No users with the Investor role found. Assign the role first using the Role Assignment tab.</p>
                    ) : (
                        <Select value={selectedId} onValueChange={setSelectedId}>
                            <SelectTrigger className="w-full max-w-sm">
                                <SelectValue placeholder="Choose an investor…" />
                            </SelectTrigger>
                            <SelectContent>
                                {investors.map(inv => (
                                    <SelectItem key={inv.uid} value={inv.uid}>
                                        <div className="flex items-center gap-2">
                                            <span>{inv.displayName}</span>
                                            <span className="text-xs text-muted-foreground">({inv.sharesOwned} shares)</span>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                </CardContent>
            </Card>

            {isLoading && <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>}

            {profile && !isLoading && (
                <>
                    {/* Summary */}
                    <div className="grid sm:grid-cols-3 gap-4">
                        {[
                            { label: 'Shares Owned', value: String(profile.sharesOwned), icon: TrendingUp, color: 'text-amber-500' },
                            { label: 'Portfolio Value', value: formatCOP(profile.sharesOwned * profile.shareValueCOP), icon: DollarSign, color: 'text-emerald-500' },
                            { label: 'Total Confirmed', value: formatCOP(totalInvested), icon: BarChart3, color: 'text-blue-500' },
                        ].map(s => (
                            <Card key={s.label} className="p-4">
                                <p className="text-xs text-muted-foreground">{s.label}</p>
                                <p className={cn('text-xl font-bold mt-1', s.color)}>{s.value}</p>
                            </Card>
                        ))}
                    </div>

                    {/* Certificate Details */}
                    {certMeta && (
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm flex items-center gap-2">
                                        <FileText className="h-4 w-4" />Certificate Details
                                    </CardTitle>
                                    <Button size="sm" onClick={handleSaveMeta} disabled={isSavingMeta}>
                                        {isSavingMeta ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                                        Save
                                    </Button>
                                </div>
                                <CardDescription>These values appear directly on the investor's Share Certificate.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Investor Name</Label>
                                        <Input
                                            value={certMeta.investorName}
                                            onChange={e => setCertMeta(m => m ? { ...m, investorName: e.target.value } : m)}
                                            placeholder="Full legal name"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Certificate Number</Label>
                                        <Input
                                            value={certMeta.certificateNumber}
                                            onChange={e => setCertMeta(m => m ? { ...m, certificateNumber: e.target.value } : m)}
                                            placeholder="e.g. PSN-2026-001"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Share Value (COP)</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            step="50000"
                                            value={certMeta.shareValueCOP}
                                            onChange={e => setCertMeta(m => m ? { ...m, shareValueCOP: parseInt(e.target.value) || 0 } : m)}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Investment Start Date</Label>
                                        <Input
                                            type="date"
                                            value={certMeta.investmentStartDate}
                                            onChange={e => setCertMeta(m => m ? { ...m, investmentStartDate: e.target.value } : m)}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Buyer / Titular NIT</Label>
                                        <Input
                                            value={certMeta.buyerNIT ?? ''}
                                            onChange={e => setCertMeta(m => m ? { ...m, buyerNIT: e.target.value } : m)}
                                            placeholder="e.g. 900.434.446-7"
                                        />
                                    </div>
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label className="text-xs">Notarized Document URL</Label>
                                        <Input
                                            value={certMeta.notarizedDocumentURL ?? ''}
                                            onChange={e => setCertMeta(m => m ? { ...m, notarizedDocumentURL: e.target.value } : m)}
                                            placeholder="Google Drive / Dropbox link to the signed PDF"
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Add payment button */}
                    <div className="flex justify-end">
                        <Button size="sm" onClick={openAdd}>
                            <Plus className="h-4 w-4 mr-2" />Add Payment
                        </Button>
                    </div>

                    {/* Payment form */}
                    <AnimatePresence>
                        {showForm && (
                            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                                <Card className="border-primary/30 bg-primary/5">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-sm">{editingPayment ? 'Edit Payment' : 'New Payment'}</CardTitle>
                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowForm(false)}><X className="h-3.5 w-3.5" /></Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="grid sm:grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <Label className="text-xs">Date *</Label>
                                                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-xs">Status *</Label>
                                                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as InvestorPayment['status'] }))}>
                                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        {STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-xs">Shares</Label>
                                                <Input type="number" min="1" value={form.shares} onChange={e => setForm(f => ({ ...f, shares: parseInt(e.target.value) || 1 }))} />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-xs">Amount (COP)</Label>
                                                <Input type="number" min="0" step="50000" value={form.amountCOP} onChange={e => setForm(f => ({ ...f, amountCOP: parseInt(e.target.value) || 0 }))} />
                                            </div>
                                            <div className="space-y-1.5 sm:col-span-2">
                                                <Label className="text-xs">Description *</Label>
                                                <Input placeholder="e.g. Monthly share purchase — May 2026" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                                            </div>
                                        </div>
                                        <div className="flex gap-2 mt-4">
                                            <Button size="sm" onClick={handleSave} disabled={isSaving}>
                                                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                                                Save
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Payment table */}
                    <Card>
                        <CardContent className="p-0">
                            {profile.payments.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-8">No payments recorded yet.</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b bg-muted/30">
                                                <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Date</th>
                                                <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</th>
                                                <th className="text-right px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shares</th>
                                                <th className="text-right px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Amount</th>
                                                <th className="text-center px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                                                <th className="px-4 py-2.5" />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {profile.payments.map(p => (
                                                <tr key={p.id} className="border-b last:border-0 hover:bg-muted/20">
                                                    <td className="px-4 py-3 text-xs font-mono text-muted-foreground whitespace-nowrap">{format(new Date(p.date), 'dd MMM yyyy')}</td>
                                                    <td className="px-4 py-3 text-xs">{p.description}</td>
                                                    <td className="px-4 py-3 text-right font-medium">{p.shares}</td>
                                                    <td className="px-4 py-3 text-right font-medium">{formatCOP(p.amountCOP)}</td>
                                                    <td className="px-4 py-3 text-center"><StatusBadge status={p.status} /></td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-1 justify-end">
                                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)}>
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </Button>
                                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(p.id)}>
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}

// ─── Project Status Tab ────────────────────────────────────────────────────────

function ProjectStatusTab() {
    const { toast } = useToast();
    const [phases, setPhases] = useState<ProjectPhase[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        getIdTokenOrThrow().then(t => getHubSettingsAction(t)).then(res => {
            setPhases(res.settings?.projectPhases?.length ? res.settings.projectPhases : DEFAULT_PHASES);
            setIsLoading(false);
        });
    }, []);

    const updatePhase = (id: string, field: keyof ProjectPhase, value: string) => {
        setPhases(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
    };

    const handleSave = async () => {
        setIsSaving(true);
        const res = await saveProjectPhasesAction(await getIdTokenOrThrow(), phases);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Save failed', description: res.error });
        } else {
            toast({ title: 'Project status saved', description: 'Changes are now live for all investors.' });
        }
        setIsSaving(false);
    };

    if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

    const tracks: ('frontend' | 'mobile')[] = ['frontend', 'mobile'];

    return (
        <div className="space-y-6">
            <div className="flex justify-end">
                <Button size="sm" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    Save Changes
                </Button>
            </div>

            {tracks.map(track => (
                <Card key={track}>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                            <div className={cn('h-2 w-2 rounded-full', track === 'frontend' ? 'bg-blue-500' : 'bg-emerald-500')} />
                            {track === 'frontend' ? 'Web Platform' : 'Mobile App'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {phases.filter(p => p.track === track).sort((a, b) => a.sortOrder - b.sortOrder).map(phase => (
                            <div key={phase.id} className="grid grid-cols-12 gap-3 items-start p-3 rounded-lg bg-muted/20 border">
                                <div className="col-span-3">
                                    <Label className="text-[10px] text-muted-foreground uppercase mb-1 block">Phase Name</Label>
                                    <Input className="h-8 text-xs" value={phase.phase} onChange={e => updatePhase(phase.id, 'phase', e.target.value)} />
                                </div>
                                <div className="col-span-4">
                                    <Label className="text-[10px] text-muted-foreground uppercase mb-1 block">Description</Label>
                                    <Input className="h-8 text-xs" value={phase.description} onChange={e => updatePhase(phase.id, 'description', e.target.value)} />
                                </div>
                                <div className="col-span-2">
                                    <Label className="text-[10px] text-muted-foreground uppercase mb-1 block">Status</Label>
                                    <Select value={phase.status} onValueChange={v => updatePhase(phase.id, 'status', v)}>
                                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {PHASE_STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-3">
                                    <Label className="text-[10px] text-muted-foreground uppercase mb-1 block">
                                        {phase.status === 'complete' ? 'Completed' : 'ETA'}
                                    </Label>
                                    <Input
                                        className="h-8 text-xs"
                                        placeholder={phase.status === 'complete' ? 'e.g. Jan 2026' : 'e.g. May 2026'}
                                        value={phase.status === 'complete' ? (phase.completedAt ?? '') : (phase.eta ?? '')}
                                        onChange={e => updatePhase(phase.id, phase.status === 'complete' ? 'completedAt' : 'eta', e.target.value)}
                                    />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

// ─── Terms CMS Tab ─────────────────────────────────────────────────────────────

function TermsCMSTab() {
    const { toast } = useToast();
    const [terms, setTerms] = useState<InvestmentTerm[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        getIdTokenOrThrow().then(t => getHubSettingsAction(t)).then(res => {
            setTerms(res.settings?.terms?.length ? res.settings.terms : DEFAULT_TERMS);
            setIsLoading(false);
        });
    }, []);

    const updateTerm = (id: string, field: 'title' | 'body', value: string) => {
        setTerms(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));
    };

    const addTerm = () => {
        setTerms(prev => [...prev, { id: genId(), title: '', body: '' }]);
    };

    const removeTerm = (id: string) => {
        setTerms(prev => prev.filter(t => t.id !== id));
    };

    const handleSave = async () => {
        const invalid = terms.some(t => !t.title.trim() || !t.body.trim());
        if (invalid) {
            toast({ variant: 'destructive', title: 'Incomplete terms', description: 'All terms must have a title and body.' });
            return;
        }
        setIsSaving(true);
        const res = await saveTermsAction(await getIdTokenOrThrow(), terms);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Save failed', description: res.error });
        } else {
            toast({ title: 'Terms saved', description: 'Changes are now live for all investors.' });
        }
        setIsSaving(false);
    };

    if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">{terms.length} term{terms.length !== 1 ? 's' : ''}</p>
                <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={addTerm}>
                        <Plus className="h-4 w-4 mr-2" />Add Term
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                        Save All
                    </Button>
                </div>
            </div>

            <div className="space-y-3">
                {terms.map((term, i) => (
                    <Card key={term.id} className="bg-muted/20">
                        <CardContent className="pt-4 pb-4">
                            <div className="flex items-start gap-3">
                                <span className="flex-shrink-0 h-6 w-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground mt-1">
                                    {i + 1}
                                </span>
                                <div className="flex-1 space-y-2">
                                    <Input
                                        className="font-semibold"
                                        placeholder="Term title…"
                                        value={term.title}
                                        onChange={e => updateTerm(term.id, 'title', e.target.value)}
                                    />
                                    <Textarea
                                        className="min-h-[80px] resize-none text-sm"
                                        placeholder="Term body…"
                                        value={term.body}
                                        onChange={e => updateTerm(term.id, 'body', e.target.value)}
                                    />
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive flex-shrink-0" onClick={() => removeTerm(term.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}

// ─── Role Assignment Tab ───────────────────────────────────────────────────────

function RoleAssignmentTab() {
    const { user } = useUser();
    const { toast } = useToast();
    const [investors, setInvestors] = useState<InvestorUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const refresh = useCallback(() => {
        setIsLoading(true);
        getIdTokenOrThrow().then(t => getInvestorListAction(t)).then(res => {
            setInvestors(res.investors ?? []);
            setIsLoading(false);
        });
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">Active Investors</CardTitle>
                    <CardDescription>Users currently assigned the Investor role.</CardDescription>
                </CardHeader>
                <CardContent>
                    {investors.length === 0 ? (
                        <div className="text-center py-6 text-sm text-muted-foreground">
                            No investors yet. Go to <strong>Users → [User] → Assign Role</strong> and set the role to <strong>Investor</strong> to grant access.
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {investors.map(inv => (
                                <div key={inv.uid} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border">
                                    <Avatar className="h-9 w-9">
                                        <AvatarImage src={inv.photoURL} />
                                        <AvatarFallback>{inv.displayName[0]}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm truncate">{inv.displayName}</p>
                                        <p className="text-xs text-muted-foreground truncate">{inv.email}</p>
                                    </div>
                                    <Badge variant="secondary" className="text-xs">{inv.sharesOwned} shares</Badge>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className="border-muted bg-muted/10">
                <CardContent className="pt-4 pb-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-muted-foreground">
                            To assign or remove the Investor role, navigate to <strong>Users</strong> → select the user → change their role to <strong>Investor</strong> (or any other role to revoke access). The Investor Hub will immediately reflect the change.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

// ─── Feature 4: Broadcasts CMS Tab ────────────────────────────────────────────

const CATEGORY_OPTIONS: { value: InvestorBroadcast['category']; label: string; icon: React.ElementType }[] = [
    { value: 'milestone', label: 'Milestone', icon: Flag },
    { value: 'update',    label: 'Update',    icon: Newspaper },
    { value: 'financial', label: 'Financial', icon: TrendingUp },
    { value: 'alert',     label: 'Alert',     icon: AlertCircle },
];

function BroadcastsCMSTab() {
    const { toast } = useToast();
    const [broadcasts, setBroadcasts] = useState<InvestorBroadcast[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<InvestorBroadcast | null>(null);
    const [form, setForm] = useState<Omit<InvestorBroadcast, 'publishedAt'>>({
        id: '', title: '', body: '', category: 'update', pinned: false,
    });

    const refresh = useCallback(() => {
        setIsLoading(true);
        getIdTokenOrThrow().then(t => getBroadcastsAction(t)).then(res => {
            setBroadcasts(res.broadcasts ?? []);
            setIsLoading(false);
        });
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    const openAdd = () => {
        setEditing(null);
        setForm({ id: genId(), title: '', body: '', category: 'update', pinned: false });
        setShowForm(true);
    };

    const openEdit = (b: InvestorBroadcast) => {
        setEditing(b);
        setForm({ id: b.id, title: b.title, body: b.body, category: b.category, pinned: b.pinned });
        setShowForm(true);
    };

    const handleSave = async () => {
        if (!form.title.trim() || !form.body.trim()) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Title and body are required.' });
            return;
        }
        setIsSaving(true);
        const res = await saveBroadcastAction(await getIdTokenOrThrow(), { ...form, publishedAt: editing?.publishedAt });
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: editing ? 'Broadcast updated' : 'Broadcast published' });
            setShowForm(false);
            refresh();
        }
        setIsSaving(false);
    };

    const handleDelete = async (id: string) => {
        setIsSaving(true);
        const res = await deleteBroadcastAction(await getIdTokenOrThrow(), id);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Broadcast deleted' });
            refresh();
        }
        setIsSaving(false);
    };

    if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">{broadcasts.length} broadcast{broadcasts.length !== 1 ? 's' : ''}</p>
                <Button size="sm" onClick={openAdd}>
                    <Plus className="h-4 w-4 mr-2" />New Broadcast
                </Button>
            </div>

            <AnimatePresence>
                {showForm && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                        <Card className="border-primary/30 bg-primary/5">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm">{editing ? 'Edit Broadcast' : 'New Broadcast'}</CardTitle>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowForm(false)}><X className="h-3.5 w-3.5" /></Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label className="text-xs">Title *</Label>
                                        <Input placeholder="e.g. Phase 4 Live Streaming kicked off!" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Category</Label>
                                        <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v as InvestorBroadcast['category'] }))}>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                {CATEGORY_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1.5 flex items-end">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={form.pinned}
                                                onChange={e => setForm(f => ({ ...f, pinned: e.target.checked }))}
                                                className="rounded"
                                            />
                                            <span className="text-sm flex items-center gap-1">
                                                <Pin className="h-3.5 w-3.5 text-amber-500" />Pin to top
                                            </span>
                                        </label>
                                    </div>
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label className="text-xs">Body *</Label>
                                        <Textarea placeholder="Write the update…" className="min-h-[90px] resize-none" value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Button size="sm" onClick={handleSave} disabled={isSaving}>
                                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                                        {editing ? 'Update' : 'Publish'}
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            {broadcasts.length === 0 ? (
                <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No broadcasts yet. Publish your first investor update above.</CardContent></Card>
            ) : (
                <div className="space-y-2">
                    {broadcasts.map(b => {
                        const cat = CATEGORY_OPTIONS.find(o => o.value === b.category);
                        const CatIcon = cat?.icon ?? Megaphone;
                        return (
                            <Card key={b.id} className={cn('bg-muted/20', b.pinned && 'border-amber-500/30 bg-amber-500/5')}>
                                <CardContent className="pt-4 pb-4">
                                    <div className="flex items-start gap-3">
                                        <CatIcon className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <p className="font-semibold text-sm">{b.title}</p>
                                                {b.pinned && <Pin className="h-3 w-3 text-amber-500" />}
                                                <span className="text-[10px] text-muted-foreground ml-auto">{format(new Date(b.publishedAt), 'dd MMM yyyy')}</span>
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{b.body}</p>
                                        </div>
                                        <div className="flex gap-1 flex-shrink-0">
                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(b)}><Pencil className="h-3.5 w-3.5" /></Button>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(b.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ─── Feature 5: Cap Table Tab ─────────────────────────────────────────────────

const CAP_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444', '#06b6d4', '#f97316'];

function CapTableTab() {
    const { toast } = useToast();
    const [investors, setInvestors] = useState<InvestorUser[]>([]);
    const [authorizedShares, setAuthorizedShares] = useState(100);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        Promise.all([getIdTokenOrThrow().then(t => getInvestorListAction(t)), getIdTokenOrThrow().then(t => getHubSettingsAction(t))]).then(([invRes, settingsRes]) => {
            setInvestors(invRes.investors ?? []);
            if (settingsRes.settings?.authorizedShares) {
                setAuthorizedShares(settingsRes.settings.authorizedShares);
            }
            setIsLoading(false);
        });
    }, []);

    const handleSaveCap = async () => {
        setIsSaving(true);
        const res = await saveHubCapAction(await getIdTokenOrThrow(), authorizedShares);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Authorized shares updated' });
        }
        setIsSaving(false);
    };

    if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

    const totalIssued = investors.reduce((s, i) => s + i.sharesOwned, 0);
    const available = Math.max(0, authorizedShares - totalIssued);
    const issuedPct = authorizedShares > 0 ? Math.round((totalIssued / authorizedShares) * 100) : 0;

    const pieData = [
        ...investors.filter(i => i.sharesOwned > 0).map(i => ({ name: i.displayName, value: i.sharesOwned })),
        ...(available > 0 ? [{ name: 'Available', value: available }] : []),
    ];


    return (
        <div className="space-y-6">
            {/* Cap configuration */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2"><Settings2 className="h-4 w-4" />Authorized Share Cap</CardTitle>
                    <CardDescription>The maximum number of shares that can be issued.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-end gap-3 max-w-xs">
                        <div className="flex-1 space-y-1.5">
                            <Label className="text-xs">Authorized Shares</Label>
                            <Input type="number" min="1" value={authorizedShares} onChange={e => setAuthorizedShares(parseInt(e.target.value) || 1)} />
                        </div>
                        <Button size="sm" onClick={handleSaveCap} disabled={isSaving}>
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Summary bar */}
            <div className="grid sm:grid-cols-3 gap-4">
                {[
                    { label: 'Total Issued', value: totalIssued, color: 'text-amber-500' },
                    { label: 'Authorized Cap', value: authorizedShares, color: 'text-foreground' },
                    { label: 'Available', value: available, color: 'text-emerald-500' },
                ].map(s => (
                    <Card key={s.label} className="p-4">
                        <p className="text-xs text-muted-foreground">{s.label}</p>
                        <p className={cn('text-2xl font-bold mt-1', s.color)}>{s.value}</p>
                    </Card>
                ))}
            </div>

            {/* Issuance progress */}
            <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Issued</span><span>{issuedPct}%</span>
                </div>
                <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-700" style={{ width: `${issuedPct}%` }} />
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Donut chart */}
                {pieData.length > 0 && (
                    <Card className="p-4">
                        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Equity Distribution</p>
                        <div className="h-52">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                                        {pieData.map((_, i) => (
                                            <Cell key={i} fill={i === pieData.length - 1 && available > 0 ? '#374151' : CAP_COLORS[i % CAP_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '11px' }}
                                        formatter={(v: number, name: string) => [`${v} shares (${authorizedShares > 0 ? Math.round((v / authorizedShares) * 100) : 0}%)`, name]}
                                    />
                                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                )}

                {/* Per-investor table */}
                <Card className="overflow-hidden">
                    <CardContent className="p-0">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/30">
                                    <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Investor</th>
                                    <th className="text-right px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shares</th>
                                    <th className="text-right px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">%</th>
                                </tr>
                            </thead>
                            <tbody>
                                {investors.map((inv, i) => (
                                    <tr key={inv.uid} className="border-b last:border-0 hover:bg-muted/20">
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center gap-2">
                                                <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: CAP_COLORS[i % CAP_COLORS.length] }} />
                                                <span className="text-xs font-medium truncate max-w-[120px]">{inv.displayName}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-semibold">{inv.sharesOwned}</td>
                                        <td className="px-4 py-2.5 text-right text-muted-foreground text-xs">
                                            {authorizedShares > 0 ? Math.round((inv.sharesOwned / authorizedShares) * 100) : 0}%
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

// ─── App Releases Tab ─────────────────────────────────────────────────────────

const EMPTY_RELEASE: Omit<AppRelease, 'id'> = {
    version: '',
    buildNumber: '',
    platform: 'android',
    releaseDate: new Date().toISOString().split('T')[0],
    summary: '',
    changelog: '',
    downloadURL: '',
    isLatest: false,
};

function AppReleasesTab() {
    const { toast } = useToast();
    const [releases, setReleases] = useState<AppRelease[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [editing, setEditing] = useState<(Omit<AppRelease, 'id'> & { id?: string }) | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const loadReleases = useCallback(async () => {
        const res = await getAppReleasesAction(await getIdTokenOrThrow());
        if (res.releases) setReleases(res.releases);
        setIsLoading(false);
    }, []);

    useEffect(() => { loadReleases(); }, [loadReleases]);

    const handleSave = async () => {
        if (!editing) return;
        if (!editing.version.trim()) {
            toast({ variant: 'destructive', title: 'Version is required' });
            return;
        }
        setIsSaving(true);
        const res = await saveAppReleaseAction(await getIdTokenOrThrow(), editing);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: editing.id ? 'Release updated' : 'Release published' });
            setEditing(null);
            await loadReleases();
        }
        setIsSaving(false);
    };

    const handleDelete = async (id: string) => {
        const res = await deleteAppReleaseAction(await getIdTokenOrThrow(), id);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Release deleted' });
            setReleases(r => r.filter(x => x.id !== id));
        }
    };

    const platformColor: Record<AppRelease['platform'], string> = {
        android: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
        ios: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/25',
        both: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/25',
    };

    const platformLabel: Record<AppRelease['platform'], string> = {
        android: 'Android',
        ios: 'iOS',
        both: 'Android & iOS',
    };

    if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

    return (
        <div className="space-y-6">
            {/* Form card */}
            <AnimatePresence>
                {editing && (
                    <motion.div
                        key="form"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                    >
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Package className="h-4 w-4 text-violet-500" />
                                            {editing.id ? 'Edit Release' : 'New Release'}
                                        </CardTitle>
                                        <CardDescription className="text-xs mt-0.5">
                                            {editing.id ? `Editing v${editing.version}` : 'Publish a new app release to investors'}
                                        </CardDescription>
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditing(null)}>
                                        <X className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid sm:grid-cols-3 gap-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Version *</Label>
                                        <Input
                                            value={editing.version}
                                            onChange={e => setEditing(s => s && ({ ...s, version: e.target.value }))}
                                            placeholder="e.g. 2.4.1"
                                            className="text-xs font-mono"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Build Number</Label>
                                        <Input
                                            value={editing.buildNumber ?? ''}
                                            onChange={e => setEditing(s => s && ({ ...s, buildNumber: e.target.value }))}
                                            placeholder="e.g. 241"
                                            className="text-xs font-mono"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Platform</Label>
                                        <Select
                                            value={editing.platform}
                                            onValueChange={v => setEditing(s => s && ({ ...s, platform: v as AppRelease['platform'] }))}
                                        >
                                            <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="android">Android</SelectItem>
                                                <SelectItem value="ios">iOS</SelectItem>
                                                <SelectItem value="both">Android & iOS</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Release Date</Label>
                                        <Input
                                            type="date"
                                            value={editing.releaseDate}
                                            onChange={e => setEditing(s => s && ({ ...s, releaseDate: e.target.value }))}
                                            className="text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Download URL</Label>
                                        <Input
                                            value={editing.downloadURL ?? ''}
                                            onChange={e => setEditing(s => s && ({ ...s, downloadURL: e.target.value }))}
                                            placeholder="https://..."
                                            className="text-xs"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Summary (What&apos;s New)</Label>
                                    <Input
                                        value={editing.summary}
                                        onChange={e => setEditing(s => s && ({ ...s, summary: e.target.value }))}
                                        placeholder="Short description shown to investors"
                                        className="text-xs"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Full Changelog</Label>
                                    <Textarea
                                        value={editing.changelog}
                                        onChange={e => setEditing(s => s && ({ ...s, changelog: e.target.value }))}
                                        placeholder={'• Bug fixes and performance improvements\n• New feature added\n• Crash on launch fixed'}
                                        rows={5}
                                        className="text-xs font-mono"
                                    />
                                </div>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="checkbox"
                                        id="isLatest"
                                        checked={editing.isLatest}
                                        onChange={e => setEditing(s => s && ({ ...s, isLatest: e.target.checked }))}
                                        className="rounded border-border"
                                    />
                                    <Label htmlFor="isLatest" className="text-xs cursor-pointer">
                                        Mark as latest release{' '}
                                        <span className="text-muted-foreground">(replaces the current &quot;Latest&quot; badge)</span>
                                    </Label>
                                </div>
                                <div className="flex justify-end gap-2 pt-2 border-t">
                                    <Button variant="outline" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
                                    <Button size="sm" onClick={handleSave} disabled={isSaving}>
                                        {isSaving
                                            ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                                            : <Save className="h-3.5 w-3.5 mr-1.5" />
                                        }
                                        {editing.id ? 'Save Changes' : 'Publish Release'}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Releases list */}
            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-base flex items-center gap-2">
                                <Smartphone className="h-4 w-4 text-violet-500" />
                                App Releases
                            </CardTitle>
                            <CardDescription className="text-xs mt-0.5">
                                {releases.length} release{releases.length !== 1 ? 's' : ''} published
                            </CardDescription>
                        </div>
                        <Button size="sm" onClick={() => setEditing({ ...EMPTY_RELEASE })} disabled={!!editing}>
                            <Plus className="h-3.5 w-3.5 mr-1.5" />
                            Add Release
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {releases.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground text-sm">
                            No releases yet. Click &quot;Add Release&quot; to publish the first one.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {releases.map((release, i) => (
                                <motion.div
                                    key={release.id}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="rounded-xl border overflow-hidden"
                                >
                                    <div className="flex items-center gap-4 px-4 py-3 bg-card">
                                        <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-violet-500/20 to-indigo-500/10 flex items-center justify-center flex-shrink-0">
                                            <Package className="h-5 w-5 text-violet-500" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-mono text-sm font-bold">v{release.version}</span>
                                                {release.buildNumber && (
                                                    <span className="text-[10px] text-muted-foreground font-mono">b{release.buildNumber}</span>
                                                )}
                                                <Badge className={cn('text-[10px] border', platformColor[release.platform])}>
                                                    {platformLabel[release.platform]}
                                                </Badge>
                                                {release.isLatest && (
                                                    <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[10px]">
                                                        Latest
                                                    </Badge>
                                                )}
                                                <span className="text-[10px] text-muted-foreground ml-auto whitespace-nowrap">
                                                    {format(new Date(release.releaseDate), 'MMM d, yyyy')}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-0.5 truncate">{release.summary}</p>
                                        </div>
                                        <div className="flex items-center gap-1 flex-shrink-0">
                                            {release.changelog && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    title="View changelog"
                                                    onClick={() => setExpandedId(expandedId === release.id ? null : release.id)}
                                                >
                                                    <ScrollText className="h-3.5 w-3.5" />
                                                </Button>
                                            )}
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7"
                                                title="Edit"
                                                onClick={() => setEditing({ ...release })}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                                                title="Delete"
                                                onClick={() => handleDelete(release.id)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                    {expandedId === release.id && release.changelog && (
                                        <div className="px-4 py-3 border-t bg-muted/20">
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Changelog</p>
                                            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                                                {release.changelog}
                                            </p>
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

// ─── Certificate Settings Tab ─────────────────────────────────────────────────

function CertificateSettingsTab() {
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [settings, setSettings] = useState<Pick<HubSettings,
        'companyName' | 'companyNIT' | 'companyTagline' | 'certificateBodyText' |
        'representativeName' | 'representativeTitle' | 'representativeCC' |
        'secretaryName' | 'secretaryCC'
    >>({
        companyName: '', companyNIT: '', companyTagline: '',
        certificateBodyText: '', representativeName: '', representativeTitle: 'Representante Legal',
        representativeCC: '', secretaryName: '', secretaryCC: '',
    });

    useEffect(() => {
        getIdTokenOrThrow().then(t => getHubSettingsAction(t)).then(res => {
            if (res.settings) {
                setSettings({
                    companyName:         res.settings.companyName         ?? '',
                    companyNIT:          res.settings.companyNIT          ?? '',
                    companyTagline:      res.settings.companyTagline      ?? '',
                    certificateBodyText: res.settings.certificateBodyText ?? '',
                    representativeName:  res.settings.representativeName  ?? '',
                    representativeTitle: res.settings.representativeTitle ?? 'Representante Legal',
                    representativeCC:    res.settings.representativeCC    ?? '',
                    secretaryName:       res.settings.secretaryName       ?? '',
                    secretaryCC:         res.settings.secretaryCC         ?? '',
                });
            }
            setIsLoading(false);
        });
    }, []);

    const field = (label: string, key: keyof typeof settings, placeholder?: string, textarea?: boolean) => (
        <div className="space-y-1.5">
            <Label className="text-xs">{label}</Label>
            {textarea ? (
                <Textarea
                    value={settings[key] ?? ''}
                    onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                    placeholder={placeholder}
                    rows={4}
                    className="text-xs"
                />
            ) : (
                <Input
                    value={settings[key] ?? ''}
                    onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="text-xs"
                />
            )}
        </div>
    );

    const handleSave = async () => {
        setIsSaving(true);
        const res = await saveCertificateSettingsAction(await getIdTokenOrThrow(), settings);
        if (res.error) {
            toast({ variant: 'destructive', title: 'Error', description: res.error });
        } else {
            toast({ title: 'Certificate settings saved' });
        }
        setIsSaving(false);
    };

    if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

    return (
        <div className="space-y-6">
            {/* Company info */}
            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-sm flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Issuing Company
                        </CardTitle>
                        <Button size="sm" onClick={handleSave} disabled={isSaving}>
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                            Save All
                        </Button>
                    </div>
                    <CardDescription>These values appear on every investor's share certificate.</CardDescription>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-4">
                    {field('Company Name', 'companyName', 'e.g. Premium Select Naturals S.A.S.')}
                    {field('NIT', 'companyNIT', 'e.g. 901995475-2')}
                    {field('Legal Entity Description', 'companyTagline', 'Sociedad por Acciones Simplificada de BIC')}
                    <div className="sm:col-span-2">
                        {field('Certificate Body Text', 'certificateBodyText',
                            'Este título certifica la participación accionaria…', true)}
                    </div>
                </CardContent>
            </Card>

            {/* Signatories */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                        <Settings2 className="h-4 w-4" />
                        Authorized Signatories
                    </CardTitle>
                    <CardDescription>Names and IDs shown in the signature section of the certificate.</CardDescription>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-4">
                    {field('Representative Name', 'representativeName', 'Eduardo Alexander Jaimes Arévalo')}
                    {field('Representative Title', 'representativeTitle', 'Representante Legal')}
                    {field('Representative C.C.', 'representativeCC', '7316522')}
                    {field('Secretary Name', 'secretaryName', 'María Margarita Becerra')}
                    {field('Secretary C.C.', 'secretaryCC', '52884689')}
                </CardContent>
            </Card>
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminInvestorsPage() {
    return (
        <RoleBasedGuard feature="Billing">
            <div className="space-y-6 max-w-5xl">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center shadow-md shadow-amber-500/20">
                        <TrendingUp className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Investors Admin</h1>
                        <p className="text-sm text-muted-foreground">Manage investor profiles, project status, and terms</p>
                    </div>
                </div>

                <Tabs defaultValue="accounting">
                    <TabsList className="grid grid-cols-8 w-full max-w-4xl">
                        <TabsTrigger value="accounting">Accounting</TabsTrigger>
                        <TabsTrigger value="status">Project Status</TabsTrigger>
                        <TabsTrigger value="terms">Terms CMS</TabsTrigger>
                        <TabsTrigger value="roles">Role Access</TabsTrigger>
                        <TabsTrigger value="broadcasts">Broadcasts</TabsTrigger>
                        <TabsTrigger value="captable">Cap Table</TabsTrigger>
                        <TabsTrigger value="certificate">Certificate</TabsTrigger>
                        <TabsTrigger value="releases">App Releases</TabsTrigger>
                    </TabsList>

                    <TabsContent value="accounting" className="mt-6">
                        <AccountingTab />
                    </TabsContent>
                    <TabsContent value="status" className="mt-6">
                        <ProjectStatusTab />
                    </TabsContent>
                    <TabsContent value="terms" className="mt-6">
                        <TermsCMSTab />
                    </TabsContent>
                    <TabsContent value="roles" className="mt-6">
                        <RoleAssignmentTab />
                    </TabsContent>
                    <TabsContent value="broadcasts" className="mt-6">
                        <BroadcastsCMSTab />
                    </TabsContent>
                    <TabsContent value="captable" className="mt-6">
                        <CapTableTab />
                    </TabsContent>
                    <TabsContent value="certificate" className="mt-6">
                        <CertificateSettingsTab />
                    </TabsContent>
                    <TabsContent value="releases" className="mt-6">
                        <AppReleasesTab />
                    </TabsContent>
                </Tabs>
            </div>
        </RoleBasedGuard>
    );
}
