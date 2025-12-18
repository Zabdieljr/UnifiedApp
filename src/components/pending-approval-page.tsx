
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock } from "lucide-react";

interface PendingApprovalPageProps {
    userName?: string | null;
}

export function PendingApprovalPage({ userName }: PendingApprovalPageProps) {
    return (
        <div className="flex items-center justify-center h-full">
            <Card className="w-full max-w-lg text-center">
                <CardHeader>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <Clock className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="mt-4">Account Pending Approval</CardTitle>
                    <CardDescription>
                        Welcome, {userName || 'User'}! Your account has been created successfully.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">
                        An administrator needs to approve your account before you can access the dashboard.
                        Please check back later. You will be able to log in once your account is activated.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}

