
'use client';

// SECURITY: this page used to run storage diagnostics during server render (pre-rendered at build
// time, so the bucket file list was served to anyone). It now loads through a Media-gated action.

import { useEffect, useState } from 'react';
import { getIdTokenOrThrow } from '@/firebase/id-token';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, XCircle, HardDrive, AlertTriangle, ChevronDown, UploadCloud } from 'lucide-react';
import { getStorageDiagnosticsAction } from '@/app/actions/storage-admin-actions';
import type { StorageDiagnosticsResult } from '@/lib/storage/diagnostics';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { MediaUploadForm } from '@/components/media-upload-form';


export default function MediaPage() {
  const [result, setResult] = useState<StorageDiagnosticsResult | null>(null);

  useEffect(() => {
    getIdTokenOrThrow()
      .then(token => getStorageDiagnosticsAction(token))
      .then(setResult)
      .catch((e: Error) => setResult({ checks: [], files: null, error: e.message }));
  }, []);

  const checks = result?.checks ?? [];
  const error = result?.error ?? null;

  const renderDetails = (details: any) => {
    return (
      <div className="p-4 mt-2 rounded-md bg-muted dark:bg-zinc-800 text-xs text-muted-foreground">
        <div className="font-mono space-y-1">
          {Object.entries(details).map(([key, value]) => (
            <div key={key} className="flex">
              <span className="w-32 shrink-0 text-foreground/80">"{key}":</span>
              <span className="break-all">{JSON.stringify(value)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };
  
  return (
    <RoleBasedGuard allowedRoles={['Admin']}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <HardDrive className="h-8 w-8" />
              <div>
                <CardTitle className="text-2xl">Media Storage Diagnostics</CardTitle>
                <CardDescription>
                  Check the status and configuration of your Firebase Storage bucket.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
              <CardHeader>
                  <CardTitle>Connection Status</CardTitle>
                  <CardDescription>Diagnostic checkpoints for storage access.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
              {checks.map((check) => (
                  <Collapsible key={check.name}>
                  <div className={`flex items-center justify-between p-3 rounded-md ${check.success ? 'bg-green-100 dark:bg-green-900/20' : 'bg-red-100 dark:bg-red-900/20'}`}>
                      <div className="flex items-center gap-3">
                      {check.success ? (
                          <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                      ) : (
                          <XCircle className="h-5 w-5 text-red-600 dark:text-red-500" />
                      )}
                      <span className={`font-medium ${check.success ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-400'}`}>{check.name}</span>
                      </div>
                      {check.details && (
                          <CollapsibleTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                  <ChevronDown className="h-4 w-4" />
                              </Button>
                          </CollapsibleTrigger>
                      )}
                  </div>
                      {check.details && <CollapsibleContent>{renderDetails(check.details)}</CollapsibleContent>}
                  </Collapsible>
              ))}
              {error && (
                  <Alert variant="destructive" className='mt-4'>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>An Error Occurred</AlertTitle>
                      <AlertDescription>{error}</AlertDescription>
                  </Alert>
              )}
              </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                  <UploadCloud />
                  Upload File
              </CardTitle>
              <CardDescription>Upload a test file (PNG/JPEG, max 5MB) to your bucket.</CardDescription>
            </CardHeader>
            <CardContent>
              <MediaUploadForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </RoleBasedGuard>
  );
}

