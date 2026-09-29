

'use client';

import { useActionState, useState } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Wand2, Loader2, AlertTriangle, CheckCircle2, Sprout, Shield } from 'lucide-react';
import { identifyPestAction } from '@/app/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { withIdToken } from '@/firebase/id-token';

// Adds the caller's ID token to the FormData (the server action verifies it)
const identifyPestWithToken = withIdToken(identifyPestAction);


export function PestIdentificationForm() {
  const [activeTab, setActiveTab] = useState('image');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [state, action, isPending] = useActionState(identifyPestWithToken, {});

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImagePreview(result);
        setImageBase64(result);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
      setImageBase64(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <Card>
        <CardHeader>
          <CardTitle>Pest Identification Tool</CardTitle>
          <CardDescription>Identify pests using AI by uploading an image or providing a description.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="image">From Image</TabsTrigger>
              <TabsTrigger value="description">From Description</TabsTrigger>
            </TabsList>
            <TabsContent value="image">
              <form action={action} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="image">Pest Image</Label>
                  <Input id="image-upload" type="file" accept="image/*" required onChange={handleImageChange} />
                  <input type="hidden" name="image" value={imageBase64 || ''} />
                </div>
                {imagePreview && (
                  <div className="flex justify-center">
                    <Image src={imagePreview} alt="Pest preview" width={200} height={200} className="rounded-lg object-cover" />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="additionalDetails">Additional Details (Optional)</Label>
                  <Textarea
                    id="additionalDetails"
                    name="additionalDetails"
                    placeholder="e.g., found on a corn leaf, approximately 1cm long"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                  Identify from Image
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="description">
              <form action={action} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="description">Pest Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    placeholder="Describe the pest's appearance, size, color, and where you found it."
                    rows={6}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                  Identify from Description
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Identification Result</CardTitle>
          <CardDescription>Results from the AI analysis will appear here.</CardDescription>
        </CardHeader>
        <CardContent>
          {state.error && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          {state.result ? (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xl font-bold text-primary">{state.result.name}</h3>
                  <Badge variant={state.result.confidence > 80 ? "default" : "secondary"}>
                    {state.result.confidence}% Confidence
                  </Badge>
                </div>
                {state.result.scientificName && (
                  <p className="text-sm font-medium text-muted-foreground italic mb-2">{state.result.scientificName}</p>
                )}
                <p className="text-sm">{state.result.description}</p>
              </div>

              {state.result.warning && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Warning</AlertTitle>
                  <AlertDescription>{state.result.warning}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-green-50 dark:bg-green-950/30 p-4 rounded-lg border border-green-100 dark:border-green-900">
                  <div className="flex items-center gap-2 mb-2 text-green-700 dark:text-green-400 font-semibold">
                    <Sprout className="h-4 w-4" />
                    <h3>Prevention</h3>
                  </div>
                  <ul className="text-sm space-y-1 list-disc pl-4 text-muted-foreground">
                    {state.result.prevention.map((item: string, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-100 dark:border-blue-900">
                  <div className="flex items-center gap-2 mb-2 text-blue-700 dark:text-blue-400 font-semibold">
                    <Shield className="h-4 w-4" />
                    <h3>Treatment</h3>
                  </div>
                  <ul className="text-sm space-y-1 list-disc pl-4 text-muted-foreground">
                    {state.result.treatment.map((item: string, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center text-muted-foreground h-64">
              {isPending ? (
                <>
                  <Loader2 className="h-12 w-12 mb-4 animate-spin text-primary" />
                  <p>Analyzing...</p>
                </>
              ) : (
                <>
                  <Wand2 className="h-12 w-12 mb-4" />
                  <p>Results from the AI analysis will appear here.</p>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

