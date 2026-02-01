
'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from './ui/button';
import { FilePenLine, Bug } from 'lucide-react';
import { Separator } from './ui/separator';
import { getAllPestsAction, Pest } from '@/app/actions/pest-actions';
import { useState, useEffect } from 'react';


export interface LibraryContentItem {
  id: string;
  title: string;
  theme: string;
  author: string;
  date: string;
  imageUrl: string;
  description: string;
  pests: string[];
}

interface LibraryContentProps {
  content: LibraryContentItem[];
}

export function LibraryContent({ content }: LibraryContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTheme = searchParams.get('theme');
  const [allPests, setAllPests] = useState<Pest[]>([]);

  useEffect(() => {
    getAllPestsAction().then(result => {
      if (result.pests) setAllPests(result.pests);
    });
  }, []);

  const resolvePestName = (identifier: string): string => {
    const pest = allPests.find(p => p.id === identifier || p.scientificName === identifier);
    return pest?.scientificName || identifier;
  };

  const contentThemes = [...new Set(content.map(item => item.theme))];

  const filteredContent = currentTheme
    ? content.filter((item) => item.theme.toLowerCase().replace(/\s/g, '-') === currentTheme)
    : content;

  const handleThemeChange = (theme: string) => {
    const params = new URLSearchParams(window.location.search);
    if (theme === 'all') {
      params.delete('theme');
    } else {
      params.set('theme', theme.toLowerCase().replace(/\s/g, '-'));
    }
    router.push(`/library?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Content Library</h1>
          <p className="text-muted-foreground">
            Browse educational content and resources for agricultural best practices.
          </p>
        </div>
        <div className="w-full md:w-auto">
          <Select onValueChange={handleThemeChange} defaultValue={currentTheme || 'all'}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="Filter by theme" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Themes</SelectItem>
              {contentThemes.map((theme) => (
                <SelectItem key={theme} value={theme.toLowerCase().replace(/\s/g, '-')}>
                  {theme}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredContent.length > 0 ? (
          filteredContent.map((item: LibraryContentItem) => (
            <Card key={item.id} className="flex flex-col">
              <CardHeader className="p-0 relative">
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  width={600}
                  height={400}
                  className="rounded-t-lg object-cover aspect-[3/2] w-full h-auto"
                  data-ai-hint="agriculture content"
                  priority
                />
              </CardHeader>
              <CardContent className="flex-grow p-6 space-y-4">
                <div>
                  <Badge variant="secondary" className="mb-2">{item.theme}</Badge>
                  <CardTitle className="text-lg font-bold">{item.title}</CardTitle>
                  <CardDescription className="mt-2 text-sm">
                    {item.description}
                  </CardDescription>
                </div>
                {item.pests && item.pests.length > 0 && (
                  <div>
                    <Separator className="my-4" />
                    <h4 className="text-sm font-medium mb-2">Associated Pests</h4>
                    <div className="flex flex-wrap gap-2">
                      {item.pests.slice(0, 2).map((pest) => (
                        <Badge key={pest} variant="outline" className="flex items-center gap-1.5">
                          <Bug className="h-3.5 w-3.5" />
                          {resolvePestName(pest)}
                        </Badge>
                      ))}
                      {item.pests.length > 2 && (
                        <Badge variant="secondary">+{item.pests.length - 2} more</Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="text-xs text-muted-foreground p-6 pt-0">
                <span>By {item.author}</span>
                <span className="mx-2">•</span>
                <span>{item.date}</span>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="col-span-full text-center text-muted-foreground py-16">
            No published content found. Start by creating and publishing topics and content in the dashboard.
          </div>
        )}
      </div>
    </div>
  );
}

