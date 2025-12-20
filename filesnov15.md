# Project File Tree (November 15)

This document provides a complete list of all files and directories in the BEZA UnifiedAPP application as of this date.

```
.
├── .env
├── README.md
├── apphosting.yaml
├── collaboration-guide.md
├── components.json
├── docs
│   └── backend.json
├── firestore.rules
├── next.config.js
├── package.json
├── prompts
│   ├── archived md files
│   │   ├── 12v2-prepublish-plan.md
│   │   ├── 12v2-prepublish-task.md
│   │   ├── issues-to-fix.md
│   │   ├── oct12-prepublish-plan.md
│   │   ├── oct12-prepublish-task.md
│   │   ├── oct12-prepublish.md
│   │   ├── oct12v2-prepublish.md
│   │   ├── oct14-fix-task.md
│   │   ├── oct14-oct21todo-plan.md
│   │   ├── oct14-prefix.md
│   │   ├── oct14-prepublish-plan.md
│   │   ├── oct7-oct13.md
│   │   ├── subtopics-plan.md
│   │   ├── subtopics-tasks.md
│   │   ├── topics-implementations.md
│   │   └── topics-tasks.md
│   ├── fullcrmbugs.md
│   ├── fullcrmtasks.md
│   ├── fullurmtasks.md
│   ├── nov8-workdone.md
│   ├── oct17fullcrmplan.md
│   ├── oct17fullurmplan.md
│   ├── octmvpudapte.md
│   ├── plan-nov12-tonov18.md
│   └── progress-report.md
├── src
│   ├── ai
│   │   ├── dev.ts
│   │   ├── flows
│   │   │   ├── ai-chat-farming-advice.ts
│   │   │   ├── summarize-feed-flow.ts
│   │   │   └── summarize-posts.ts
│   │   └── genkit.ts
│   ├── app
│   │   ├── (dashboard)
│   │   │   ├── advisors
│   │   │   │   └── page.tsx
│   │   │   ├── ai-consultant
│   │   │   │   ├── _components
│   │   │   │   │   └── consultant-form.tsx
│   │   │   │   ├── actions.ts
│   │   │   │   └── page.tsx
│   │   │   ├── ai-summary
│   │   │   │   ├── _components
│   │   │   │   │   └── summary-form.tsx
│   │   │   │   ├── actions.ts
│   │   │   │   └── page.tsx
│   │   │   ├── community
│   │   │   │   └── page.tsx
│   │   │   ├── consultations
│   │   │   │   ├── create
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── contents
│   │   │   │   ├── categories
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── create
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── page.tsx
│   │   │   │   └── types
│   │   │   │       └── page.tsx
│   │   │   ├── crm
│   │   │   │   ├── [userId]
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── dashboard
│   │   │   │   └── page.tsx
│   │   │   ├── layout.tsx
│   │   │   ├── media
│   │   │   │   └── page.tsx
│   │   │   ├── moon-phase
│   │   │   │   └── page.tsx
│   │   │   ├── pest-identification
│   │   │   │   └── page.tsx
│   │   │   ├── pests
│   │   │   │   ├── create
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── page.tsx
│   │   │   │   └── types
│   │   │   │       └── page.tsx
│   │   │   ├── settings
│   │   │   │   └── page.tsx
│   │   │   ├── sponsors
│   │   │   │   └── page.tsx
│   │   │   ├── topics
│   │   │   │   ├── [topicId]
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── categories
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   └── users
│   │   │       ├── page.tsx
│   │   │       └── roles
│   │   │           └── page.tsx
│   │   ├── actions
│   │   │   ├── content-meta-actions.ts
│   │   │   ├── subtopic-actions.ts
│   │   │   ├── topic-actions.ts
│   │   │   └── topic-category-actions.ts
│   │   ├── actions.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── library
│   │   │   └── page.tsx
│   │   ├── oct14-18progressreport.md
│   │   ├── page.tsx
│   │   └── nov14progress.md
│   ├── components
│   │   ├── FirebaseErrorListener.tsx
│   │   ├── add-advisor-dialog.tsx
│   │   ├── add-sponsor-dialog.tsx
│   │   ├── add-user-dialog.tsx
│   │   ├── auth
│   │   │   └── role-based-guard.tsx
│   │   ├── community
│   │   │   ├── attach-media-dialog.tsx
│   │   │   ├── comment-section.tsx
│   │   │   ├── delete-post-dialog.tsx
│   │   │   ├── edit-post-dialog.tsx
│   │   │   ├── new-post-form.tsx
│   │   │   ├── post-card.tsx
│   │   │   └── topic-browser.tsx
│   │   ├── content-form-dialog.tsx
│   │   ├── content-form.tsx
│   │   ├── contents
│   │   │   ├── content-meta-dialog.tsx
│   │   │   ├── delete-content-meta-button.tsx
│   │   │   └── seed-content-meta-button.tsx
│   │   ├── crm
│   │   │   ├── client-consultations-list.tsx
│   │   │   ├── client-details-header.tsx
│   │   │   ├── client-tasks-list.tsx
│   │   │   ├── clients-table.tsx
│   │   │   ├── create-follow-up-task-dialog.tsx
│   │   │   ├── edit-client-button-wrapper.tsx
│   │   │   └── log-interaction-dialog.tsx
│   │   ├── dashboard
│   │   │   └── my-tasks-widget.tsx
│   │   ├── dashboard-client.tsx
│   │   ├── dashboard-nav.tsx
│   │   ├── delete-content-dialog.tsx
│   │   ├── delete-file-button.tsx
│   │   ├── delete-pest-dialog.tsx
│   │   ├── delete-pest-type-button.tsx
│   │   ├── delete-sponsor-dialog.tsx
│   │   ├── delete-user-dialog.tsx
│   │   ├── edit-consultation-dialog.tsx
│   │   ├── edit-pest-dialog.tsx
│   │   ├── edit-sponsor-dialog.tsx
│   │   ├── edit-user-dialog.tsx
│   │   ├── icons.tsx
│   │   ├── library-content.tsx
│   │   ├── media-upload-form.tsx
│   │   ├── moon-icon.tsx
│   │   ├── moon-phase-calendar-card.tsx
│   │   ├── moon-phase-card.tsx
│   │   ├── pending-approval-page.tsx
│   │   ├── pest-identification-form.tsx
│   │   ├── pest-type-dialog.tsx
│   │   ├── replace-file-button.tsx
│   │   ├── seed-button.tsx
│   │   ├── seed-pest-types-button.tsx
│   │   ├── seed-pests-button.tsx
│   │   ├── subtopics
│   │   │   ├── add-subtopic-dialog.tsx
│   │   │   ├── delete-subtopic-dialog.tsx
│   │   │   ├── edit-gallery-image-dialog.tsx
│   │   │   ├── edit-subtopic-dialog.tsx
│   │   │   ├── replace-gallery-image-dialog.tsx
│   │   │   ├── subtopic-gallery-dialog.tsx
│   │   │   └── subtopics-table.tsx
│   │   ├── theme-provider.tsx
│   │   ├── topics
│   │   │   ├── add-topic-dialog.tsx
│   │   │   ├── delete-topic-category-button.tsx
│   │   │   ├── delete-topic-dialog.tsx
│   │   │   ├── edit-topic-dialog.tsx
│   │   │   ├── seed-topic-categories-button.tsx
│   │   │   ├── topic-category-dialog.tsx
│   │   │   └── topics-table.tsx
│   │   ├── ui
│   │   │   ├── accordion.tsx
│   │   │   ├── alert-dialog.tsx
│   │   │   ├── alert.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── button.tsx
│   │   │   ├── calendar.tsx
│   │   │   ├── card.tsx
│   │   │   ├── carousel.tsx
│   │   │   ├── chart.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── collapsible.tsx
│   │   │   ├── command.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── form.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── popover.tsx
│   │   │   ├── progress.tsx
│   │   │   ├── radio-group.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── select.tsx
│   │   │   ├── separator.tsx
│   │   │   ├── sheet.tsx
│   │   │   ├── sidebar.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── slider.tsx
│   │   │   ├── switch.tsx
│   │   │   ├── table.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── toast.tsx
│   │   │   ├── toaster.tsx
│   │   │   └── tooltip.tsx
│   │   ├── user-actions-menu.tsx
│   │   └── users-table.tsx
│   ├── context
│   │   └── role-provider.tsx
│   ├── docs
│   │   └── backend.json
│   ├── firebase
│   │   ├── auth
│   │   │   └── use-user.tsx
│   │   ├── client-provider.tsx
│   │   ├── error-emitter.ts
│   │   ├── errors.ts
│   │   ├── firestore
│   │   │   ├── use-collection.tsx
│   │   │   └── use-doc.tsx
│   │   ├── index.ts
│   │   ├── non-blocking-login.tsx
│   │   ├── non-blocking-updates.tsx
│   │   └── provider.tsx
│   ├── firestore.rules
│   ├── hooks
│   │   ├── use-mobile.tsx
│   │   └── use-toast.ts
│   ├── lib
│   │   ├── data.ts
│   │   ├── firebase
│   │   │   ├── admin-app.ts
│   │   │   └── config.ts
│   │   ├── media-data.ts
│   │   ├── placeholder-images.json
│   │   ├── placeholder-images.ts
│   │   ├── posts-data.ts
│   │   ├── sponsors-data.ts
│   │   └── utils.ts
│   ├── nov10to22progress.md
│   └── nov8-workdone.md
├── storage.rules
├── tailwind.config.ts
└── tsconfig.json
```
