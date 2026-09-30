
'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { SlidersHorizontal } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useMemo } from 'react';
import { collection } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';

export type Filters = {
  categories: string[];
  forms: string[];
  priceRange?: { min: number; max: number };
  minRating?: number;
};

interface FilterSidebarProps {
  filters: Filters;
  onFilterChange: (newFilters: Filters) => void;
  className?: string;
}

// Category options come from the shop's own categories (Shop admin), skipping disabled ones
function useShopCategoryNames(): string[] {
  const firestore = useFirestore();
  const categoriesQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'categories') : null), [firestore]);
  const { data } = useCollection<{ name: string; status?: string }>(categoriesQuery);
  return useMemo(
    () => (data ?? []).filter(c => c.status !== 'disabled' && c.name).map(c => c.name).sort(),
    [data],
  );
}

const FilterContent = ({ filters, onFilterChange }: Pick<FilterSidebarProps, 'filters' | 'onFilterChange'>) => {
  const categoryNames = useShopCategoryNames();
  const handleCategoryChange = (category: string) => {
    const newCategories = filters.categories.includes(category)
      ? filters.categories.filter(c => c !== category)
      : [...filters.categories, category];
    onFilterChange({ ...filters, categories: newCategories });
  };


  const clearFilters = () => {
    onFilterChange({ categories: [], forms: [], priceRange: undefined, minRating: undefined });
  }

  const handlePriceChange = (min: number, max: number) => {
    onFilterChange({ ...filters, priceRange: { min, max } });
  };

  return (
    <div className="space-y-6">
      <div className='flex justify-between items-center'>
        <h3 className="text-lg font-semibold font-headline">Filter</h3>
        <Button variant="link" size="sm" onClick={clearFilters} disabled={filters.categories.length === 0 && filters.forms.length === 0} className="p-0 h-auto">Clear all</Button>
      </div>
      <Accordion type="multiple" defaultValue={['category']} className="w-full">
        <AccordionItem value="category">
          <AccordionTrigger className="font-semibold hover:no-underline">Categories</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {categoryNames.map(goal => (
                <div key={goal} className="flex items-center space-x-2">
                  <Checkbox
                    id={`cat-${goal}`}
                    checked={filters.categories.includes(goal)}
                    onCheckedChange={() => handleCategoryChange(goal)}
                  />
                  <Label htmlFor={`cat-${goal}`} className="font-normal">
                    {goal}
                  </Label>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="price">
          <AccordionTrigger className="font-semibold hover:no-underline">Price Range</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {[
                { label: 'Under $25', min: 0, max: 25 },
                { label: '$25 - $50', min: 25, max: 50 },
                { label: '$50 - $100', min: 50, max: 100 },
                { label: 'Over $100', min: 100, max: Infinity },
              ].map(range => (
                <div key={range.label} className="flex items-center space-x-2">
                  <Checkbox
                    id={`price-${range.label}`}
                    checked={filters.priceRange?.min === range.min && filters.priceRange?.max === range.max}
                    onCheckedChange={() => handlePriceChange(range.min, range.max)}
                  />
                  <Label htmlFor={`price-${range.label}`} className="font-normal">
                    {range.label}
                  </Label>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};


export function FilterSidebar({ filters, onFilterChange, className }: FilterSidebarProps) {
  return (
    <>
      <div className={`hidden md:block ${className}`}>
        <FilterContent filters={filters} onFilterChange={onFilterChange} />
      </div>
      <div className="md:hidden pb-4">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full">
              <SlidersHorizontal className="mr-2 h-4 w-4" />
              Filter
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-3/4">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
            </SheetHeader>
            <div className="py-4">
              <FilterContent filters={filters} onFilterChange={onFilterChange} />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}

