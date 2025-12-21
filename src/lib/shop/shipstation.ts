import { z } from 'zod';

const SHIPSTATION_API_URL = 'https://ssapi.shipstation.com';

// ShipStation Address Schema
const AddressSchema = z.object({
    name: z.string(),
    company: z.string().optional(),
    street1: z.string(),
    street2: z.string().optional(),
    street3: z.string().optional(),
    city: z.string(),
    state: z.string(),
    postalCode: z.string(),
    country: z.string().length(2),
    phone: z.string().optional(),
    residential: z.boolean().optional(),
});

// ShipStation Order Item Schema
const OrderItemSchema = z.object({
    lineItemKey: z.string().optional(),
    sku: z.string().optional(),
    name: z.string(),
    imageUrl: z.string().optional(),
    weight: z.object({
        value: z.number().optional(),
        units: z.enum(['pounds', 'ounces', 'grams']).optional(),
    }).optional(),
    quantity: z.number(),
    unitPrice: z.number(),
    taxAmount: z.number().optional(),
    shippingAmount: z.number().optional(),
    warehouseLocation: z.string().optional(),
    options: z.array(z.any()).optional(),
    productId: z.any().optional(),
    fulfillmentSku: z.string().optional(),
    adjustment: z.boolean().optional(),
    upc: z.string().optional(),
    createDate: z.string().optional(),
    modifyDate: z.string().optional(),
});

// Create Order Schema
export const CreateOrderSchema = z.object({
    orderNumber: z.string(),
    orderKey: z.string().optional(),
    orderDate: z.string(),
    paymentDate: z.string().optional(),
    shipByDate: z.string().optional(),
    orderStatus: z.enum(['awaiting_payment', 'awaiting_shipment', 'shipped', 'on_hold', 'cancelled']),
    customerUsername: z.string().optional(),
    customerEmail: z.string().optional(),
    billTo: AddressSchema,
    shipTo: AddressSchema,
    items: z.array(OrderItemSchema),
    amountPaid: z.number().optional(),
    taxAmount: z.number().optional(),
    shippingAmount: z.number().optional(),
    customerNotes: z.string().optional(),
    internalNotes: z.string().optional(),
    gift: z.boolean().optional(),
    giftMessage: z.string().optional(),
    paymentMethod: z.string().optional(),
    requestedShippingService: z.string().optional(),
    carrierCode: z.string().optional(),
    serviceCode: z.string().optional(),
    packageCode: z.string().optional(),
    confirmation: z.string().optional(),
    shipDate: z.string().optional(),
    weight: z.object({
        value: z.number(),
        units: z.string(),
    }).optional(),
    dimensions: z.object({
        units: z.string(),
        length: z.number(),
        width: z.number(),
        height: z.number(),
    }).optional(),
    insuranceOptions: z.object({
        provider: z.string(),
        insureShipment: z.boolean(),
        insuredValue: z.number(),
    }).optional(),
    tagIds: z.array(z.number()).optional(),
});

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;

export interface ShipStationResponse {
    success: boolean;
    data?: any;
    error?: string;
}

class ShipStationClient {
    private apiKey: string;
    private apiSecret: string;
    private authHeader: string;
    private isMock: boolean;

    constructor() {
        this.apiKey = process.env.SHIPSTATION_API_KEY || '';
        this.apiSecret = process.env.SHIPSTATION_API_SECRET || '';

        // Explicitly check for mock override or missing keys
        const forceMock = process.env.NEXT_PUBLIC_USE_MOCK_SHIPPING === 'true';
        this.isMock = forceMock;

        if (!this.apiKey || !this.apiSecret) {
            if (forceMock) {
                console.warn('[ShipStation] Keys missing. Running in FORCED MOCK mode.');
            } else {
                // In production, this should likely throw, but for dev safety we warn
                // The "Jensen Standard" says fail fast, but we don't want to crash the build if envs aren't set yet.
                // We will log a CRITICAL warning.
                console.error('[ShipStation] CRITICAL: Missing API Key or Secret. Calls will FAIL.');
                // We do NOT set isMock = true automatically anymore.
                // this.isMock = true; // REMOVED
            }
        }

        const authString = `${this.apiKey}:${this.apiSecret}`;
        this.authHeader = `Basic ${Buffer.from(authString).toString('base64')}`;
    }

    private async request(endpoint: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', body?: any): Promise<ShipStationResponse> {
        if (this.isMock) {
            console.log(`[ShipStation Simulation] ${method} ${endpoint}`);
            if (body) {
                console.log(`[ShipStation Simulation] Payload:`, JSON.stringify(body, null, 2));
            }
            // Mock success response
            return { success: true, data: { mock: true, message: "Simulation success" } };
        }

        try {
            const response = await fetch(`${SHIPSTATION_API_URL}${endpoint}`, {
                method,
                headers: {
                    'Authorization': this.authHeader,
                    'Content-Type': 'application/json',
                },
                body: body ? JSON.stringify(body) : undefined,
            });

            if (!response.ok) {
                const errorText = await response.text();
                // ShipStation error messages usually come as { Message: "...", ExceptionMessage: "..." }
                try {
                    const errorJson = JSON.parse(errorText);
                    return { success: false, error: errorJson.Message || errorJson.ExceptionMessage || `HTTP Error ${response.status}` };
                } catch {
                    return { success: false, error: `HTTP Error ${response.status}: ${errorText}` };
                }
            }

            const data = await response.json();
            return { success: true, data };
        } catch (error: any) {
            console.error('ShipStation API Request Error:', error);
            return { success: false, error: error.message || 'Unknown network error' };
        }
    }

    /**
     * Creates or updates an order in ShipStation.
     * Note: ShipStation uses 'createorder' for both create and update (upsert based on orderNumber).
     */
    async createOrder(order: CreateOrderInput): Promise<ShipStationResponse> {
        return this.request('/orders/createorder', 'POST', order);
    }

    /**
     * List carriers
     */
    async listCarriers(): Promise<ShipStationResponse> {
        return this.request('/carriers', 'GET');
    }
}

export const shipstation = new ShipStationClient();
