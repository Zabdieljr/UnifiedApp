'use client';

import { useRef, useState } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { MonitorUp, FileText, Loader2, X, Palette, ScreenShare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { STAGE_PDF_MAX_SIZE_MB } from '@/types/rooms';
import {
    startPdfShareAction,
    startWhiteboardAction,
} from '@/app/actions/room-stage-actions';

interface PresentControlProps {
    roomId: string;
    userId: string;
    /** Whether the current user is already the one presenting */
    isPresenting: boolean;
    /** Begin a screen share (owned by the page, which holds the video track) */
    onShareScreen: () => void;
    /** Stop presenting entirely (video track + stage) */
    onStopSharing: () => void;
    /** Called before starting a PDF/whiteboard share to drop any active screen capture */
    onBeforeStart?: () => void;
}

export function PresentControl({
    roomId,
    userId,
    isPresenting,
    onShareScreen,
    onStopSharing,
    onBeforeStart,
}: PresentControlProps) {
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);

    const handlePickPdf = () => fileInputRef.current?.click();

    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // allow re-selecting the same file later
        if (!file) return;

        if (file.type !== 'application/pdf') {
            toast({ title: 'PDF only', description: 'Please choose a PDF file.', variant: 'destructive' });
            return;
        }
        const sizeMB = file.size / (1024 * 1024);
        if (sizeMB > STAGE_PDF_MAX_SIZE_MB) {
            toast({
                title: 'File too large',
                description: `Maximum ${STAGE_PDF_MAX_SIZE_MB}MB.`,
                variant: 'destructive',
            });
            return;
        }

        onBeforeStart?.(); // drop any active screen capture before switching
        setUploading(true);
        try {
            const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
            const path = `rooms/${roomId}/stage/${Date.now()}_${safeName}`;
            const storageRef = ref(storage, path);
            await uploadBytes(storageRef, file, {
                contentType: 'application/pdf',
                customMetadata: { uploadedBy: userId, roomId },
            });
            const url = await getDownloadURL(storageRef);

            const result = await startPdfShareAction(roomId, userId, url, file.name);
            if (!result.success) {
                toast({ title: 'Could not present', description: result.error, variant: 'destructive' });
            } else {
                toast({ title: 'Now presenting', description: file.name, duration: 2000 });
            }
        } catch (err: any) {
            console.error('[PresentControl] Upload error:', err);
            toast({ title: 'Upload failed', description: 'Could not upload the PDF.', variant: 'destructive' });
        } finally {
            setUploading(false);
        }
    };

    const handleWhiteboard = async () => {
        onBeforeStart?.(); // drop any active screen capture before switching
        const result = await startWhiteboardAction(roomId, userId);
        if (!result.success) {
            toast({ title: 'Could not open whiteboard', description: result.error, variant: 'destructive' });
        } else {
            toast({ title: 'Whiteboard opened', duration: 2000 });
        }
    };

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={handleFile}
            />

            <DropdownMenu>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant={isPresenting ? 'secondary' : 'ghost'}
                                    size="icon"
                                    className="h-10 w-10 rounded-xl"
                                    disabled={uploading}
                                >
                                    {uploading ? (
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                    ) : (
                                        <MonitorUp className="h-5 w-5" />
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                        </TooltipTrigger>
                        <TooltipContent>Present</TooltipContent>
                    </Tooltip>
                </TooltipProvider>

                <DropdownMenuContent align="center" className="w-52">
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                        Share with the room
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onShareScreen}>
                        <ScreenShare className="h-4 w-4 mr-2" />
                        Share screen
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handlePickPdf}>
                        <FileText className="h-4 w-4 mr-2" />
                        Share a PDF
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleWhiteboard}>
                        <Palette className="h-4 w-4 mr-2" />
                        Open whiteboard
                    </DropdownMenuItem>
                    {isPresenting && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={onStopSharing} className="text-destructive focus:text-destructive">
                                <X className="h-4 w-4 mr-2" />
                                Stop sharing
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </>
    );
}
