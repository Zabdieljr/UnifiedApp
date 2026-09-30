
import { ConsultantForm } from './_components/consultant-form';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Wand2 } from 'lucide-react';

export default function AiConsultantPage() {
  return (
    <RoleBasedGuard allowedRoles={['Admin', 'Advisor', 'Member', 'Moderator']}>
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
         <ConsultantForm />
        </div>
        <Card>
           <CardHeader>
             <CardTitle className="flex items-center gap-2">
                <Wand2 /> How it Works
             </CardTitle>
             <CardDescription>
                Provide details about your crop and location to get tailored advice from our AI.
             </CardDescription>
           </CardHeader>
           <CardContent className="text-sm text-muted-foreground space-y-4">
              <p>
                <strong>1. Region:</strong> Specify the geographical area of your farm (e.g., "Boyacá, Colombia") to get advice relevant to your local climate and soil conditions.
              </p>
              <p>
                <strong>2. Crop Type:</strong> Enter the crop you need help with (e.g., "Potato", "Coffee"). This helps the AI focus its knowledge base.
              </p>
               <p>
                <strong>3. Your Question:</strong> Be as specific as possible. Ask about pest control, fertilization schedules, disease symptoms, or anything else you need help with.
              </p>
               <p className="text-xs pt-4 border-t">
                The more detail you provide, the better and more accurate the AI's advice will be.
              </p>
           </CardContent>
        </Card>
      </div>
    </RoleBasedGuard>
  );
}

