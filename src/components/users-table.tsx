
'use client';

import { useState, Fragment } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { UserActionsMenu } from '@/components/user-actions-menu';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { updateUserStatusAction } from '@/app/actions';
import { useUser } from '@/firebase';
import type { UserRecord } from 'firebase-admin/auth';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled } from '@/lib/brand/packs';
import { HelpCircle, ShieldAlert, ChevronDown, ChevronRight, MapPin, Leaf, Briefcase, Ghost } from 'lucide-react';
import { Button } from './ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';

export interface UserData extends Partial<UserRecord> {
  uid: string;
  role?: 'Admin' | 'Member' | 'Advisor' | 'Investor' | 'Moderator' | 'Regular' | 'Sponsor' | 'pending';
  lastSignInTime?: string;
  farmName?: string;
  farmLocation?: string;
  city?: string;
  country?: string;
  mainCrops?: string[];
  assignedAdvisorId?: string;
  lastContactDate?: { seconds: number; nanoseconds: number } | string;
  tags?: string[];
  suggestedRole?: string;
  suggestionReason?: string;
  securityFlag?: boolean;
  hasAuthRecord?: boolean;
}

interface UsersTableProps {
  users: UserData[];
}

const StatusToggle = ({ user, currentUser }: { user: UserData; currentUser: any }) => {
  const [isToggling, setIsToggling] = useState(false);
  const { toast } = useToast();

  const handleStatusChange = async (disabled: boolean) => {
    if (!currentUser) return;
    setIsToggling(true);

    try {
      const idToken = await currentUser.getIdToken();
      const result = await updateUserStatusAction({ uid: user.uid, disabled, idToken });

      if (result.error) {
        toast({ variant: 'destructive', title: 'Error', description: result.error });
      } else {
        toast({ title: 'Status Updated', description: `${user.displayName}'s account has been ${disabled ? 'disabled' : 'enabled'}.` });
        // The parent component will re-fetch data, so we don't need to manage state here.
      }
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <Switch
      checked={!user.disabled}
      onCheckedChange={(checked) => handleStatusChange(!checked)}
      disabled={isToggling}
      aria-label={`Toggle status for ${user.displayName}`}
    />
  );
};


export function UsersTable({ users }: UsersTableProps) {
  const { user: currentUser } = useUser();
  const { brand } = useBrand();
  const agriculture = isAgricultureEnabled(brand);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRow = (uid: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(uid)) {
        newSet.delete(uid);
      } else {
        newSet.add(uid);
      }
      return newSet;
    });
  };

  const getRoleVariant = (role?: string) => {
    switch (role) {
      case 'Admin':
        return 'destructive';
      case 'Advisor':
        return 'default';
      case 'pending':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getRoleName = (role?: string) => {
    return role || 'pending';
  };

  const getEngagementTagVariant = (tag?: string) => {
    switch (tag) {
      case 'Power User':
        return 'default';
      case 'At-Risk':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40px]"></TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Suggested Role</TableHead>
          <TableHead>Engagement</TableHead>
          <TableHead>Last Active</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.length > 0 ? (
          users.map((user) => {
            const isExpanded = expandedRows.has(user.uid);
            const hasFarmInfo = agriculture && (user.farmName || user.farmLocation || (user.mainCrops && user.mainCrops.length > 0));

            return (
              <Fragment key={user.uid}>
                <TableRow className={user.securityFlag ? 'bg-destructive/5' : ''}>
                  <TableCell className="w-[40px]">
                    {hasFarmInfo && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => toggleRow(user.uid)}
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">
                    <div className='flex items-center gap-2'>
                      {user.displayName}
                      {user.hasAuthRecord === false && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Ghost className="h-4 w-4 text-amber-500" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Firestore-only user — no Firebase Auth record.</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {user.securityFlag && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <ShieldAlert className="h-4 w-4 text-destructive" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Security threat detected for this user.</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{user.email || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant={getRoleVariant(user.role)}>
                      {getRoleName(user.role)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.suggestedRole ? (
                      <div className='flex items-center gap-2'>
                        <Badge variant="secondary">{user.suggestedRole}</Badge>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <HelpCircle className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{user.suggestionReason}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs">N/A</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {user.tags?.find(t => ['Power User', 'Normal User', 'At-Risk'].includes(t)) ? (
                      <Badge variant={getEngagementTagVariant(user.tags.find(t => ['Power User', 'Normal User', 'At-Risk'].includes(t)))}>
                        {user.tags.find(t => ['Power User', 'Normal User', 'At-Risk'].includes(t))}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">No analysis</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {user.lastSignInTime}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <StatusToggle user={user} currentUser={currentUser} />
                      <span className={user.disabled ? 'text-muted-foreground' : 'text-green-600'}>
                        {user.disabled ? 'Disabled' : 'Enabled'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <UserActionsMenu user={user} />
                  </TableCell>
                </TableRow>

                {/* Expandable Details Row */}
                {isExpanded && hasFarmInfo && (
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={9} className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        {user.farmName && (
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Farm:</span>
                            <span className="font-medium">{user.farmName}</span>
                          </div>
                        )}
                        {user.farmLocation && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Location:</span>
                            <span className="font-medium">{user.farmLocation}</span>
                          </div>
                        )}
                        {user.mainCrops && user.mainCrops.length > 0 && (
                          <div className="flex items-center gap-2">
                            <Leaf className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Crops:</span>
                            <div className="flex flex-wrap gap-1">
                              {user.mainCrops.map((crop: string) => (
                                <Badge key={crop} variant="outline" className="text-xs">
                                  {crop}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })
        ) : (
          <TableRow>
            <TableCell colSpan={9} className="h-24 text-center">
              No users found.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

