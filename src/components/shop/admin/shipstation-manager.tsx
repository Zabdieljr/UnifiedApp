'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, Package, Truck, CheckCircle, AlertCircle } from 'lucide-react';
import { getRates, createLabel, type RateQuote } from '@/app/admin/orders/actions';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ShipStationManagerProps {
    order: any; // Type as needed
}

export function ShipStationManager({ order }: ShipStationManagerProps) {
    const [loadingRates, setLoadingRates] = useState(false);
    const [rates, setRates] = useState<RateQuote[]>([]);
    const [selectedRate, setSelectedRate] = useState<string | null>(null);
    const [creatingLabel, setCreatingLabel] = useState(false);
    const [labelResult, setLabelResult] = useState<{ trackingNumber: string, labelUrl: string } | null>(
        order.trackingNumber ? { trackingNumber: order.trackingNumber, labelUrl: order.labelUrl } : null
    );

    const { toast } = useToast();

    const isSimulated = order.shipStationSync?.simulated || true;
    const isShipped = order.status === 'Shipped' || !!labelResult;

    const handleGetRates = async () => {
        setLoadingRates(true);
        try {
            const res = await getRates(await getIdTokenOrThrow(), order.id);
            if (res.success) {
                setRates(res.rates);
                toast({ title: "Rates Fetched", description: "Showing available carriers from ShipStation (Simulated)." });
            } else {
                toast({ variant: "destructive", title: "Error", description: "Failed to fetch rates." });
            }
        } catch (e) {
            toast({ variant: "destructive", title: "Error", description: "Unexpected error." });
        } finally {
            setLoadingRates(false);
        }
    };

    const handleCreateLabel = async () => {
        if (!selectedRate) return;
        const rate = rates.find(r => r.serviceCode === selectedRate);
        if (!rate) return;

        setCreatingLabel(true);
        try {
            const res = await createLabel(await getIdTokenOrThrow(), order.id, rate);
            if (res.success && res.trackingNumber && res.labelUrl) {
                setLabelResult({ trackingNumber: res.trackingNumber, labelUrl: res.labelUrl });
                toast({ title: "Label Created", description: `Order shipped via ${rate.serviceName}` });
            } else {
                toast({ variant: "destructive", title: "Error", description: res.error || "Failed to create label." });
            }
        } catch (e) {
            toast({ variant: "destructive", title: "Error", description: "Unexpected error." });
        } finally {
            setCreatingLabel(false);
        }
    };

    return (
        <Card className="w-full border-2 border-indigo-500/20 shadow-lg overflow-hidden">
            <div className="bg-indigo-950/30 p-1">
                <div className="h-1 w-full bg-gradient-to-r from-cyan-500 to-purple-500"></div>
            </div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="space-y-1">
                    <CardTitle className="text-xl flex items-center gap-2">
                        <Truck className="h-5 w-5 text-indigo-400" />
                        ShipStation Manager
                    </CardTitle>
                    <CardDescription>Manage shipping, rates, and labels.</CardDescription>
                </div>
                <Badge variant={isSimulated ? "outline" : "default"} className={isSimulated ? "border-green-500 text-green-500" : ""}>
                    {isSimulated ? "Simulated Mode" : "Connected"}
                </Badge>
            </CardHeader>

            <CardContent className="space-y-6 pt-4">
                {/* Shipment Details Preview */}
                <div className="grid grid-cols-2 gap-4 text-sm p-4 bg-muted/50 rounded-lg">
                    <div>
                        <p className="text-muted-foreground">Ship To:</p>
                        <p className="font-medium">{order.shippingAddress?.name}</p>
                        <p>{order.shippingAddress?.address}, {order.shippingAddress?.city}</p>
                        <p>{order.shippingAddress?.zip}, {order.shippingAddress?.country}</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Package Info:</p>
                        <p>Weight: 1.5 lbs (Est)</p>
                        <p>Dims: 12x8x4 in</p>
                        <p>Items: {order.items?.length || 0}</p>
                    </div>
                </div>

                {/* Action Area */}
                {!isShipped ? (
                    <div className="space-y-4">
                        {!rates.length ? (
                            <div className="flex flex-col items-center justify-center py-6 space-y-4 border rounded-lg border-dashed">
                                <Package className="h-10 w-10 text-muted-foreground/50" />
                                <p className="text-muted-foreground text-sm">No rates calculated yet.</p>
                                <Button onClick={handleGetRates} disabled={loadingRates}>
                                    {loadingRates ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Truck className="mr-2 h-4 w-4" />}
                                    Get Shipping Rates
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-4 animate-in fade-in zoom-in-95 duration-300">
                                <h4 className="text-sm font-medium">Select a Rate:</h4>
                                <RadioGroup value={selectedRate || ''} onValueChange={setSelectedRate}>
                                    {rates.map((rate) => (
                                        <div key={rate.serviceCode} className={`flex items-center justify-between space-x-2 border p-3 rounded-md transition-all ${selectedRate === rate.serviceCode ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'}`}>
                                            <div className="flex items-center space-x-2">
                                                <RadioGroupItem value={rate.serviceCode} id={rate.serviceCode} />
                                                <Label htmlFor={rate.serviceCode} className="font-medium cursor-pointer">{rate.serviceName}</Label>
                                            </div>
                                            <span className="font-bold">${rate.shippingAmount.toFixed(2)}</span>
                                        </div>
                                    ))}
                                </RadioGroup>
                                <div className="flex justify-end pt-2">
                                    <Button onClick={handleCreateLabel} disabled={!selectedRate || creatingLabel} className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-md">
                                        {creatingLabel ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Package className="mr-2 h-4 w-4" />}
                                        Generate Label
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-6 text-center space-y-4 animate-in fade-in zoom-in-95">
                        <div className="flex justify-center">
                            <CheckCircle className="h-12 w-12 text-green-500" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-green-700 dark:text-green-400">Order Shipped!</h3>
                            <p className="text-muted-foreground text-sm">Tracking Number: <span className="font-mono text-foreground">{labelResult?.trackingNumber}</span></p>
                        </div>
                        {labelResult?.labelUrl && (
                            <div className="pt-2">
                                <Button variant="outline" size="sm" asChild>
                                    <a href={labelResult.labelUrl} target="_blank" rel="noopener noreferrer">View Label</a>
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

