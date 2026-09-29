'use client';

import { useEffect, useState } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShieldAlert, Eye, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { getReportsAction, type Report } from '@/app/actions/report-actions';
import { formatDistanceToNow } from 'date-fns';
import { UpdateReportStatusButton } from './_components/update-status-button';
import { getIdTokenOrThrow } from '@/firebase/id-token';

function getStatusVariant(status: string) {
    switch (status) {
        case 'new': return 'destructive';
        case 'reviewed': return 'default';
        case 'resolved': return 'secondary';
        default: return 'outline';
    }
}

// SECURITY: this page used to be a server component that was pre-rendered at build time, so the
// reports ended up in a static page anyone could fetch. It now loads them in the browser with
// the moderator's verified ID token.
export default function ModerationCenterPage() {
    const [reports, setReports] = useState<Report[] | undefined>(undefined);
    const [error, setError] = useState<string | undefined>(undefined);

    useEffect(() => {
        getIdTokenOrThrow()
            .then(token => getReportsAction(token))
            .then(result => {
                setReports(result.reports);
                setError(result.error);
            })
            .catch((e: Error) => setError(e.message));
    }, []);

    if (error) {
        return (
            <RoleBasedGuard allowedRoles={['Admin', 'Moderator']}>
                <Card>
                    <CardHeader>
                        <CardTitle>Error</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-destructive">{error}</p>
                    </CardContent>
                </Card>
            </RoleBasedGuard>
        );
    }

    return (
        <RoleBasedGuard allowedRoles={['Admin', 'Moderator']}>
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <ShieldAlert className="h-8 w-8 text-primary" />
                    <div>
                        <h1 className="text-2xl font-bold">Moderation Center</h1>
                        <p className="text-muted-foreground">Review and manage user-submitted reports.</p>
                    </div>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Pending Reports</CardTitle>
                        <CardDescription>
                            All user-submitted reports for posts and comments.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Reason</TableHead>
                                    <TableHead>Reporter</TableHead>
                                    <TableHead>Reported User</TableHead>
                                    <TableHead>Reported At</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {reports && reports.length > 0 ? (
                                    reports.map((report: Report) => (
                                        <TableRow key={report.id}>
                                            <TableCell className="font-medium capitalize">{report.type}</TableCell>
                                            <TableCell>{report.reason}</TableCell>
                                            <TableCell>{report.reporterId.substring(0, 8)}...</TableCell>
                                            <TableCell>{report.reportedUserId.substring(0, 8)}...</TableCell>
                                            <TableCell>
                                                {formatDistanceToNow(new Date(report.createdAt.seconds * 1000), { addSuffix: true })}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={getStatusVariant(report.status)}>{report.status}</Badge>
                                            </TableCell>
                                            <TableCell className="text-right flex justify-end gap-2">
                                                <Button asChild variant="outline" size="sm">
                                                    <Link href={`/community?post=${report.postId}`} target="_blank">
                                                        <Eye className="mr-2 h-4 w-4" /> View Content
                                                    </Link>
                                                </Button>
                                                <UpdateReportStatusButton reportId={report.id} currentStatus={report.status} />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No reports found. The community is clean!
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </RoleBasedGuard>
    );
}

