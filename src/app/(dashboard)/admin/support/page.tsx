'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    MessageSquare,
    RefreshCw,
    Clock,
    CheckCircle,
    AlertCircle,
    XCircle,
    Mail,
    User,
    Calendar,
    Loader2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
    getSupportRequestsAction,
    updateSupportRequestStatusAction,
} from '@/app/actions/support-actions';
import { format } from 'date-fns';
import { getIdTokenOrThrow } from '@/firebase/id-token';

type SupportStatus = 'pending' | 'in_progress' | 'resolved' | 'closed';

interface SupportRequest {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: SupportStatus;
    createdAt: Date;
    updatedAt: Date;
}

const statusConfig: Record<SupportStatus, { label: string; icon: React.ReactNode; color: string }> = {
    pending: {
        label: 'Pending',
        icon: <Clock className="h-4 w-4" />,
        color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    },
    in_progress: {
        label: 'In Progress',
        icon: <AlertCircle className="h-4 w-4" />,
        color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    },
    resolved: {
        label: 'Resolved',
        icon: <CheckCircle className="h-4 w-4" />,
        color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    },
    closed: {
        label: 'Closed',
        icon: <XCircle className="h-4 w-4" />,
        color: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-900/30 dark:text-zinc-400',
    },
};

export default function AdminSupportPage() {
    const { toast } = useToast();
    const [requests, setRequests] = useState<SupportRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState<SupportRequest | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [filterStatus, setFilterStatus] = useState<SupportStatus | 'all'>('all');

    const fetchRequests = async () => {
        setIsLoading(true);
        try {
            const result = await getSupportRequestsAction(await getIdTokenOrThrow());
            if (result.requests) {
                setRequests(result.requests as SupportRequest[]);
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to fetch support requests',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const handleStatusUpdate = async (requestId: string, newStatus: SupportStatus) => {
        setIsUpdating(true);
        try {
            const result = await updateSupportRequestStatusAction(await getIdTokenOrThrow(), requestId, newStatus);
            if (result.success) {
                setRequests(prev =>
                    prev.map(r => (r.id === requestId ? { ...r, status: newStatus } : r))
                );
                toast({
                    title: 'Status Updated',
                    description: `Request marked as ${statusConfig[newStatus].label}`,
                });
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to update status',
                variant: 'destructive',
            });
        } finally {
            setIsUpdating(false);
        }
    };

    const filteredRequests = requests.filter(r =>
        filterStatus === 'all' ? true : r.status === filterStatus
    );

    const stats = {
        total: requests.length,
        pending: requests.filter(r => r.status === 'pending').length,
        inProgress: requests.filter(r => r.status === 'in_progress').length,
        resolved: requests.filter(r => r.status === 'resolved').length,
    };

    return (
        <RoleBasedGuard feature="Users">
            <div className="container mx-auto py-8 space-y-8">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3">
                            <MessageSquare className="h-8 w-8 text-emerald-600" />
                            Support Requests
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Manage and respond to user support requests
                        </p>
                    </div>
                    <Button onClick={fetchRequests} variant="outline" disabled={isLoading}>
                        <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { label: 'Total Requests', value: stats.total, color: 'text-zinc-600' },
                        { label: 'Pending', value: stats.pending, color: 'text-yellow-600' },
                        { label: 'In Progress', value: stats.inProgress, color: 'text-blue-600' },
                        { label: 'Resolved', value: stats.resolved, color: 'text-green-600' },
                    ].map((stat, i) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                        >
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardDescription>{stat.label}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>

                {/* Filter & Table */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>All Requests</CardTitle>
                            <CardDescription>Click on a request to view details</CardDescription>
                        </div>
                        <Select
                            value={filterStatus}
                            onValueChange={(v) => setFilterStatus(v as SupportStatus | 'all')}
                        >
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="in_progress">In Progress</SelectItem>
                                <SelectItem value="resolved">Resolved</SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                            </SelectContent>
                        </Select>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-[500px]">
                            {isLoading ? (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                                </div>
                            ) : filteredRequests.length === 0 ? (
                                <div className="text-center py-12 text-muted-foreground">
                                    <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                    <p>No support requests found</p>
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Subject</TableHead>
                                            <TableHead>From</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredRequests.map((request) => (
                                            <TableRow
                                                key={request.id}
                                                className="cursor-pointer hover:bg-muted/50"
                                                onClick={() => setSelectedRequest(request)}
                                            >
                                                <TableCell>
                                                    <Badge
                                                        variant="secondary"
                                                        className={`gap-1 ${statusConfig[request.status].color}`}
                                                    >
                                                        {statusConfig[request.status].icon}
                                                        {statusConfig[request.status].label}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="font-medium max-w-[200px] truncate">
                                                    {request.subject}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <User className="h-4 w-4 text-muted-foreground" />
                                                        {request.name}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {format(new Date(request.createdAt), 'MMM d, yyyy')}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Select
                                                        value={request.status}
                                                        onValueChange={(v) => {
                                                            handleStatusUpdate(request.id, v as SupportStatus);
                                                        }}
                                                    >
                                                        <SelectTrigger
                                                            className="w-[130px]"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="pending">Pending</SelectItem>
                                                            <SelectItem value="in_progress">In Progress</SelectItem>
                                                            <SelectItem value="resolved">Resolved</SelectItem>
                                                            <SelectItem value="closed">Closed</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </ScrollArea>
                    </CardContent>
                </Card>

                {/* Detail Dialog */}
                <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
                    <DialogContent className="max-w-2xl">
                        {selectedRequest && (
                            <>
                                <DialogHeader>
                                    <div className="flex items-center justify-between">
                                        <DialogTitle className="text-xl">{selectedRequest.subject}</DialogTitle>
                                        <Badge
                                            variant="secondary"
                                            className={`gap-1 ${statusConfig[selectedRequest.status].color}`}
                                        >
                                            {statusConfig[selectedRequest.status].icon}
                                            {statusConfig[selectedRequest.status].label}
                                        </Badge>
                                    </div>
                                    <DialogDescription className="flex items-center gap-4 pt-2">
                                        <span className="flex items-center gap-1">
                                            <User className="h-4 w-4" />
                                            {selectedRequest.name}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Mail className="h-4 w-4" />
                                            {selectedRequest.email}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Calendar className="h-4 w-4" />
                                            {format(new Date(selectedRequest.createdAt), 'PPpp')}
                                        </span>
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="mt-4">
                                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Message</h4>
                                    <div className="bg-muted/50 rounded-lg p-4 text-sm whitespace-pre-wrap">
                                        {selectedRequest.message}
                                    </div>
                                </div>
                                <div className="flex justify-between items-center mt-6">
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            window.open(`mailto:${selectedRequest.email}?subject=Re: ${selectedRequest.subject}`);
                                        }}
                                    >
                                        <Mail className="h-4 w-4 mr-2" />
                                        Reply via Email
                                    </Button>
                                    <Select
                                        value={selectedRequest.status}
                                        onValueChange={(v) => {
                                            handleStatusUpdate(selectedRequest.id, v as SupportStatus);
                                            setSelectedRequest({ ...selectedRequest, status: v as SupportStatus });
                                        }}
                                        disabled={isUpdating}
                                    >
                                        <SelectTrigger className="w-[150px]">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="in_progress">In Progress</SelectItem>
                                            <SelectItem value="resolved">Resolved</SelectItem>
                                            <SelectItem value="closed">Closed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </RoleBasedGuard>
    );
}
