
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { Consultation } from '@/types/video-consultation';

export const generateInvoice = (consultation: Consultation) => {
    const doc = new jsPDF();

    // -- Header --
    doc.setFontSize(22);
    doc.text('INVOICE', 14, 22);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Invoice ID: INV-${consultation.id.slice(0, 8).toUpperCase()}`, 14, 30);
    doc.text(`Date: ${format(new Date(), 'MMM d, yyyy')}`, 14, 35);

    // -- Brand --
    doc.setFontSize(16);
    doc.setTextColor(0);
    doc.text('CD Protocol', 160, 22); // Right aligned roughly
    doc.setFontSize(10);
    doc.setTextColor(100);
    // doc.text('123 Health St.', 160, 30);
    doc.text('support@cdprotocol.com', 160, 30);

    // -- Bill To / From --
    doc.setDrawColor(200);
    doc.line(14, 45, 196, 45); // Horizontal line

    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.text('Consultant:', 14, 55);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(consultation.consultantName || 'Consultant', 14, 62);
    // doc.text(consultation.consultantEmail || '', 14, 67);

    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.text('Client:', 100, 55);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(consultation.clientName || 'Client', 100, 62);
    // doc.text(consultation.clientEmail || '', 100, 67);

    // -- Details --
    const items = [
        [
            consultation.packageType ? `Consultation Package: ${consultation.packageType}` : `Consultation: ${consultation.topic}`,
            `${consultation.duration || 30} min`,
            `${consultation.creditsCost || consultation.cost || 0} credits`
        ]
    ];

    autoTable(doc, {
        startY: 80,
        head: [['Description', 'Duration', 'Amount']],
        body: items,
        headStyles: { fillColor: [139, 92, 246] }, // Violet-500 roughly
        styles: { fontSize: 10 },
    });

    // -- Total --
    // @ts-ignore
    const finalY = doc.lastAutoTable.finalY || 100;

    doc.setFontSize(10);
    doc.setTextColor(0);
    doc.text('Total:', 150, finalY + 10);
    doc.setFontSize(12);
    doc.text(`${consultation.creditsCost || consultation.cost || 0} Credits`, 170, finalY + 10);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Status: ${consultation.paymentStatus || 'Paid'}`, 170, finalY + 16);

    // -- Footer --
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text('Thank you for using CD Protocol.', 14, 280);
    doc.text('This is a computer-generated invoice.', 14, 285);

    doc.save(`Invoice_${consultation.id}.pdf`);
};
