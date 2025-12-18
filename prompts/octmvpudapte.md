# MYKYWA Application Overview (MVP Update - Oct 14)

**Document Purpose:** This document provides a comprehensive overview of the MYKYWA application in its current Most Viable Product (MVP) state. It details the project's purpose, data architecture, core modules, and technical implementation.

---

## 1. Project Description

**MYKYWA** is a smart farming companion designed as a comprehensive web application for modern farmers and agricultural professionals. It provides a suite of tools to manage farm operations, identify pests using AI, manage a hierarchical library of agricultural knowledge, and consult with experts.

The application is built on a modern, server-first web stack with a rich, interactive administrative dashboard for managing all aspects of the platform.

---

## 2. Technology Stack

-   **Framework**: Next.js v15.3.3
-   **Language**: TypeScript
-   **Styling**: Tailwind CSS
-   **UI Components**: Shadcn/ui
-   **Generative AI**: Firebase Genkit (for pest identification)
-   **Backend & Database**: Firebase (Authentication, Firestore, Storage)
-   **Forms & Validation**: React Hook Form & Zod

---

## 3. Data Architecture (Firestore)

The application's data is stored in Google Firestore. The structure is designed to be scalable and secure, with clear separation between different data entities.

-   `/users/{userId}`: Stores user profile information, including their role (`Admin`, `Farmer`, `pending`, etc.), which is critical for access control.
-   `/topics/{topicId}`: The root collection for main content themes (e.g., "Planta o Cultivo"). Contains title, category, status, and cover image.
-   `/topics/{topicId}/subtopics/{subtopicId}`: A nested sub-collection for hierarchical content. This allows for creating complex outlines (Topic -> Sub-Topic -> Sub-Sub-Topic).
-   `/contents/{contentId}`: Stores individual pieces of educational material for the public library. This collection also holds "stubs" that link back to topics marked as "Es Contenido".
-   `/pests/{pestId}`: A database of agricultural pests, including their scientific name, category, and type.
-   `/consultations/{consultationId}`: Manages user-submitted questions for agricultural advisors.
-   `/advisors/{advisorId}`: A directory of agricultural advisors.
-   `/sponsors/{sponsorId}`: A directory of content sponsors.
-   `/content-categories/{categoryId}` & `/content-types/{typeId}`: Manages the dynamic taxonomies for the content library.
-   `/pest-types/{typeId}` & `/topic-categories/{categoryId}`: Manages categories for pests and topics.

---

## 4. Core Modules & Functionality

The application is organized into several key modules, accessible via the main dashboard sidebar.

### **Content & Library Management**
-   **Contents (`/contents`):** A central hub to manage all educational content.
    -   Features two separate tables: one for standard content (articles, guides) and one for "Topic Stubs."
    -   Includes functional search and filters for category and content type.
    -   Provides actions to edit or delete content.
-   **Create/Edit Content Form (`/contents/create`):** A multi-tabbed form for creating detailed content.
    -   **Association:** Allows associating content with multiple pests and hierarchical topics (including nested sub-topics).
    -   **In-Form Editing:** Users can edit topics and sub-topics directly from this form without losing progress.
    -   **Dynamic Taxonomies:** The "Categoría" and "Tipo de contenido" dropdowns are populated from the collections managed by the admin.
-   **Category/Type Management:** Admins can create, edit, and delete their own content categories and types, providing full control over the library's organization.

### **Topic Hierarchy Management**
-   **Topics (`/topics`):** A module for creating and managing the main pillars of the knowledge base.
    -   Supports creating, editing, and deleting "Main Topics."
    -   Features a "Published/Draft" toggle switch to control visibility.
    -   Links to a dedicated page for managing nested sub-topics.
-   **Sub-Topics (`/topics/[topicId]`):** A powerful interface for building out hierarchical content.
    -   Full CRUD (Create, Read, Update, Delete) functionality for nested sub-topics.
    -   Supports up to three levels (Sub-Topic, Sub-Sub-Topic).
    -   Each sub-topic can have its own image gallery, status, and can be marked as "content" itself.

### **Pest Management & AI**
-   **Pests (`/pests`):** A full CRUD module for managing the database of agricultural pests.
-   **Pest Identification (`/pest-identification`):** An AI-powered tool that leverages Firebase Genkit.
    -   Users can either upload an image of a pest or provide a textual description.
    -   The AI analyzes the input and returns a potential identification, including scientific name, categories, and confidence level.

### **User & Advisor Management**
-   **Users (`/users`):** A directory for managing all registered users. Admins can edit user details (name, email, role) or delete users.
-   **Advisors (`/advisors`):** A directory for managing agricultural advisors, including their expertise and status.
-   **Consultations (`/consultations`):** A real-time module to view and manage user-submitted questions. The list updates automatically without page reloads.

### **Platform & User Settings**
-   **Media (`/media`):** An interface for managing files in Firebase Storage. It includes diagnostic checks, an upload form, and the ability to replace or delete existing files.
-   **Settings (`/settings`):** A page for users to manage their personal profile.
    -   **Profile:** Update name, email, and avatar.
    -   **Appearance:** Choose between Light, Dark, and Pastel themes. The selection is saved to the user's profile.
-   **Moon Phase (`/moon-phase`):** A dedicated page displaying the current moon phase and a full monthly lunar calendar, powered by an external API.

---

## 5. How It Works (Technical Flow)

-   **Data Fetching:** The application primarily uses **Server Components** to fetch initial data from Firestore, which is efficient and secure. For real-time updates (e.g., on the Consultations page), it switches to client-side hooks (`useCollection`) that listen for live changes.
-   **Data Mutation:** All Create, Update, and Delete operations are handled by **Server Actions**. These are secure, server-side functions that can be called directly from client components without needing to build separate API endpoints.
-   **AI Integration:** AI features are powered by **Firebase Genkit**. Flows are defined in `src/ai/flows/` and are called by server actions, keeping the AI logic cleanly separated.
-   **State Management:** Client-side state is managed with standard React hooks (`useState`, `useEffect`, `useMemo`). Forms are handled by `react-hook-form` for robust state management and validation.
