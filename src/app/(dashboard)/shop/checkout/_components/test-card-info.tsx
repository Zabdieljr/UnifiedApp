
'use client';

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Terminal, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const testCards = [
    { type: 'Approved', number: '4007000000027' },
    { type: 'Declined', number: '4007000000043' },
    { type: 'AVS Mismatch', number: '4007000000084' },
    { type: 'CVV Mismatch', number: '4007000000100' },
];

export default function TestCardInfo() {
  const { toast } = useToast();

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: `${type} Card Copied`,
      description: 'The test card number has been copied to your clipboard.',
    });
  };

  return (
    <Alert>
        <Terminal className="h-4 w-4" />
        <AlertTitle className="font-bold">NMI Test Environment</AlertTitle>
        <AlertDescription>
            Use these card numbers to test the checkout process. Use any future date (e.g., 12/25) and any 3-digit CVV.
        </AlertDescription>
        <div className="mt-4 space-y-2">
            {testCards.map((card) => (
            <div key={card.type} className="flex items-center justify-between text-sm font-mono bg-muted p-2 rounded-md">
                <span className="text-muted-foreground">{card.type}: <span className="text-foreground">{card.number}</span></span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleCopy(card.number, card.type)}>
                    <Copy className="h-3 w-3" />
                </Button>
            </div>
            ))}
        </div>
    </Alert>
  );
}

