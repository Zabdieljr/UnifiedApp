# Weekly Plan: November 12 - November 18

**To:** Project Stakeholders  
**From:** Lead Programmer  
**Date:** November 12, 2024  
**Subject:** Plan for Community Engagement Overhaul & Real-Time Chat Implementation

---

### **1. Executive Summary**

Following the successful stabilization of the application and the launch of the initial Community Feed, this week's focus will be a major strategic push into real-time user interaction. Our goals are twofold:
1.  **Enhance the Community Feed:** Add the most requested interactive feature—a full commenting system—to deepen engagement on the main feed.
2.  **Implement a Core Chat System:** Build a new, real-time, one-to-one messaging feature that will allow users to connect directly, exchange files, and send voice messages.

This plan will transform the application from a content-delivery platform into a truly interactive and collaborative community hub.

---

### **2. Phase 1: Community Feed Enhancement**

-   **Objective:** To complete the feature set of the main Community Feed by implementing a robust commenting system.

-   **Key Tasks & Implementation Details:**
    1.  **Data Model Extension:**
        -   **Action:** Update `docs/backend.json` to define a new `Comment` entity.
        -   **Structure:** Comments will be stored in a new sub-collection under each post: `/posts/{postId}/comments/{commentId}`. This ensures scalability and efficient data fetching.
    2.  **Commenting UI Component:**
        -   **Action:** Create a new React component that will display a list of comments for a given post and include a form to submit a new one.
        -   **Features:** The component will show the commenter's avatar, name, and the time of the comment. It will be seamlessly integrated into the existing `PostCard` component.
    3.  **Real-Time Functionality:**
        -   **Action:** The new comment list will use the `useCollection` hook to listen for real-time updates from Firestore.
        -   **Impact:** When a user submits a comment, it will appear instantly for all other users viewing the post without requiring a page refresh, creating a live conversation experience.

---

### **3. Phase 2: Core Chat System Architecture**

-   **Objective:** To design and build the foundational backend and data models required for a secure, private, one-to-one chat system.

-   **Key Tasks & Implementation Details:**
    1.  **Chat Data Modeling:**
        -   **Action:** Define two new entities in `docs/backend.json`: `ChatRoom` and `ChatMessage`.
        -   **Structure:**
            -   `/chatRooms/{roomId}`: Will store metadata about a conversation, such as the participants' UIDs and the timestamp of the last message for sorting.
            -   `/chatRooms/{roomId}/messages/{messageId}`: A sub-collection to store the individual chat messages, including text, media URLs, sender ID, and timestamps.
    2.  **Firestore Security Rules for Chat:**
        -   **Action:** Update `firestore.rules` with strict security rules for the new collections.
        -   **Logic:** Rules will ensure that only the participants of a specific `chatRoom` can read or write messages within it, guaranteeing user privacy.
    3.  **Server Actions for Chat Management:**
        -   **Action:** Create new server actions to initiate chats. One key action will be `getOrCreateChatRoomAction`, which will take two user IDs and either find the existing chat room between them or create a new one, returning the `roomId`.

---

### **4. Phase 3: Chat UI & Feature Implementation**

-   **Objective:** To build the user-facing interface for the chat system, including the floating icon, contact list, and the main conversation window.

-   **Key Tasks & Implementation Details:**
    1.  **Floating Chat Icon:**
        -   **Action:** Implement a persistent, floating chat icon at the bottom of the screen, which will open the main chat interface.
        -   **Features:** The icon will display a badge with a count of unread messages to draw user attention.
    2.  **Chat Sidebar & Contact List:**
        -   **Action:** The main chat interface will feature a sidebar that lists all of the user's ongoing conversations.
        -   **Functionality:** Each item will show the other user's avatar and name, along with a snippet of the last message sent. Clicking a conversation will open it in the main window.
    3.  **Conversation Window:**
        -   **Action:** Build the main component for displaying chat messages.
        -   **Real-Time:** This component will use the `useCollection` hook to listen for new messages in real-time.
        -   **Features:** It will include a text input for sending messages, a scrollable message history, and clear differentiation between messages sent by the current user and the other participant.
    4.  **File and Voice Message Attachments:**
        -   **Action:** Integrate the existing file upload logic into the chat input.
        -   **Functionality:** A new toolbar will be added to the chat input with buttons to:
            -   **Attach Files:** Allow users to upload images or documents.
            -   **Record Voice:** Open a dialog to record and send short audio messages.
        -   **Display:** Media will be rendered cleanly within the conversation flow (e.g., images shown inline, audio messages with a playable element).

---

This plan systematically builds a highly-requested and complex feature while also polishing our existing community tools. By the end of this 7-day cycle, we will have a fully functional, real-time chat system, significantly boosting the application's value and user engagement potential.