# BEZA UnifiedAPP - Smart Farming Companion

Am Zabdiel Welcome to BEZA UnifiedAPP, a comprehensive web application designed to be a smart companion for modern farmers and agricultural professionals. It provides a suite of tools to manage farm operations, identify pests, consult with experts, and access a library of agricultural knowledge.

## About The Project

This application is built with a modern web stack, leveraging server-side rendering for performance and a rich, interactive user interface for a seamless user experience. It connects to Firebase for backend services, including authentication, database, and file storage.

### Key Features

*   **Dashboard**: A central hub providing an at-a-glance overview of key metrics, including user statistics, content engagement, and system health.
*   **AI-Powered Pest Identification**: Utilizes Google's generative AI (via Genkit) to identify agricultural pests from either an uploaded image or a textual description.
*   **Hierarchical Topics Management**: Create and manage a multi-level content structure with Main Topics, Sub-Topics, and Sub-Sub-Topics, complete with dynamic category management.
*   **Content & Library Management**: Administrators can create, manage, and view content for the public-facing library, complete with filters and image uploads.
*   **Pest Database**: A dedicated module to manage a comprehensive list of agricultural pests, including their types and categories.
*   **Consultations Management**: A system for users to submit questions and for administrators to manage and assign those consultations to agricultural advisors.
*   **Moon Phase Tracking**: A dedicated page to view the current moon phase and a full monthly lunar calendar, powered by an external API.
*   **User Management**: A directory to view and manage all registered users, including their roles and activity.
*   **Advisor & Sponsor Directories**: Manage lists of agricultural advisors and content sponsors.
*   **Media Storage Management**: An interface to view, upload, replace, and delete files in Firebase Storage, with built-in diagnostic checks.
*   **User Profile & Theme Settings**: Allows users to update their profile information (name, email, avatar) and customize the application's appearance with multiple themes.

## Technology Stack

This project is built with the following technologies:

*   **Framework**: [Next.js v15.3.3](https://nextjs.org/) (with App Router)
*   **Language**: [TypeScript](https://www.typescriptlang.org/)
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
*   **UI Components**: [Shadcn/ui](https://ui.shadcn.com/)
*   **Generative AI**: [Firebase Genkit](https://firebase.google.com/docs/genkit)
*   **Backend & Database**: [Firebase](https://firebase.google.com/) (Authentication, Firestore, Storage)
*   **Forms**: [React Hook Form](https://react-hook-form.com/) & [Zod](https://zod.dev/) for validation

## Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

*   Node.js (v18 or later recommended)
*   npm or yarn

### Installation & Setup

1.  **Clone the repository:**
    ```sh
    git clone <your-repository-url>
    cd <repository-directory>
    ```

2.  **Install NPM packages:**
    ```sh
    npm install
    ```

3.  **Set up environment variables:**
    Create a `.env` file in the root of the project and add your Firebase project credentials. You can get these from your Firebase project settings.

    ```
    # Firebase Admin SDK Configuration
    FIREBASE_PROJECT_ID="your-firebase-project-id"
    FIREBASE_CLIENT_EMAIL="your-firebase-client-email"
    FIREBASE_PRIVATE_KEY="your-firebase-private-key"
    FIREBASE_STORAGE_BUCKET="your-firebase-storage-bucket.appspot.com"

    # Gemini API Key for Genkit
    GEMINI_API_KEY="your-gemini-api-key"
    ```

4.  **Run the development server:**
    This command starts the Next.js application.
    ```sh
    npm run dev
    ```

5.  **Run the Genkit development server:**
    In a separate terminal, this command starts the Genkit AI flows so your app can use them.
    ```sh
    genkit dev
    ```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result. The Genkit development UI will be available at [http://localhost:4000](http://localhost:4000).
