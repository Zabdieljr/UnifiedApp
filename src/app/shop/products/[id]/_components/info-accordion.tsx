'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const accordionItems = [
  {
    value: 'benefits',
    trigger: 'Benefits',
    content:
      'Our formula unites organic camu camu and acerola cherry extracts with 11 other antioxidant-rich fruits and berries for a 100% natural form of essential vitamin C to support your immune system, healthy collagen, and overall well-being.',
  },
  {
    value: 'ingredients',
    trigger: 'Ingredients',
    content:
      'Organic Camu Camu Berry, Organic Acerola Cherry, Organic Amla Berry, Organic Rhubarb Root, Organic Cranberry, Organic Lemon Peel, Organic Acai Berry, Organic Goji Berry, Organic Blueberry, Organic Sprouted Buckwheat. Other Ingredients: Vegetable Capsule (Pullulan).',
  },
  {
    value: 'how-to-take',
    trigger: 'How to Take',
    content:
      'Take 1 capsule daily with or without food. For best results, we recommend taking it in the morning. Capsules can be opened and the contents added to a smoothie or juice.',
  },
  {
    value: 'synergy-standards',
    trigger: 'Pure Synergy Standards',
    content:
      'Our products are made with organic, non-GMO ingredients and are rigorously tested for purity and potency. We are committed to sustainability and ethical sourcing practices.',
  },
    {
    value: 'product-testing',
    trigger: 'Product Testing',
    content:
      'Every batch is third-party tested for heavy metals, microbes, and other contaminants to ensure it meets our strict quality standards. We believe in full transparency and stand by the purity of our products.',
  },
];

export function InfoAccordion() {
  return (
    <Accordion type="single" collapsible className="w-full">
      {accordionItems.map((item) => (
        <AccordionItem value={item.value} key={item.value}>
          <AccordionTrigger className="text-base font-medium hover:no-underline py-4">
            {item.trigger}
          </AccordionTrigger>
          <AccordionContent className="text-muted-foreground">
            {item.content}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
