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
import { Loader2, Sparkles, AlertTriangle, Send, Mail } from 'lucide-react';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { generateReEngagementMessageAction } from './actions';
import { Textarea } from '@/components/ui/textarea';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  userName: z.string().min(1, 'Please enter a user name.'),
  userTopics: z.string().min(1, 'Please enter at least one topic of interest.'),
});

export default function EngagementHelperPage() {
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userName: '',
      userTopics: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);
    setGeneratedMessage(null);

    try {
      const result = await generateReEngagementMessageAction(await getIdTokenOrThrow(), values);
      if (result.error) {
        setError(result.error);
      } else if (result.message) {
        setGeneratedMessage(result.message);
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
                <Send className="h-6 w-6" />
                AI Engagement Helper
              </CardTitle>
              <CardDescription>
                Generate a personalized re-engagement notification for a user based on their interests.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="userName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>User's Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Juan Valdez" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="userTopics"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>User's Topics of Interest</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Coffee, Pest Control" {...field} />
                        </FormControl>
                         <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    Generate Message
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {isSubmitting && (
            <Card>
              <CardContent className="p-6 flex flex-col items-center justify-center text-center text-muted-foreground space-y-4 h-64">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="font-medium">AI is crafting a personalized message...</p>
                <p className="text-sm">This involves finding relevant posts and generating text.</p>
              </CardContent>
            </Card>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Generation Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {generatedMessage && (
            <Card className="bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Mail className="h-6 w-6 text-primary" />
                  Generated Notification
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  readOnly
                  value={generatedMessage}
                  className="h-48 bg-background"
                />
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
              <strong>1. Provide Context:</strong> Enter the user's name and their known topics of interest.
            </p>
            <p>
              <strong>2. Fetch Relevant Content:</strong> The AI uses a tool to search for recent, popular posts in the community feed that match the user's interests.
            </p>
            <p>
              <strong>3. Generate Message:</strong> Gemini crafts a friendly and personalized message, mentioning the user by name and suggesting a specific, relevant post to draw them back into the conversation.
            </p>
            <p className="text-xs pt-4 border-t">
              This tool can be used manually by community managers or integrated into an automated system to re-engage users who are showing signs of inactivity.
            </p>
          </CardContent>
        </Card>
      </div>
    </RoleBasedGuard>
  );
}

