
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CheckCircle, Loader2 } from 'lucide-react';
import { updateReportStatusAction } from '@/app/actions/report-actions';
import { useToast } from '@/hooks/use-toast';

interface UpdateReportStatusButtonProps {
  reportId: string;
  currentStatus: 'new' | 'reviewed' | 'resolved';
}

export function UpdateReportStatusButton({ reportId, currentStatus }: UpdateReportStatusButtonProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  const handleUpdate = async (newStatus: 'new' | 'reviewed' | 'resolved') => {
    if (newStatus === currentStatus) return;
    setIsUpdating(true);
    const result = await updateReportStatusAction(reportId, newStatus);
    if (result.error) {
      toast({ variant: 'destructive', title: 'Error', description: result.error });
    } else {
      toast({ title: 'Status Updated', description: `Report marked as ${newStatus}.` });
    }
    setIsUpdating(false);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm" disabled={isUpdating}>
          {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
          Update Status
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => handleUpdate('new')} disabled={currentStatus === 'new'}>
          Mark as New
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleUpdate('reviewed')} disabled={currentStatus === 'reviewed'}>
          Mark as Reviewed
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleUpdate('resolved')} disabled={currentStatus === 'resolved'}>
          Mark as Resolved
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

