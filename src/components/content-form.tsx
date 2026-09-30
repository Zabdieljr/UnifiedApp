

'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bug, Info, Loader2, AlertTriangle, PlusCircle, XCircle, FilePenLine, BookText, Copy, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createContentAction, updateContentAction } from "@/app/actions";
import { getPestsForContentAction, Pest, clonePestAction, linkPestToContentAction, resolvePestsAction } from "@/app/actions/pest-actions";
import { AssociatedPestsList } from "@/components/pests/associated-pests-list";
import { DEFAULT_PEST_CATEGORIES } from "@/lib/constants";
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled } from '@/lib/brand/packs';
import { cloneTopicAction, getTopicsForContentAction, linkClonedTopicToContentAction } from "@/app/actions/topic-actions";
import { getContentCategoriesAction, getContentTypesAction, ContentCategory, ContentType } from "@/app/actions/content-meta-actions";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Image from "next/image";
import { Content } from "@/app/actions";
import { Checkbox } from "./ui/checkbox";
import { Topic, SubTopicWithChildren } from "@/app/actions/topic-actions";
import { ScrollArea } from "./ui/scroll-area";
import { EditTopicDialog } from "./topics/edit-topic-dialog";
import { EditSubtopicDialog } from "./subtopics/edit-subtopic-dialog";
import { getIdTokenOrThrow } from '@/firebase/id-token';


const formSchema = z.object({
    language: z.string().min(1, "Language is required."),
    category: z.string().min(1, "Category is required."),
    contentType: z.string().min(1, "Content type is required."),
    status: z.enum(['draft', 'published']),
    scientificName: z.string().min(1, "Scientific name is required."),
    family: z.string().min(1, "Family is required."),
    description: z.string().min(1, "Description is required."),
    mainCommonName: z.string().min(1, "Main common name is required."),
    commonName: z.string().optional(),
    author: z.string().optional(),
    coverImage: z.any().optional(),
    bibliography: z.string().optional(),
    pests: z.array(z.string()).optional(),
    topicIds: z.array(z.string()).optional(),
});

type ContentFormValues = z.infer<typeof formSchema>;

interface ContentFormProps {
    content?: Content;
    onFormSubmit?: () => void;
}

