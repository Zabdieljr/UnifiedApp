'use client';

import { DirectoryFilters, FilterOptions, EXPERTISE_OPTIONS, INTEREST_OPTIONS } from '@/types/member-directory';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetFooter,
} from '@/components/ui/sheet';
import { Filter, X, Check, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FilterPanelProps {
    filters: DirectoryFilters;
    filterOptions: FilterOptions;
    onFilterChange: (updates: Partial<DirectoryFilters>) => void;
    onReset: () => void;
    activeFilterCount: number;
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="space-y-3">
            <Label className="text-sm font-medium">{title}</Label>
            {children}
        </div>
    );
}

function FilterBadges({
    options,
    selected,
    onToggle,
}: {
    options: string[];
    selected: string[];
    onToggle: (value: string) => void;
}) {
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((option) => {
                const isSelected = selected.includes(option);
                return (
                    <Badge
                        key={option}
                        variant={isSelected ? 'default' : 'outline'}
                        className={cn(
                            'cursor-pointer transition-all hover:scale-105',
                            isSelected && 'bg-primary hover:bg-primary/90'
                        )}
                        onClick={() => onToggle(option)}
                    >
                        {isSelected && <Check className="h-3 w-3 mr-1" />}
                        {option}
                    </Badge>
                );
            })}
        </div>
    );
}

export function FilterPanel({
    filters,
    filterOptions,
    onFilterChange,
    onReset,
    activeFilterCount,
}: FilterPanelProps) {
    const t = useTranslations('members');
    const toggleRole = (role: string) => {
        const newRoles = filters.roles.includes(role)
            ? filters.roles.filter((r) => r !== role)
            : [...filters.roles, role];
        onFilterChange({ roles: newRoles });
    };

    const toggleExpertise = (exp: string) => {
        const newExpertise = filters.expertise.includes(exp)
            ? filters.expertise.filter((e) => e !== exp)
            : [...filters.expertise, exp];
        onFilterChange({ expertise: newExpertise });
    };

    const toggleInterest = (int: string) => {
        const newInterests = filters.interests.includes(int)
            ? filters.interests.filter((i) => i !== int)
            : [...filters.interests, int];
        onFilterChange({ interests: newInterests });
    };

    const FilterContent = () => (
        <div className="space-y-6">
            {/* Sort options */}
            <FilterSection title={t('sortBy')}>
                <div className="flex gap-2">
                    <Select
                        value={filters.sortBy}
                        onValueChange={(value: any) => onFilterChange({ sortBy: value })}
                    >
                        <SelectTrigger className="flex-1">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="name">{t('name')}</SelectItem>
                            <SelectItem value="recent">{t('recent')}</SelectItem>
                            <SelectItem value="active">{t('active')}</SelectItem>
                            <SelectItem value="followers">{t('mostFollowers')}</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                            onFilterChange({
                                sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc',
                            })
                        }
                    >
                        <ArrowUpDown className={cn(
                            'h-4 w-4 transition-transform',
                            filters.sortOrder === 'desc' && 'rotate-180'
                        )} />
                    </Button>
                </div>
            </FilterSection>

            <Separator />

            {/* Role filter */}
            {filterOptions.availableRoles.length > 0 && (
                <FilterSection title={t('role')}>
                    <FilterBadges
                        options={filterOptions.availableRoles}
                        selected={filters.roles}
                        onToggle={toggleRole}
                    />
                </FilterSection>
            )}

            {/* Expertise filter */}
            <FilterSection title={t('expertise')}>
                <FilterBadges
                    options={[...new Set([...filterOptions.availableExpertise, ...EXPERTISE_OPTIONS])].slice(0, 12)}
                    selected={filters.expertise}
                    onToggle={toggleExpertise}
                />
            </FilterSection>

            {/* Interests filter */}
            <FilterSection title={t('interests')}>
                <FilterBadges
                    options={[...new Set([...filterOptions.availableInterests, ...INTEREST_OPTIONS])].slice(0, 9)}
                    selected={filters.interests}
                    onToggle={toggleInterest}
                />
            </FilterSection>

            <Separator />

            {/* Toggle filters */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <Label htmlFor="online-filter" className="text-sm">
                        {t('onlineNow')}
                    </Label>
                    <Switch
                        id="online-filter"
                        checked={filters.isOnline}
                        onCheckedChange={(checked) => onFilterChange({ isOnline: checked })}
                    />
                </div>
                <div className="flex items-center justify-between">
                    <Label htmlFor="verified-filter" className="text-sm">
                        {t('verifiedOnly')}
                    </Label>
                    <Switch
                        id="verified-filter"
                        checked={filters.isVerified}
                        onCheckedChange={(checked) => onFilterChange({ isVerified: checked })}
                    />
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile: Sheet */}
            <div className="lg:hidden">
                <Sheet>
                    <SheetTrigger asChild>
                        <Button variant="outline" className="gap-2">
                            <Filter className="h-4 w-4" />
                            Filters
                            {activeFilterCount > 0 && (
                                <Badge variant="secondary" className="ml-1">
                                    {activeFilterCount}
                                </Badge>
                            )}
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-full sm:max-w-md">
                        <SheetHeader>
                            <SheetTitle>{t('filterTitle')}</SheetTitle>
                            <SheetDescription>
                                {t('filterBody')}
                            </SheetDescription>
                        </SheetHeader>
                        <ScrollArea className="h-[calc(100vh-200px)] mt-6 pr-4">
                            <FilterContent />
                        </ScrollArea>
                        <SheetFooter className="mt-6">
                            <Button variant="outline" onClick={onReset} className="w-full">
                                <X className="h-4 w-4 mr-2" />
                                {t('resetAll')}
                            </Button>
                        </SheetFooter>
                    </SheetContent>
                </Sheet>
            </div>

            {/* Desktop: Sidebar panel */}
            <div className="hidden lg:block w-72 shrink-0">
                <div className="sticky top-4 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold">{t('filters')}</h3>
                        {activeFilterCount > 0 && (
                            <Button variant="ghost" size="sm" onClick={onReset}>
                                <X className="h-4 w-4 mr-1" />
                                {t('reset')}
                            </Button>
                        )}
                    </div>
                    <ScrollArea className="h-[calc(100vh-200px)] pr-4">
                        <FilterContent />
                    </ScrollArea>
                </div>
            </div>
        </>
    );
}
