
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, UserSearch, AlertTriangle, Sparkles, User, UserCheck, UserX, ShieldQuestion } from 'lucide-react';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { analyzeUserActivityAction } from './actions';
import type { AnalyzeUserActivityOutput } from '@/ai/flows/analyze-user-activity';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  userId: z.string().min(1, 'Please enter a User ID.'),
});

const getClassificationIcon = (classification?: string) => {
  switch (classification) {
    case 'Power User':
      return <UserCheck className="h-6 w-6 text-green-500" />;
    case 'Normal User':
      return <User className="h-6 w-6 text-blue-500" />;
    case 'At-Risk':
      return <UserX className="h-6 w-6 text-orange-500" />;
    default:
      return <UserSearch className="h-6 w-6 text-muted-foreground" />;
  }
};

export default function UserAnalysisPage() {
  const searchParams = useSearchParams();
  const [analysisResult, setAnalysisResult] = useState<AnalyzeUserActivityOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userId: '',
    },
  });
  
  useEffect(() => {
    const userIdFromQuery = searchParams.get('userId');
    if (userIdFromQuery) {
      form.setValue('userId', userIdFromQuery);
    }
  }, [searchParams, form]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);
    setAnalysisResult(null);

    try {
      const result = await analyzeUserActivityAction(await getIdTokenOrThrow(), values.userId);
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserSearch className="h-6 w-6" />
                AI User Behavior Analysis
              </CardTitle>
              <CardDescription>
                Enter a User ID to analyze their activity and classify their behavior.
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
                          <Input placeholder="Enter the User ID from the users table" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    Analyze User
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {isSubmitting && (
            <Card>
              <CardContent className="p-6 flex flex-col items-center justify-center text-center text-muted-foreground space-y-4 h-64">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="font-medium">Our AI is analyzing the user's activity...</p>
                <p className="text-sm">This may take a moment. Please wait.</p>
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
            <Card className="bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  {getClassificationIcon(analysisResult.classification)}
                  Analysis Result
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">Behavior Classification:</p>
                    <Badge>{analysisResult.classification}</Badge>
                </div>
                 <div>
                    <p className="text-sm font-medium">Justification:</p>
                    <p className="text-muted-foreground text-sm">{analysisResult.justification}</p>
                 </div>
                 
                 {analysisResult.suggestedRole && (
                    <>
                        <Separator />
                        <div className="space-y-2">
                             <div className="flex items-center gap-2">
                                <ShieldQuestion className="h-5 w-5 text-primary"/>
                                <p className="text-sm font-medium">Suggested Role:</p>
                                <Badge variant="secondary">{analysisResult.suggestedRole}</Badge>
                            </div>
                            <div>
                                <p className="text-sm font-medium">Reason:</p>
                                <p className="text-muted-foreground text-sm">{analysisResult.suggestionReason}</p>
                            </div>
                        </div>
                    </>
                 )}
              </CardContent>
            </Card>
          )}

        </div>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>How it Works</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-4">
            <p>
              <strong>1. Enter ID:</strong> Copy a User ID from the main Users table.
            </p>
            <p>
              <strong>2. Analyze:</strong> The system fetches the last 30 days of the user's activity (logins, posts, etc.).
            </p>
            <p>
              <strong>3. AI Classification:</strong> This data is sent to a Gemini-powered AI model which classifies the user as a "Power User", "Normal User", or "At-Risk" based on their engagement patterns. It also suggests a role for pending users.
            </p>
            <p className="text-xs pt-4 border-t">
              The user's profile is then automatically updated with this classification, which can be used for targeted engagement or monitoring.
            </p>
          </CardContent>
        </Card>
      </div>
    </RoleBasedGuard>
  );
}

