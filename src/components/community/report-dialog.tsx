
'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createReportAction } from '@/app/actions/report-actions';
import { usePermissions } from '@/hooks/use-permissions';

const reportReasons = [
  'Spam',
  'Harassment',
  'Hate Speech',
  'Misinformation',
  'Nudity or sexual content',
  'Violence',
  'Intellectual property violation',
  'Self-harm',
  'Illegal goods or services',
  'Impersonation',
  'Other',
];

const formSchema = z.object({
  reason: z.string({ required_error: 'Please select a reason for reporting.' }),
  customReason: z.string().optional(),
}).refine(data => {
  if (data.reason === 'Other') {
    return data.customReason && data.customReason.trim().length > 0;
  }
  return true;
}, {
  message: 'Please provide a reason in the text box.',
  path: ['customReason'],
});

interface ReportDialogProps {
  type: 'post' | 'comment';
  contentId: string;
  postId: string;
  reportedUserId: string;
  children: React.ReactNode;
}

export function ReportDialog({ type, contentId, postId, reportedUserId, children }: ReportDialogProps) {
  const { user } = useUser();
  const { hasCommunityAction } = usePermissions();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const t = useTranslations('community.report');
  const tr = useTranslations('community.report.reasons');
  const tc = useTranslations('common');
  // Same rules as formSchema, with messages in the member's language (stored reasons stay English)
  const localizedSchema = useMemo(() => z.object({
    reason: z.string({ required_error: t('selectReason') }),
    customReason: z.string().optional(),
  }).refine(data => data.reason !== 'Other' || !!data.customReason?.trim(), {
    message: t('specifyMissing'),
    path: ['customReason'],
  }), [t]);

  // All hooks must be called before any early returns
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(localizedSchema),
    defaultValues: { reason: '', customReason: '' },
  });

  const selectedReason = form.watch('reason');

  // Check if user has report permission
  const canReport = hasCommunityAction('report');

  // If user doesn't have report permission, don't render the trigger
  if (!canReport) {
    return null;
  }

  const handleOpenChange = (open: boolean) => {
    if (open) {
      form.reset();
      setError(null);
    }
    setIsOpen(open);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      setError(t('login'));
      return;
    }
    setError(null);
    try {
      const result = await createReportAction({
        ...values,
        idToken: await user.getIdToken(),
        type,
        contentId,
        postId,
        reportedUserId,
      });

      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: t('submitted'),
          description: t('submittedBody'),
        });
        setIsOpen(false);
      }
    } catch (e: any) {
      setError(e.message || tc('unexpectedError'));
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert /> {t('title')}
          </DialogTitle>
          <DialogDescription>
            {t('body', { type: type === 'post' ? t('typePost') : type === 'comment' ? t('typeComment') : t('typeOther') })}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-6">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{tc('error')}</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>{t('reason')}</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-1"
                    >
                      {reportReasons.map(reason => (
                        <FormItem key={reason} className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value={reason} />
                          </FormControl>
                          <FormLabel className="font-normal">{tr.has(reason) ? tr(reason) : reason}</FormLabel>
                        </FormItem>
                      ))}
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {selectedReason === 'Other' && (
              <FormField
                control={form.control}
                name="customReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('specify')}</FormLabel>
                    <FormControl>
                      <Textarea placeholder={t('details')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={form.formState.isSubmitting}>{tc('cancel')}</Button>
              </DialogClose>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('submit')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

