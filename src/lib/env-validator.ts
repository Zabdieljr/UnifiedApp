/**
 * Environment Variable Validator
 * 
 * Validates that all required environment variables are present.
 * Call this at application startup to catch configuration errors early.
 */

interface ValidationResult {
    isValid: boolean;
    missing: string[];
    warnings: string[];
}

// Required for client-side Firebase SDK
const REQUIRED_CLIENT_VARS = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_APP_ID',
] as const;

// Required for server-side Firebase Admin SDK
const REQUIRED_SERVER_VARS = [
    'FIREBASE_SERVICE_ACCOUNT_JSON',
    'FIREBASE_PROJECT_ID',
] as const;

// Optional but recommended
const OPTIONAL_VARS = [
    'NEXT_PUBLIC_FIREBASE_DATABASE_URL',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_APP_URL',
] as const;

/**
 * Validates that all required environment variables are set.
 * @param includeServer - Whether to check server-side variables (default: auto-detect)
 * @returns Validation result with missing variables
 */
export function validateEnvironment(includeServer?: boolean): ValidationResult {
    const missing: string[] = [];
    const warnings: string[] = [];

    // Check client-side variables
    for (const varName of REQUIRED_CLIENT_VARS) {
        if (!process.env[varName]) {
            missing.push(varName);
        }
    }

    // Check optional variables and add warnings
    for (const varName of OPTIONAL_VARS) {
        if (!process.env[varName]) {
            warnings.push(`Optional variable ${varName} is not set`);
        }
    }

    // Check server-side variables if on server or explicitly requested
    const isServer = typeof window === 'undefined';
    if (includeServer ?? isServer) {
        for (const varName of REQUIRED_SERVER_VARS) {
            if (!process.env[varName]) {
                missing.push(varName);
            }
        }
    }

    return {
        isValid: missing.length === 0,
        missing,
        warnings,
    };
}

/**
 * Validates environment and throws an error if required variables are missing.
 * Use this at application startup.
 */
export function assertEnvironment(): void {
    const result = validateEnvironment();

    if (!result.isValid) {
        const message = [
            'Missing required environment variables:',
            ...result.missing.map(v => `  - ${v}`),
            '',
            'Please check your .env file or deployment configuration.',
            'See .env.example for required variables.',
        ].join('\n');

        throw new Error(message);
    }

    // Log warnings in development
    if (process.env.NODE_ENV === 'development' && result.warnings.length > 0) {
        console.warn('[Environment] Warnings:', result.warnings);
    }
}

/**
 * Get a summary of the current environment configuration.
 * Useful for debugging deployment issues.
 */
export function getEnvironmentSummary(): Record<string, string> {
    return {
        NODE_ENV: process.env.NODE_ENV || 'unknown',
        FIREBASE_PROJECT: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'not set',
        HAS_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? 'yes' : 'no',
        HAS_SERVICE_ACCOUNT: process.env.FIREBASE_SERVICE_ACCOUNT_JSON ? 'yes' : 'no',
        HAS_STRIPE: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? 'yes' : 'no',
        APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'not set',
    };
}
