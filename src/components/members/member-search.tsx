'use client';

import { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MemberSearchProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    isLoading?: boolean;
    resultCount?: number;
    totalCount?: number;
    className?: string;
}

export function MemberSearch({
    value,
    onChange,
    placeholder = "Search members by name, expertise, location...",
    isLoading = false,
    resultCount,
    totalCount,
    className,
}: MemberSearchProps) {
    const [localValue, setLocalValue] = useState(value);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const inputRef = useRef<HTMLInputElement>(null);

    // Debounce search
    useEffect(() => {
        debounceRef.current = setTimeout(() => {
            onChange(localValue);
        }, 300);

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [localValue, onChange]);

    // Sync external value
    useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleClear = () => {
        setLocalValue('');
        onChange('');
        inputRef.current?.focus();
    };

    return (
        <div className={cn("relative", className)}>
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    ref={inputRef}
                    type="text"
                    value={localValue}
                    onChange={(e) => setLocalValue(e.target.value)}
                    placeholder={placeholder}
                    className="pl-10 pr-20 h-12 text-base bg-background/50 backdrop-blur-sm border-2 focus:border-primary/50 transition-colors"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {isLoading && (
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                    {localValue && !isLoading && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={handleClear}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            {/* Result count indicator */}
            {resultCount !== undefined && totalCount !== undefined && (
                <p className="text-sm text-muted-foreground mt-2">
                    {localValue ? (
                        <>
                            Showing <span className="font-medium text-foreground">{resultCount}</span> of{' '}
                            <span className="font-medium text-foreground">{totalCount}</span> members
                        </>
                    ) : (
                        <>
                            <span className="font-medium text-foreground">{totalCount}</span> members in directory
                        </>
                    )}
                </p>
            )}
        </div>
    );
}
