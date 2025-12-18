import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { SummaryForm } from './_components/summary-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Zap } from 'lucide-react';

export default function AiSummaryPage() {
  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Farmer', 'Moderator']}>
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
         <SummaryForm />
        </div>
        <Card>
           <CardHeader>
             <CardTitle className="flex items-center gap-2">
                <Zap /> How it Works
             </CardTitle>
             <CardDescription>
                Get a quick summary of the latest community discussions.
             </CardDescription>
           </CardHeader>
           <CardContent className="text-sm text-muted-foreground space-y-4">
              <p>
                <strong>1. Select a Topic:</strong> Choose a specific topic from the dropdown to focus the summary, or leave it as "All Topics" to get a broad overview of everything being discussed.
              </p>
              <p>
                <strong>2. Generate Summary:</strong> Click the "Summarize Feed" button. The AI will read through the latest posts for your selected topic.
              </p>
               <p>
                <strong>3. Get Insights:</strong> The AI will provide a concise summary, highlighting the key points, most talked-about issues, and overall sentiment of the conversation.
              </p>
               <p className="text-xs pt-4 border-t">
                This is a great way to quickly catch up on what's happening in the community without having to read every single post.
              </p>
           </CardContent>
        </Card>
      </div>
    </RoleBasedGuard>
  );
}

