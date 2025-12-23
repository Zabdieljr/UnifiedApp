
'use client';

// Re-export the new FloatingSupportMenu as FloatingChat for backwards compatibility
// This allows existing imports to continue working

export { FloatingSupportMenu as FloatingChat } from './floating-support-menu';

// Also export the new component directly for new code
export { FloatingSupportMenu } from './floating-support-menu';
