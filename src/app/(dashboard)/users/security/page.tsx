
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, UserSearch, AlertTriangle, ShieldCheck, ShieldAlert, Monitor, Lock, KeyRound, ScrollText } from 'lucide-react';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { analyzeSecurityAction } from './actions';
import type { DetectThreatsOutput } from '@/ai/flows/detect-security-threats';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AuditLogViewer } from '@/components/security/audit-log-viewer';
import { SecurityAlertsFeed } from '@/components/security/security-alerts-feed';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  userId: z.string().min(1, 'Please enter a User ID.'),
});

const getThreatIcon = (threatType?: string) => {
  switch (threatType) {
    case 'Excessive Logins':
      return <Loader2 className="h-6 w-6 text-orange-500" />;
    case 'Unusual Time':
      return <Monitor className="h-6 w-6 text-yellow-500" />;
    default:
      return <ShieldCheck className="h-6 w-6 text-green-500" />;
  }
};

const getActionIcon = (action?: string) => {
  switch (action) {
    case 'Monitor User': return <Monitor className="h-4 w-4" />;
    case 'Temporarily Lock Account': return <Lock className="h-4 w-4" />;
    case 'Force Password Reset': return <KeyRound className="h-4 w-4" />;
    default: return <ShieldCheck className="h-4 w-4" />;
  }
}

export default function SecurityAnalysisPage() {
  const [analysisResult, setAnalysisResult] = useState<DetectThreatsOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { userId: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);
    setAnalysisResult(null);

    try {
      const result = await analyzeSecurityAction(await getIdTokenOrThrow(), values.userId);
      if (result.error) {
        setError(result.error);
      } else if (result.analysis) {
        setAnalysisResult(result.analysis);
      }
    } catch (e: any) {
      setError(e.message || 'An unexpected client-side error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <RoleBasedGuard allowedRoles={['Admin']}>
      <Tabs defaultValue="analysis" className="space-y-6">
        <TabsList>
          <TabsTrigger value="analysis" className="gap-2">
            <ShieldAlert className="h-4 w-4" />
            AI Threat Analysis
          </TabsTrigger>
          <TabsTrigger value="audit-log" className="gap-2">
            <ScrollText className="h-4 w-4" />
            Audit Log
          </TabsTrigger>
          <TabsTrigger value="alerts" className="gap-2">
            <AlertTriangle className="h-4 w-4" />
            Alerts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alerts">
          <SecurityAlertsFeed />
        </TabsContent>

        <TabsContent value="audit-log">
          <AuditLogViewer />
        </TabsContent>

        <TabsContent value="analysis">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldAlert className="h-6 w-6" />
                    Security Threat Analysis
                  </CardTitle>
                  <CardDescription>
                    Enter a User ID to analyze their login activity for potential threats.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="userId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>User ID</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter the User ID to analyze" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" disabled={isSubmitting} className="w-full">
                        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserSearch className="mr-2 h-4 w-4" />}
                        Analyze Login Activity
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>

              {isSubmitting && (
                <Card>
                  <CardContent className="p-6 flex flex-col items-center justify-center text-center text-muted-foreground space-y-4 h-64">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="font-medium">AI is analyzing login patterns...</p>
                    <p className="text-sm">Please wait while we check for anomalies.</p>
                  </CardContent>
                </Card>
              )}

              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Analysis Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {analysisResult && (
                <Card className={analysisResult.isThreat ? "border-destructive" : "border-green-500"}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      {analysisResult.isThreat ? (
                        <ShieldAlert className="h-6 w-6 text-destructive" />
                      ) : (
                        <ShieldCheck className="h-6 w-6 text-green-500" />
                      )}
                      Analysis Result: {analysisResult.isThreat ? 'Threat Detected' : 'No Threat Detected'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium">Justification:</p>
                      <p className="text-muted-foreground text-sm">{analysisResult.justification}</p>
                    </div>

                    {analysisResult.isThreat && (
                      <>
                        <Separator />
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">Threat Type:</p>
                          <Badge variant="destructive">{analysisResult.threatType}</Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">Recommended Action:</p>
                          <Badge variant="secondary" className="flex items-center gap-1.5">
                            {getActionIcon(analysisResult.recommendedAction)}
                            {analysisResult.recommendedAction}
                          </Badge>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}

            </div>
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>How It Works</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-4">
                <p>
                  <strong>1. Enter ID:</strong> Provide the ID of the user you want to investigate.
                </p>
                <p>
                  <strong>2. Analyze Logins:</strong> The system fetches the user's recent login history.
                </p>
                <p>
                  <strong>3. AI Threat Detection:</strong> This data is sent to an AI model trained to spot suspicious patterns, such as an unusually high number of logins in a short time or logins at odd hours.
                </p>
                <p>
                  <strong>4. Get Actionable Insights:</strong> The AI provides a threat assessment and suggests a course of action for the administrator, such as monitoring the account or forcing a password reset. A log of the threat is stored for auditing.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </RoleBasedGuard>
  );
}


