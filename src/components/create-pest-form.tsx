'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, AlertTriangle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createPestAction } from "@/app/actions";
import { DEFAULT_PEST_CATEGORIES } from "@/lib/constants";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PestType } from "@/app/(dashboard)/pests/types/page";
import { X } from "lucide-react";
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
    scientificName: z.string().min(1, "Scientific name is required."),
    description: z.string().min(1, "Description is required."),
    category: z.string().min(1, "Category is required."),
    type: z.string().min(1, "Pest type is required."),
    severity: z.string().optional(),
    commonNames: z.string().optional(),
    affectedCrops: z.string().optional(),
    // images are handled via file input, not zod for now
});

interface CreatePestFormProps {
    pestTypes: PestType[];
}

export function CreatePestForm({ pestTypes }: CreatePestFormProps) {
    const { toast } = useToast();
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            category: '',
        }
    });

    // UI state for category selection ("Other" logic)
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [customCategory, setCustomCategory] = useState<string>("");

    // Sync selectedCategory + customCategory -> form.category
    useEffect(() => {
        if (selectedCategory === "Other") {
            form.setValue("category", customCategory);
        } else {
            form.setValue("category", selectedCategory);
        }
    }, [selectedCategory, customCategory, form]);

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsSubmitting(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append('scientificName', values.scientificName);
            formData.append('description', values.description);
            formData.append('category', values.category);
            formData.append('type', values.type);
            formData.append('severity', values.severity || 'Medium');
            formData.append('commonNames', values.commonNames || '');
            formData.append('affectedCrops', values.affectedCrops || '');

            const fileInput = document.getElementById('pest-images') as HTMLInputElement;
            if (fileInput && fileInput.files) {
                for (let i = 0; i < fileInput.files.length; i++) {
                    formData.append('images', fileInput.files[i]);
                }
            }

            const result = await createPestAction(await getIdTokenOrThrow(), formData);
            if (result.error) {
                setError(result.error);
            } else {
                toast({
                    title: 'Pest Created',
                    description: 'The new pest has been successfully added.',
                });
                router.push('/pests');
            }
        } catch (e: any) {
            setError(e.message || 'An unexpected error occurred.');
        } finally {
            setIsSubmitting(false);
        }
    }


    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold">Create Pest</h1>
                    <div className="flex items-center gap-2">
                        <Button type="button" variant="outline" onClick={() => router.push('/pests')}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save
                        </Button>
                    </div>
                </div>

                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Pest Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="scientificName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Scientific Name *</FormLabel>
                                        <FormControl><Input placeholder="e.g. Aphis gossypii" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category *</FormLabel>
                                        <div className="space-y-2">
                                            <Select
                                                onValueChange={(val) => {
                                                    setSelectedCategory(val);
                                                    if (val !== 'Other') {
                                                        setCustomCategory('');
                                                    }
                                                }}
                                                value={selectedCategory}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select category..." />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {DEFAULT_PEST_CATEGORIES.map(cat => (
                                                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>

                                            {selectedCategory === 'Other' && (
                                                <Input
                                                    placeholder="Enter custom category..."
                                                    value={customCategory}
                                                    onChange={(e) => setCustomCategory(e.target.value)}
                                                />
                                            )}
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Pest Type *</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select type..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {pestTypes.map(type => (
                                                <SelectItem key={type.id} value={type.name}>{type.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="severity"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Severity</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value || 'Medium'}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select severity..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="Low">Low</SelectItem>
                                                <SelectItem value="Medium">Medium</SelectItem>
                                                <SelectItem value="High">High</SelectItem>
                                                <SelectItem value="Critical">Critical</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="commonNames"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Common Names</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. Cotton Aphid, Melon Aphid (comma separated)" {...field} />
                                        </FormControl>
                                        <FormDescription className="text-xs text-muted-foreground">
                                            Separate multiple names with commas.
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="affectedCrops"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Affected Crops</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g. Tomato, Potato (comma separated)" {...field} />
                                    </FormControl>
                                    <FormDescription className="text-xs text-muted-foreground">
                                        Major crops affected by this pest.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormItem>
                            <FormLabel>Images (Gallery)</FormLabel>
                            <FormControl>
                                <Input id="pest-images" type="file" accept="image/*" multiple />
                            </FormControl>
                            <FormDescription>Select multiple images to upload.</FormDescription>
                        </FormItem>
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description *</FormLabel>
                                    <FormControl><Textarea placeholder="Enter a pest description..." rows={4} {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </CardContent>
                </Card>
            </form>
        </Form>
    );
}