const TopicTreeItem = ({
    item,
    level = 0,
    selectedIds,
    onToggle,
    onEdit,
    onClone,
}: {
    item: (Topic | SubTopicWithChildren) & { children?: SubTopicWithChildren[], topicId?: string, isInClonedTopic?: boolean };
    level?: number;
    selectedIds: string[];
    onToggle: (id: string) => void;
    onEdit: () => void;
    onClone: (id: string) => void;
}) => {
    const isSubTopic = 'parentId' in item;
    const topicId = item.topicId || item.id;
    const children = 'subTopics' in item ? item.subTopics : ('children' in item ? item.children : []);

    // Check if this is a cloned topic (editable) or original (need to clone first)
    const isClonedTopic = !isSubTopic && 'isClone' in item && item.isClone === true;
    const isOriginalTopic = !isSubTopic && !isClonedTopic;

    // Check if this subtopic belongs to a cloned topic (passed down from parent)
    const isInClonedTopic = ('isInClonedTopic' in item && item.isInClonedTopic) || isClonedTopic;

    return (
        <>
            <div className="flex items-center space-x-2 py-1 group">
                <div
                    style={{ paddingLeft: `${level * 1.5}rem` }}
                    className="flex-grow flex items-center space-x-2"
                >
                    <Checkbox
                        id={`topic-${item.id}`}
                        checked={selectedIds.includes(item.id)}
                        onCheckedChange={() => onToggle(item.id)}
                    />
                    <label
                        htmlFor={`topic-${item.id}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2"
                    >
                        {'title' in item ? item.title : item.name}
                        {isClonedTopic && (
                            <span
                                className="text-xs bg-green-500/20 text-green-600 px-1.5 py-0.5 rounded-sm cursor-help"
                                title="This is your copy - you can edit it freely without affecting the original"
                            >
                                Editable Copy
                            </span>
                        )}
                        {isOriginalTopic && (
                            <span
                                className="text-xs bg-blue-500/20 text-blue-600 px-1.5 py-0.5 rounded-sm cursor-help"
                                title="This is the original template - click the copy button to create an editable version"
                            >
                                Template
                            </span>
                        )}
                    </label>
                    <div className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex items-center gap-1">
                        {isSubTopic ? (
                            // Subtopics can only be edited if they belong to a cloned topic
                            isInClonedTopic ? (
                                <EditSubtopicDialog
                                    topicId={topicId}
                                    subTopic={item as any}
                                    onSubtopicUpdated={onEdit}
                                />
                            ) : (
                                // Read-only template subtopic - show lock icon
                                <span title="Clone the topic to edit this subtopic">
                                    <Lock className="h-4 w-4 text-muted-foreground" />
                                </span>
                            )
                        ) : isClonedTopic ? (
                            // Cloned topic - can edit
                            <EditTopicDialog topic={item as Topic} onTopicUpdated={onEdit} />
                        ) : (
                            // Original topic - show clone button
                            <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                title="Clone this topic for this content"
                                onClick={(e) => {
                                    e.preventDefault();
                                    onClone(item.id);
                                }}
                            >
                                <Copy className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>
            </div>
            {children && children.map((child) => (
                <TopicTreeItem
                    key={child.id}
                    item={{ ...child, topicId: topicId, isInClonedTopic: isInClonedTopic }}
                    level={level + 1}
                    selectedIds={selectedIds}
                    onToggle={onToggle}
                    onEdit={onEdit}
                    onClone={onClone}
                />
            ))}
        </>
    );
};


export function ContentForm({ content, onFormSubmit }: ContentFormProps) {
    const { toast } = useToast();
    const { brand } = useBrand();
    const agriculture = isAgricultureEnabled(brand);
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(content?.coverImageUrl || null);

    // Pest management state
    const [allPests, setAllPests] = useState<Pest[]>([]);
    const [associatedPests, setAssociatedPests] = useState<Pest[]>([]);
    const [pestSearch, setPestSearch] = useState('');
    const [pestTypeFilter, setPestTypeFilter] = useState('all');
    // Track cloned pests that need to be linked after new content is created
    const [pendingClonedPestIds, setPendingClonedPestIds] = useState<string[]>([]);

    // Topic management state
    const [allTopics, setAllTopics] = useState<(Topic & { subTopics?: SubTopicWithChildren[] })[]>([]);
    // Track cloned topics that need to be linked after new content is created
    const [pendingClonedTopicIds, setPendingClonedTopicIds] = useState<string[]>([]);

    // Content meta state
    const [contentCategories, setContentCategories] = useState<ContentCategory[]>([]);
    const [contentTypes, setContentTypes] = useState<ContentType[]>([]);

    const isEditMode = !!content;

    const form = useForm<ContentFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            language: content?.language || 'es',
            category: content?.category || '',
            contentType: content?.contentType || '',
            status: content?.status || 'draft',
            scientificName: content?.scientificName || '',
            family: content?.family || '',
            description: content?.description || '',
            mainCommonName: content?.mainCommonName || '',
            commonName: content?.commonName || '',
            author: content?.author || '',
            bibliography: content?.bibliography || '',
            pests: content?.pests || [],
            topicIds: content?.topicIds || [],
        }
    });

    const selectedPests = form.watch('pests') || [];
    const selectedTopicIds = form.watch('topicIds') || [];

    const fetchData = useCallback(async () => {
        const [pestResult, topicResult, categoryResult, typeResult] = await Promise.all([
            getPestsForContentAction(content?.id),
            getTopicsForContentAction(content?.id),
            getContentCategoriesAction(),
            getContentTypesAction()
        ]);

        if (pestResult.pests) {
            const fetchedPests = pestResult.pests;
            setAllPests(fetchedPests);
            // Resolve associated pests from content.pests (could be IDs or names)
            if (content?.pests && content.pests.length > 0) {
                const resolved = content.pests.map(identifier => {
                    // Try to find by ID first, then by name
                    return fetchedPests.find(p => p.id === identifier || p.scientificName === identifier);
                }).filter(Boolean) as Pest[];
                setAssociatedPests(resolved);
            }
        }
        if (topicResult.topics) setAllTopics(topicResult.topics);

        if (categoryResult.categories) {
            setContentCategories(categoryResult.categories);
            if (categoryResult.categories.length > 0 && !form.getValues('category')) {
                form.setValue('category', categoryResult.categories[0].name);
            }
        }
        if (typeResult.types) {
            setContentTypes(typeResult.types);
            if (typeResult.types.length > 0 && !form.getValues('contentType')) {
                form.setValue('contentType', typeResult.types[0].name);
            }
        }
    }, [form, content?.id]);


    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredPests = useMemo(() => {
        return allPests.filter(pest => {
            const matchesSearch = pest.scientificName.toLowerCase().includes(pestSearch.toLowerCase());
            const matchesType = pestTypeFilter === 'all' || pest.type === pestTypeFilter;
            const notAlreadySelected = !associatedPests.some(ap => ap.id === pest.id);
            const isGlobalPest = !pest.isClone; // Only show global pests in the add list
            return matchesSearch && matchesType && notAlreadySelected && isGlobalPest;
        });
    }, [allPests, pestSearch, pestTypeFilter, selectedPests]);

    const pestTypes = useMemo(() => [...new Set(allPests.map(p => p.type))], [allPests]);

    const handleAddPest = (pestId: string) => {
        const pest = allPests.find(p => p.id === pestId);
        if (pest && !associatedPests.some(ap => ap.id === pestId)) {
            setAssociatedPests(prev => [...prev, pest]);
            form.setValue('pests', [...(form.getValues('pests') || []), pestId]);
        }
    };

    const handleRemovePest = (pestId: string) => {
        setAssociatedPests(prev => prev.filter(p => p.id !== pestId));
        form.setValue('pests', (form.getValues('pests') || []).filter(id => id !== pestId));
    };

    const handlePestCloned = async (newPestId: string) => {
        // If creating new content (no ID yet), track this clone to link after save
        if (!isEditMode) {
            setPendingClonedPestIds(prev => [...prev, newPestId]);
        }
        await fetchData();
        // Add the new cloned pest to associated list
        let updatedPestsList = (await getPestsForContentAction(content?.id)).pests || [];
        let newPest = updatedPestsList.find(p => p.id === newPestId);

        // If not found in content pests (e.g. creating new content so it's not linked yet), fetch directly
        if (!newPest) {
            const resolved = await resolvePestsAction([newPestId]);
            if (resolved.pests && resolved.pests.length > 0) {
                newPest = resolved.pests[0];
            }
        }

        if (newPest) {
            setAssociatedPests(prev => {
                // Replace original with clone if both exist
                const filtered = prev.filter(p => p.id !== newPest!.originalPestRef);
                return [...filtered, newPest!];
            });
            form.setValue('pests', [
                ...(form.getValues('pests') || []).filter(id => id !== newPest!.originalPestRef),
                newPestId
            ]);
        }
    };

    const handleToggleTopic = (topicId: string) => {
        const newSelectedTopicIds = selectedTopicIds.includes(topicId)
            ? selectedTopicIds.filter(id => id !== topicId)
            : [...selectedTopicIds, topicId];
        form.setValue('topicIds', newSelectedTopicIds);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
            form.setValue('coverImage', file);
        }
    };

    const handleCloneTopic = async (originalTopicId: string) => {
        // Pass content ID if editing existing content so the clone is linked
        const result = await cloneTopicAction(await getIdTokenOrThrow(), originalTopicId, isEditMode ? content?.id : undefined);
        if (result.success && result.newTopicId) {
            // If creating new content (no ID yet), track this clone to link after save
            if (!isEditMode) {
                setPendingClonedTopicIds(prev => [...prev, result.newTopicId!]);
            }
            toast({
                title: "Topic Cloned",
                description: isEditMode
                    ? "The topic has been cloned and linked to this content."
                    : "The topic has been cloned. It will be linked when you save.",
            });
            await fetchData();
            handleToggleTopic(result.newTopicId);
        } else {
            toast({
                title: "Error Cloning Topic",
                description: result.error || "An unknown error occurred.",
                variant: 'destructive',
            });
        }
    };

    async function onSubmit(values: ContentFormValues) {
        setIsSubmitting(true);
        setError(null);

        const formData = new FormData();
        Object.entries(values).forEach(([key, value]) => {
            if ((key === 'pests' || key === 'topicIds') && Array.isArray(value)) {
                value.forEach((item, index) => {
                    formData.append(`${key}[${index}]`, item);
                });
            }
            else if (value instanceof File) {
                formData.append(key, value);
            } else if (value !== undefined && value !== null) {
                formData.append(key, String(value));
            }
        });

        if (isEditMode && content.coverImageUrl && !values.coverImage) {
            formData.append('coverImageUrl_existing', content.coverImageUrl);
        }

        try {
            const result = isEditMode
                ? await updateContentAction(await getIdTokenOrThrow(), content.id, formData)
                : await createContentAction(await getIdTokenOrThrow(), formData);

            if (result.error) {
                setError(result.error);
            } else {
                // If new content was created and there are pending cloned topics, link them
                const contentId = (result as { contentId?: string }).contentId;
                if (!isEditMode && contentId && pendingClonedTopicIds.length > 0) {
                    // Link all pending cloned topics to the new content
                    const idToken = await getIdTokenOrThrow();
                    await Promise.all(
                        pendingClonedTopicIds.map(topicId =>
                            linkClonedTopicToContentAction(idToken, topicId, contentId)
                        )
                    );
                    setPendingClonedTopicIds([]);  // Clear pending list
                }

                toast({
                    title: `Content ${isEditMode ? 'Updated' : 'Created'}`,
                    description: `The content has been successfully ${isEditMode ? 'updated' : 'added'}.`,
                });
                router.refresh();
                if (onFormSubmit) onFormSubmit();
            }
        } catch (e) {
            setError('An unexpected error occurred.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle>CONFIG</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="language"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Language *</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select language..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="es">Spanish</SelectItem>
                                                <SelectItem value="en">English</SelectItem>
                                            </SelectContent>
                                        </Select>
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
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select category..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {contentCategories.length === 0 ? (
                                                    <div className="text-sm text-center text-muted-foreground p-4">No categories found. Please add one in "Manage Categories".</div>
                                                ) : contentCategories.map(cat => (
                                                    <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="contentType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Content Type *</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {contentTypes.length === 0 ? (
                                                    <div className="text-sm text-center text-muted-foreground p-4">No types found. Please add one in "Manage Types".</div>
                                                ) : contentTypes.map(type => (
                                                    <SelectItem key={type.id} value={type.name}>{type.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Status</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select status..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="draft">Draft</SelectItem>
                                                <SelectItem value="published">Published</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>
                    {agriculture && (
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>ASSOCIATED PESTS</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Associated Pests List with Clone/Edit functionality */}
                            <AssociatedPestsList
                                pests={associatedPests}
                                contentId={content?.id}
                                pestTypes={pestTypes}
                                categories={[...new Set(allPests.map(p => p.category))]}
                                onPestCloned={handlePestCloned}
                                onPestRemoved={handleRemovePest}
                                onPestUpdated={fetchData}
                            />

                            {/* Search and Add Pests */}
                            <div className="border-t pt-4 mt-4">
                                <Label className="text-sm font-medium mb-2 block">Add Global Pest</Label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Input placeholder="Search by scientific name..." value={pestSearch} onChange={e => setPestSearch(e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Select value={pestTypeFilter} onValueChange={setPestTypeFilter}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="All types..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All types</SelectItem>
                                                {pestTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2 max-h-48 overflow-y-auto mt-2">
                                    {filteredPests.map((pest) => (
                                        <div key={pest.id} className="flex items-center justify-between p-2 border rounded-md">
                                            <div className="flex items-center gap-2">
                                                <Bug className="h-5 w-5 text-muted-foreground" />
                                                <div>
                                                    <p className="font-medium">{pest.scientificName}</p>
                                                    <p className="text-sm text-muted-foreground">{pest.type}</p>
                                                </div>
                                            </div>
                                            <Button size="icon" variant="ghost" onClick={() => handleAddPest(pest.id)}>
                                                <PlusCircle className="h-5 w-5 text-primary" />
                                            </Button>
                                        </div>
                                    ))}
                                    {filteredPests.length === 0 && pestSearch && (
                                        <div className="text-center text-muted-foreground p-4">No pests found matching your search.</div>
                                    )}
                                    {filteredPests.length === 0 && !pestSearch && (
                                        <div className="text-center text-muted-foreground p-4 text-sm">All available pests are already associated.</div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    )}
                </div>

                <Card>
                    <Tabs defaultValue="general">
                        <CardHeader>
                            <TabsList className="w-full grid grid-cols-3">
                                <TabsTrigger value="general"><Info className="mr-2 h-4 w-4" /> General Info</TabsTrigger>
                                <TabsTrigger value="plagues"><Bug className="mr-2 h-4 w-4" /> Pests</TabsTrigger>
                                <TabsTrigger value="topics"><BookText className="mr-2 h-4 w-4" /> Topics</TabsTrigger>
                            </TabsList>
                        </CardHeader>
                        <TabsContent value="general" className="p-6 pt-0">
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-medium mb-2">General Information</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <FormField
                                            control={form.control}
                                            name="scientificName"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Scientific Name *</FormLabel>
                                                    <FormControl><Input placeholder="e.g. Persea americana" {...field} /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="family"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Family *</FormLabel>
                                                    <FormControl><Input placeholder="e.g. Lauraceae" {...field} /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="mainCommonName"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Main Common Name *</FormLabel>
                                                    <FormControl><Input placeholder="Main common name" {...field} /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <br />
                                    <FormField
                                        control={form.control}
                                        name="commonName"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Common Name</FormLabel>
                                                <FormControl><Input placeholder="Additional common name" {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Description *</FormLabel>
                                            <FormControl><Textarea placeholder="A complete guide for cultivation..." rows={4} {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <div>
                                    <h3 className="text-lg font-medium mb-2">Details</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <FormField
                                            control={form.control}
                                            name="author"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Author</FormLabel>
                                                    <FormControl><Input placeholder="Enter author name" {...field} /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <div className="space-y-2">
                                            <FormField
                                                control={form.control}
                                                name="coverImage"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Cover Image {isEditMode ? '(Upload to replace)' : ''}</FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                type="file"
                                                                accept="image/*"
                                                                onChange={handleImageChange}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            {imagePreview && (
                                                <div className="mt-2">
                                                    <Image src={imagePreview} alt="Cover image preview" width={200} height={150} className="rounded-md object-cover" />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <FormField
                                    control={form.control}
                                    name="bibliography"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Bibliography</FormLabel>
                                            <FormControl><Textarea placeholder="Enter bibliography" rows={4} {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </TabsContent>
                        <TabsContent value="plagues" className="p-6 pt-0">
                            <div className="text-center text-muted-foreground p-8">
                                <Bug className="mx-auto h-12 w-12" />
                                <p className="mt-4">Pest management has been moved to the sidebar for easier access.</p>
                            </div>
                        </TabsContent>
                        <TabsContent value="topics" className="p-6 pt-0">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Associate with Topics</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ScrollArea className="h-72 w-full rounded-md border p-4">
                                        {allTopics.length > 0 ? (
                                            allTopics.map(topic => (
                                                <div key={topic.id} className="mb-2">
                                                    <TopicTreeItem
                                                        item={topic}
                                                        selectedIds={selectedTopicIds}
                                                        onToggle={handleToggleTopic}
                                                        onEdit={fetchData}
                                                        onClone={handleCloneTopic}
                                                    />
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-center text-muted-foreground">
                                                <p>No published topics found. Create and publish topics first.</p>
                                            </div>
                                        )}
                                    </ScrollArea>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </Card>
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => onFormSubmit?.()}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isEditMode ? 'Save Changes' : 'Save'}
                    </Button>
                </div>
            </form>
        </Form >
    );
}

