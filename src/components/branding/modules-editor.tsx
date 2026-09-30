'use client';

import { useBrand } from '@/context/brand-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Sprout } from 'lucide-react';

// Industry packs: optional vertical features a brand switches on. Saved with "Save Changes".
export function ModulesEditor() {
    const { brand, updateBrand } = useBrand();
    const agriculture = brand.modules?.agriculture === true;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Industry Packs</CardTitle>
                <CardDescription>
                    Turn on features built for a specific industry. Everything else in the app works for any
                    industry.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
                    <div className="flex gap-3">
                        <Sprout className="h-5 w-5 mt-0.5 shrink-0 text-muted-foreground" />
                        <div className="space-y-1">
                            <Label htmlFor="pack-agriculture" className="text-base">Agriculture</Label>
                            <p className="text-sm text-muted-foreground">
                                Pests, pest identification, moon phase planner and the farming AI advisor.
                            </p>
                        </div>
                    </div>
                    <Switch
                        id="pack-agriculture"
                        checked={agriculture}
                        onCheckedChange={(checked) =>
                            updateBrand({ modules: { ...brand.modules, agriculture: checked } })
                        }
                    />
                </div>
            </CardContent>
        </Card>
    );
}
