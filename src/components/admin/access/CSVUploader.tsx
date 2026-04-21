'use client';

import { useRef, useState, useCallback } from 'react';
import Papa from 'papaparse';
import { Upload, FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CSVUploaderProps {
    onParsed: (emails: string[]) => void;
    disabled?: boolean;
}

export function CSVUploader({ onParsed, disabled }: CSVUploaderProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [fileName, setFileName] = useState<string | null>(null);

    const parseFile = useCallback((file: File) => {
        setFileName(file.name);
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                const emails: string[] = [];
                for (const row of results.data as any[]) {
                    // Prefer a column named "email", otherwise take the first column value
                    const val: string =
                        row.email ?? row.Email ?? row.EMAIL ??
                        row['e-mail'] ?? row['E-mail'] ??
                        Object.values(row)[0] as string ?? '';
                    const cleaned = String(val).trim().toLowerCase();
                    if (cleaned.includes('@')) emails.push(cleaned);
                }

                // If header parsing found nothing useful, try no-header mode
                if (emails.length === 0) {
                    Papa.parse(file, {
                        header: false,
                        skipEmptyLines: true,
                        complete: (r2) => {
                            const fallback = (r2.data as string[][])
                                .map(row => String(row[0] ?? '').trim().toLowerCase())
                                .filter(e => e.includes('@'));
                            onParsed(fallback);
                        },
                    });
                } else {
                    onParsed(emails);
                }
            },
        });
    }, [onParsed]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) parseFile(file);
    }, [parseFile]);

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) parseFile(file);
    }, [parseFile]);

    const clear = () => {
        setFileName(null);
        if (inputRef.current) inputRef.current.value = '';
        onParsed([]);
    };

    return (
        <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !disabled && inputRef.current?.click()}
            className={cn(
                'relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer select-none',
                isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/30 hover:border-primary/60 hover:bg-muted/40',
                disabled && 'pointer-events-none opacity-50',
                fileName && 'bg-muted/30'
            )}
        >
            <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleChange}
                disabled={disabled}
            />

            {fileName ? (
                <>
                    <FileText className="h-10 w-10 text-primary" />
                    <div>
                        <p className="font-medium text-sm">{fileName}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Click to replace</p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-3 right-3 h-7 w-7"
                        onClick={(e) => { e.stopPropagation(); clear(); }}
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </>
            ) : (
                <>
                    <Upload className="h-10 w-10 text-muted-foreground" />
                    <div>
                        <p className="font-medium text-sm">Drop your buyers.csv here</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            or click to browse — needs an <code className="font-mono">email</code> column
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}
