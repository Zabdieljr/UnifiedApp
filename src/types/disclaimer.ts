// ============================================
// Disclaimer & Consent System Types
// ============================================

/**
 * How the disclaimer is presented to the user.
 * - 'modal':    Blocking overlay that requires acknowledgment.
 * - 'checkbox': Inline checkbox embedded in a form (registration, checkout).
 * - 'banner':   Non-blocking banner (cookie / privacy notice).
 * - 'link':     Passive footer / sidebar link (no active consent required).
 */
export type DisclaimerDisplayType = 'modal' | 'checkbox' | 'banner' | 'link';

/**
 * Where in the app the disclaimer should be enforced.
 */
export type DisclaimerPlacement =
    | 'registration'
    | 'checkout'
    | 'dashboard'
    | 'footer'
    | 'profile'
    | 'global';

/**
 * Represents a single legal document managed by the admin.
 * Stored in Firestore `/disclaimers/{id}`.
 */
export interface Disclaimer {
    id: string;
    slug: string;               // Unique key, e.g. 'platform-tos', 'privacy-policy'
    title: string;              // Internal admin title
    publicTitle: string;        // User-facing title shown in modals/checkboxes
    content: string;            // Markdown or HTML body of the legal text
    version: number;            // Major version; incrementing triggers re-consent
    displayType: DisclaimerDisplayType;
    placement: DisclaimerPlacement;
    isRequired: boolean;        // If true, blocks the associated action until agreed
    isActive: boolean;          // If false, system ignores this disclaimer entirely
    createdAt: Date;
    updatedAt: Date;
    createdBy?: string;         // Admin UID who created it
    updatedBy?: string;         // Admin UID who last edited
}

/**
 * Immutable record of a user agreeing to a specific version of a disclaimer.
 * Stored in Firestore `/users/{uid}/consents/{disclaimerId_v{version}}`.
 *
 * These records are NEVER updated or deleted — they form a legal audit trail.
 */
export interface UserConsent {
    id: string;                 // Format: `{disclaimerId}_v{version}`
    disclaimerId: string;
    disclaimerSlug: string;
    version: number;            // The exact version agreed to
    agreedAt: Date;             // Server timestamp
    ipAddress?: string;         // Captured server-side from request headers
    userAgent?: string;         // Captured server-side from request headers
}

// ============================================
// Disclaimer Templates (Presets)
// ============================================

export interface DisclaimerTemplate {
    slug: string;
    title: string;
    publicTitle: string;
    content: string;
    displayType: DisclaimerDisplayType;
    placement: DisclaimerPlacement;
    isRequired: boolean;
}

/**
 * Pre-built templates for common legal documents.
 * Admins can load these into the editor as a starting point.
 */
export const DISCLAIMER_TEMPLATES: DisclaimerTemplate[] = [
    {
        slug: 'platform-tos',
        title: 'Terms of Service',
        publicTitle: 'Terms & Conditions',
        displayType: 'checkbox',
        placement: 'registration',
        isRequired: true,
        content: `# Terms & Conditions

**Effective Date:** [DATE]

Welcome to [PLATFORM_NAME]. By creating an account, you agree to the following terms:

## 1. Acceptance of Terms
By accessing or using this platform, you agree to be bound by these Terms & Conditions. If you disagree, you may not use the service.

## 2. User Accounts
- You must provide accurate information during registration.
- You are responsible for maintaining the confidentiality of your account.
- You must be at least 18 years old to create an account.

## 3. Acceptable Use
You agree NOT to:
- Post illegal, defamatory, or harmful content.
- Impersonate others or misrepresent your affiliation.
- Interfere with the platform's operation or security.

## 4. Content Ownership
- You retain ownership of content you create.
- You grant [PLATFORM_NAME] a license to display, distribute, and store your content on the platform.

## 5. Termination
We reserve the right to suspend or terminate accounts that violate these terms.

## 6. Limitation of Liability
[PLATFORM_NAME] is provided "as is." We are not liable for any indirect, incidental, or consequential damages.

## 7. Changes to Terms
We may update these terms. Continued use after changes constitutes acceptance.

**Contact:** [CONTACT_EMAIL]`,
    },
    {
        slug: 'privacy-policy',
        title: 'Privacy Policy',
        publicTitle: 'Privacy Policy',
        displayType: 'link',
        placement: 'footer',
        isRequired: false,
        content: `# Privacy Policy

**Effective Date:** [DATE]

## 1. Information We Collect
- **Account Data:** Name, email, profile photo.
- **Usage Data:** Pages visited, features used, timestamps.
- **Device Data:** Browser type, IP address, operating system.

## 2. How We Use Your Data
- Provide and improve the platform.
- Communicate with you about your account.
- Ensure security and prevent abuse.

## 3. Data Sharing
We do NOT sell your data. We may share data with:
- Service providers who assist in platform operations.
- Legal authorities when required by law.

## 4. Data Retention
We retain your data for as long as your account is active. You may request deletion at any time.

## 5. Your Rights
- **Access:** Request a copy of your data.
- **Correction:** Update inaccurate information.
- **Deletion:** Request account and data removal.

## 6. Security
We implement industry-standard measures to protect your data, but no method of transmission over the internet is 100% secure.

## 7. Contact
For privacy-related inquiries: [CONTACT_EMAIL]`,
    },
    {
        slug: 'provider-liability',
        title: 'Technical Provider Disclaimer',
        publicTitle: 'Provider Liability Notice',
        displayType: 'link',
        placement: 'footer',
        isRequired: false,
        content: `# Technical Provider Disclaimer

[PROVIDER_NAME] provides the technical infrastructure for [PLATFORM_NAME].

## Scope of Responsibility
- **[PROVIDER_NAME] is responsible for:** Platform availability, security, and technical support.
- **[PROVIDER_NAME] is NOT responsible for:** User-generated content, community management decisions, or client-specific policies.

## Content Responsibility
All content posted by users is the responsibility of the user who posted it. All community management decisions are the responsibility of the platform administrator (Client).

## Reporting Inappropriate Content
If you encounter content that violates the law or platform guidelines, please use the "Report" feature. Reports are reviewed by the platform administrator.

**Technical Provider Contact:** [PROVIDER_EMAIL]`,
    },
    {
        slug: 'purchase-agreement',
        title: 'Purchase Agreement',
        publicTitle: 'Purchase Terms',
        displayType: 'checkbox',
        placement: 'checkout',
        isRequired: true,
        content: `# Purchase Agreement

By completing this purchase, you agree to the following:

## 1. Digital Products
All digital products (courses, credits, subscriptions) are delivered electronically upon payment confirmation.

## 2. Refund Policy
- **Subscriptions:** You may cancel at any time. Access continues until the end of the billing period.
- **One-time purchases:** Refunds are available within 14 days if the content has not been substantially accessed.
- **Credits:** Non-refundable once used.

## 3. Billing
- Subscription charges recur automatically.
- You may cancel auto-renewal from your account settings.

## 4. Disputes
Contact [CONTACT_EMAIL] for billing disputes before initiating a chargeback.`,
    },
];

// ============================================
// Helper Functions
// ============================================

/**
 * Returns a template by slug, or undefined if not found.
 */
export function getTemplateBySlug(slug: string): DisclaimerTemplate | undefined {
    return DISCLAIMER_TEMPLATES.find(t => t.slug === slug);
}

/**
 * Generates the consent document ID from a disclaimer ID and version.
 * This deterministic ID prevents duplicate consent records.
 */
export function getConsentDocId(disclaimerId: string, version: number): string {
    return `${disclaimerId}_v${version}`;
}
