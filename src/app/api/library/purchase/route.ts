import { NextRequest, NextResponse } from 'next/server';
import { recordDocumentPurchase, getLibraryDocument } from '@/app/actions/library-actions';

/**
 * POST /api/library/purchase
 * 
 * Records a document purchase after payment is processed.
 * This is called after successful payment through NMI.
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { documentId, userId, paymentDetails } = body;

        // Validate required fields
        if (!documentId || !userId || !paymentDetails) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // Verify document exists and is purchasable
        const document = await getLibraryDocument(documentId);
        if (!document) {
            return NextResponse.json(
                { error: 'Document not found' },
                { status: 404 }
            );
        }

        if (document.accessType !== 'paid') {
            return NextResponse.json(
                { error: 'Document is not a paid document' },
                { status: 400 }
            );
        }

        // Record the purchase
        const result = await recordDocumentPurchase(documentId, userId, {
            amount: paymentDetails.amount,
            currency: paymentDetails.currency || 'USD',
            paymentId: paymentDetails.paymentId,
            paymentMethod: paymentDetails.paymentMethod || 'nmi',
        });

        if (!result.success) {
            return NextResponse.json(
                { error: result.error },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            purchaseId: result.purchaseId,
            message: 'Document purchased successfully'
        });

    } catch (error: any) {
        console.error('[API/library/purchase] Error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
