
export type Product = {
  id: string;
  sku: string;
  name: string;
  price: number;
  discountPrice?: number;
  affiliatePrice?: number;
  description: string;
  image: string;
  secondaryImage?: string;
  imageHint: string;
  secondaryImageHint?: string;
  ingredientsImage?: string;
  categoryId: string;
  stockQuantity: number;
  status: 'active' | 'draft';
  featured?: boolean;
  form: 'Capsule' | 'Powder' | 'Tablet';
  size?: string;
  availableIn?: {
    id: string;
    label: string;
  }[];
  badges?: string[];
  primaryIngredients?: {
    name: string;
    description: string;
  }[];
  infoBox?: {
    enabled: boolean;
    title: string;
    text: string;
    imageUrl: string;
    imageHint: string;
  }
};

export type Review = {
  id: string;
  productId: string;
  productName: string;
  userId: string;
  displayName: string;
  rating: number;
  comment: string;
  createdAt: { seconds: number; nanoseconds: number };
};

export type Order = {
  id: string;
  orderDate: { seconds: number; nanoseconds: number };
  totalAmount: number;
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled';
  items: { productId: string; quantity: number; name: string; price: number; image: string; }[];
  shippingAddress: {
    name: string;
    address: string;
    city: string;
    zip: string;
    country: string;
  };
  affiliateCode?: string;
  transactionId?: string;
};

export type Category = {
  id: string;
  name: string;
  status: 'enabled' | 'disabled';
};

export type PromoCode = {
  id: string;
  code: string;
  promoType: 'discount' | 'gift_card';
  status: 'active' | 'inactive';
  // Fields for discount
  type?: 'percentage' | 'fixed';
  value?: number;
  // Fields for gift card
  balance?: number;
  initialValue?: number;
  validThru?: string; // MM/YY format
  transactions?: Transaction[];
};

export type Transaction = {
  orderId: string;
  amount: number;
  date: { seconds: number; nanoseconds: number };
};

export type Affiliate = {
  id: string; // Corresponds to user UID
  affiliateCode: string;
  referrals: number;
  conversionRate: number; // as a percentage
  commissionEarned: number; // Total life-time commission earned
  pendingCommission: number; // Commission not yet paid out
  totalPaid: number; // Total commission paid out
  payoutHistory?: {
    date: { seconds: number; nanoseconds: number };
    amount: number;
  }[];
};

export type ShippingAddress = {
  id?: string;
  name: string;
  address: string;
  city: string;
  zip: string;
  country: string;
  phone?: string;
  isDefault?: boolean;
};

export type UserProfile = {
  id: string;
  email: string;
  displayName?: string;
  shippingAddresses?: ShippingAddress[];
};

