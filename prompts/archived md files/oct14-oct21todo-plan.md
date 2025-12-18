# Weekly Plan: October 14 - October 21

**To:** Project Stakeholders
**From:** Lead Programmer
**Date:** October 14, 2024
**Subject:** Plan for Platform Solidification, User Management Overhaul, and Mobile Backend Preparation

---

### **1. Executive Summary**

Following last week's successful implementation of the core content hierarchy (Topics & Sub-Topics), this week's focus shifts to ensuring long-term stability and preparing for future expansion. Our goals are threefold:
1.  **Solidify:** Conduct comprehensive end-to-end testing of the entire content creation and management lifecycle.
2.  **Enhance:** Overhaul the User Management module to create a more robust, role-based ecosystem.
3.  **Prepare:** Begin standardizing our data models and backend logic to support the upcoming Android application.

This plan will ensure the application is not only stable today but also ready for the features of tomorrow.

---

### **2. Testing & Verification of Core Modules**

Before we build further, we must guarantee that the foundation is rock-solid.

-   **Objective:** Perform a full, end-to-end testing cycle on the Topic -> Sub-Topic -> Content creation flow.
-   **Key Areas to Test:**
    1.  **CRUD Operations:** Confirm that Create, Read, Update, and Delete work flawlessly for Topics, Sub-Topics, Content Categories, and Content Types.
    2.  **Status Toggling:** Verify that the "Published" vs. "Draft" status for Topics and Sub-Topics correctly controls their visibility in the content creation form.
    3.  **Data Linking:** Ensure that associating content with topics and pests is saved and displayed correctly.
    4.  **Image Handling:** Test image uploads, replacement, and deletion for topics, sub-topics, and content items.

---

### **3. Strategic Initiative: Enhance User Management**

The current user system is functional but needs to be more scalable and secure for a production environment.

-   **Objective:** Refine the user registration and role management system.
-   **Proposed Enhancements:**
    1.  **Public-Facing Library:** Create a read-only, public version of the library (`/library`) that is visible to non-authenticated users. This will serve as the "front-end" of the application.
    2.  **"Pending" User Role:** New user registrations should default to a "pending" role with limited access (e.g., they can view the public library but not access the dashboard).
    3.  **Admin Approval Workflow:** Administrators should be able to see a list of "pending" users and approve them, assigning them a proper role (e.g., "Farmer"). This completes the user lifecycle.

---

### **4. Architectural Preparation for Android App**

To avoid rework later, we must start thinking about how a mobile app will interact with our backend. Our server actions should be structured like a clean API.

-   **Objective:** Normalize data models and centralize data-fetching logic to be reusable.
-   **Key Actions:**
    1.  **Public Data "API"**: Create a new server action, `getPublicLibraryData`, that fetches all published content, topics, and sub-topics. This single action will serve as the data source for the new public-facing library page and can eventually be used by the Android app.
    2.  **Standardize Naming & Structure:** Review our `actions.ts` files to ensure consistent naming conventions and predictable input/output structures. For example, all "get" actions should return a `{ data, error }` object.
    3.  **Documentation Review:** Update `docs/backend.json` to reflect any changes and ensure our data schema is the single source of truth for both web and future mobile development.

By tackling these items this week, we will deliver a more polished, secure, and future-proof application.
