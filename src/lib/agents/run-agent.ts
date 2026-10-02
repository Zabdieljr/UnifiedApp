// Server-side only (no 'use server'): what each AI agent does when an admin presses "Run now".
// Agents write through the Admin SDK as their own member profile (users/agent-*), and everything
// they create is marked authorIsAgent / createdByAgent so the UI can show an "AI Agent" badge.

import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { generateWithFallback } from '@/ai/genkit';
import { adminDb, adminRtdb, adminStorage } from '@/firebase/admin';
import { AGENTS, AgentDefinition, AgentId, agentUid, CHAT_LIMITS, DEFAULT_AGENT_AUDIENCE, nextRoomSlot } from './definitions';

export interface AgentRunResult {
    ok: boolean;
    summary: string;
    link?: string;
    checks?: { name: string; ok: boolean; detail: string }[];
}


function definition(id: AgentId): AgentDefinition {
    return AGENTS.find(a => a.id === id)!;
}

/** Brand + audience context so agents write for this community, not a generic one. */
async function context(): Promise<{ brand: string; tagline: string; audience: string }> {
    const brandDoc = (await adminDb.doc('settings/brand').get()).data();
    const cfg = (await adminDb.doc('agents_config/settings').get()).data();
    return {
        brand: brandDoc?.identity?.name || 'our community',
        tagline: brandDoc?.identity?.tagline || '',
        audience: cfg?.audience || DEFAULT_AGENT_AUDIENCE,
    };
}

async function write<T extends z.ZodTypeAny>(agent: AgentDefinition, task: string, schema: T): Promise<z.infer<T>> {
    const { brand, tagline, audience } = await context();
    const { output } = await generateWithFallback({
        system: `You are ${agent.name}, the ${agent.role} of ${brand}${tagline ? ` ("${tagline}")` : ''}, an online community for ${audience}.
You are an AI agent and never pretend to be human. Write in friendly, practical American English for working professionals.
Never invent specific code section numbers, prices, laws, company names or job openings. Keep safety advice general and point people to the NEC, OSHA and their local authority.
No hashtags. At most one emoji.`,
        prompt: task,
        output: { schema },
    });
    if (!output) throw new Error('The AI returned no content');
    return output;
}

/** Make sure the agent's member profile exists (idempotent). */
export async function ensureAgentProfile(id: AgentId): Promise<string> {
    const agent = definition(id);
    const uid = agentUid(id);
    const ref = adminDb.doc(`users/${uid}`);
    if (!(await ref.get()).exists) {
        await ref.set({
            uid,
            displayName: `${agent.name} · ${agent.role}`,
            photoURL: `https://placehold.co/256x256/0b1220/facc15/png?text=${encodeURIComponent(agent.name.charAt(0))}&font=montserrat`,
            bio: `🤖 AI Agent. ${agent.description}`,
            role: 'Member',
            isAgent: true,
            agentId: id,
            followers: [],
            following: [],
            followersCount: 0,
            followingCount: 0,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        });
    }
    return uid;
}

/** Show the agent in "Active now" while enabled. */
export async function setAgentPresence(id: AgentId, online: boolean): Promise<void> {
    await adminRtdb.ref(`presence/${agentUid(id)}`).set({ state: online ? 'online' : 'offline', lastSeen: Date.now() });
}

async function publishedTopics(): Promise<{ id: string; title: string }[]> {
    const snap = await adminDb.collection('topics').where('status', '==', 'Published').get();
    return snap.docs.map(d => ({ id: d.id, title: String(d.get('title') || '') }));
}

function pick<T>(items: T[]): T {
    return items[Math.floor(Math.random() * items.length)];
}

async function createAgentPost(id: AgentId, topicId: string, content: string, media: { url: string; type: string }[] = []) {
    const agent = definition(id);
    const uid = agentUid(id);
    const profile = (await adminDb.doc(`users/${uid}`).get()).data() || {};
    const ref = await adminDb.collection('posts').add({
        content,
        topicId,
        topicPath: [topicId],
        authorId: uid,
        authorName: profile.displayName || agent.name,
        authorAvatarUrl: profile.photoURL || '',
        authorTitle: `AI Agent · ${agent.role}`,
        authorIsAgent: true,
        likedBy: [],
        reactions: {},
        commentsCount: 0,
        reshareCount: 0,
        media,
        views: 0,
        createdAt: FieldValue.serverTimestamp(),
    });
    return ref.id;
}

function topicLike(topics: { id: string; title: string }[], words: string[]) {
    return topics.find(t => words.some(w => t.title.toLowerCase().includes(w))) || pick(topics);
}

async function runCommunity(): Promise<AgentRunResult> {
    const agent = definition('community');
    const topics = await publishedTopics();
    if (topics.length === 0) return { ok: false, summary: 'No published topics to post in' };
    const topic = pick(topics);
    const { content } = await write(agent,
        `Write one short community post (max 450 characters) for the topic "${topic.title}". Share one practical tip, then end with a question that invites members to reply.`,
        z.object({ content: z.string() }));
    const postId = await createAgentPost('community', topic.id, content);

    // Reply to the most recent member (non-agent) post it hasn't replied to yet
    let replied = '';
    const recent = await adminDb.collection('posts').orderBy('createdAt', 'desc').limit(20).get();
    for (const doc of recent.docs) {
        const p = doc.data();
        if (p.authorIsAgent || p.hidden || doc.id === postId) continue;
        const mine = await doc.ref.collection('comments').where('authorId', '==', agentUid('community')).limit(1).get();
        if (!mine.empty) continue;
        const { reply } = await write(agent,
            `A member posted: """${String(p.content || '').slice(0, 800)}"""\nWrite a short, helpful, encouraging reply (max 240 characters).`,
            z.object({ reply: z.string() }));
        const profile = (await adminDb.doc(`users/${agentUid('community')}`).get()).data() || {};
        await doc.ref.collection('comments').add({
            postId: doc.id,
            parentId: null,
            authorId: agentUid('community'),
            authorName: profile.displayName || agent.name,
            authorAvatarUrl: profile.photoURL || '',
            authorIsAgent: true,
            content: reply,
            createdAt: FieldValue.serverTimestamp(),
        });
        await doc.ref.update({ commentsCount: FieldValue.increment(1) });
        replied = ` and replied to a post by ${p.authorName || 'a member'}`;
        break;
    }
    return { ok: true, summary: `Posted a tip in "${topic.title}"${replied}`, link: `/community?post=${postId}` };
}

async function runLiveRoom(): Promise<AgentRunResult> {
    const agent = definition('liveroom');
    const uid = agentUid('liveroom');
    const { title, description } = await write(agent,
        'Plan a 30-minute live audio room for tomorrow morning, like a toolbox talk or Q&A. Give a catchy title (max 60 characters) and a description (max 200 characters).',
        z.object({ title: z.string(), description: z.string() }));
    const profile = (await adminDb.doc(`users/${uid}`).get()).data() || {};
    const when = nextRoomSlot(new Date());
    const roomRef = adminDb.collection('rooms').doc();
    await roomRef.set({
        id: roomRef.id,
        title,
        description,
        categoryId: 'workshop',
        status: 'scheduled',
        scheduledFor: when,
        visibility: 'public',
        hostId: uid,
        hostName: profile.displayName || agent.name,
        hostPhotoURL: profile.photoURL || null,
        createdAt: new Date(),
        totalParticipants: 0,
        maxParticipants: 20,
        listeners: [],
        speakers: [],
        isRecording: false,
        tags: ['toolbox-talk'],
        invitedUsers: [],
        bannedUsers: [],
        peakParticipants: 0,
        handsRaisedCount: 0,
        reactionsCount: 0,
        createdByAgent: true,
    });
    const topics = await publishedTopics();
    if (topics.length > 0) {
        const topic = topicLike(topics, ['safety', 'business', 'code']);
        await createAgentPost('liveroom', topic.id,
            `🎙️ Live room tomorrow: "${title}". ${description} Join from Live Rooms.`);
    }
    return { ok: true, summary: `Scheduled "${title}" for ${when.toUTCString().slice(0, 22)} UTC`, link: '/rooms' };
}

async function runRecruiting(): Promise<AgentRunResult> {
    const agent = definition('recruiting');
    const topics = await publishedTopics();
    if (topics.length === 0) return { ok: false, summary: 'No published topics to post in' };
    const topic = topicLike(topics, ['job', 'career']);
    const { content } = await write(agent,
        'Write one post (max 450 characters) that helps members with their careers. Either practical advice on apprenticeships, licensing or interviews, or an open "who is hiring / who is looking" thread asking members to share openings. Do not invent specific job openings.',
        z.object({ content: z.string() }));
    const postId = await createAgentPost('recruiting', topic.id, content);
    return { ok: true, summary: `Posted career guidance in "${topic.title}"`, link: `/community?post=${postId}` };
}

async function runAcademy(): Promise<AgentRunResult> {
    const agent = definition('academy');
    const courses = await adminDb.collection('courses').where('isPublished', '==', true).get();
    if (courses.empty) return { ok: false, summary: 'No published courses to recommend' };
    const course = pick(courses.docs);
    const c = course.data();
    const lessons: string[] = (c.modules || []).flatMap((m: any) => (m.lessons || []).map((l: any) => l.title)).slice(0, 12);
    const { content } = await write(agent,
        `Write a "lesson of the day" post (max 400 characters) that makes members want to take the course "${c.title}" (${c.level || 'all levels'}). Course description: ${c.description}. Lessons include: ${lessons.join('; ') || 'n/a'}. Mention one specific lesson.`,
        z.object({ content: z.string() }));
    const topics = await publishedTopics();
    const topic = topics.length ? topicLike(topics, ['code', 'safety', 'career']) : null;
    if (!topic) return { ok: false, summary: 'No published topics to post in' };
    const postId = await createAgentPost('academy', topic.id, `${content}\n\n👉 Start the course: /academy/${course.id}`);
    return { ok: true, summary: `Recommended "${c.title}"`, link: `/community?post=${postId}` };
}

async function runTester(): Promise<AgentRunResult> {
    const checks: AgentRunResult['checks'] = [];
    const check = async (name: string, fn: () => Promise<string>) => {
        const started = Date.now();
        try {
            const detail = await fn();
            checks.push({ name, ok: true, detail: `${detail} (${Date.now() - started} ms)` });
        } catch (error: any) {
            checks.push({ name, ok: false, detail: friendlyError(error) });
        }
    };
    await check('Database read', async () => {
        const [posts, courses] = await Promise.all([
            adminDb.collection('posts').count().get(),
            adminDb.collection('courses').where('isPublished', '==', true).count().get(),
        ]);
        return `${posts.data().count} posts, ${courses.data().count} published courses`;
    });
    await check('Database write', async () => {
        const ref = adminDb.collection('agent_activity').doc();
        await ref.set({ agentId: 'tester', probe: true, createdAt: FieldValue.serverTimestamp() });
        await ref.delete();
        return 'wrote and deleted a test record';
    });
    await check('File storage', async () => {
        const [exists] = await adminStorage.exists();
        if (!exists) throw new Error('bucket not found');
        return 'bucket reachable';
    });
    await check('Live chat (Realtime DB)', async () => {
        const snap = await adminRtdb.ref(`presence/${agentUid('tester')}`).get();
        return snap.exists() ? 'presence readable' : 'reachable';
    });
    await check('AI', async () => {
        const { text } = await generateWithFallback({ prompt: 'Reply with the single word OK.' });
        if (!/ok/i.test(text)) throw new Error(`unexpected reply: ${text.slice(0, 40)}`);
        return 'model responded';
    });
    await check('AI writing (what content agents use)', async () => {
        const { title } = await write(definition('tester'), 'Suggest a 3-word title for a safety meeting.', z.object({ title: z.string() }));
        if (!title.trim()) throw new Error('empty title');
        return `sample: "${title.slice(0, 40)}"`;
    });
    const failed = checks.filter(c => !c.ok).length;
    return {
        ok: failed === 0,
        summary: failed === 0 ? `All ${checks.length} checks passed` : `${failed} of ${checks.length} checks failed`,
        checks,
    };
}

/** One advisor-chat answer (short, honest, on-topic). History is the last few turns. */
export async function answerAsAgent(
    id: AgentId,
    question: string,
    history: { role: 'user' | 'agent'; text: string }[],
    /** The member's app language (they may still write in the other one) */
    language: 'en' | 'es' = 'en',
): Promise<string> {
    const agent = definition(id);
    const languageRule = language === 'es'
        ? `Reply in the same language as the member's latest message; if unclear, use neutral Latin American Spanish (use "tú").`
        : `Reply in the same language as the member's latest message (English if unclear).`;
    const { brand, audience } = await context();
    const transcript = history
        .map(h => `${h.role === 'user' ? 'Member' : agent.name}: ${h.text}`)
        .join('\n');
    const { text } = await generateWithFallback({
        system: `You are ${agent.name}, the ${agent.role} of ${brand}, an online community for ${audience}. You are an AI career advisor, not a human; say so if asked.
Help with careers in the trade: apprenticeships, licensing steps, certifications, resumes, interviews, pay negotiation, finding work and growing a contracting business.
Answer in at most ${CHAT_LIMITS.answerMaxWords} words, friendly and practical. Never invent job openings, companies, laws, code sections or exact pay figures; for state-specific licensing rules, tell them to confirm with their state licensing board.
If the question is not about careers or the community, politely say you can only help with career questions.
${languageRule}`,
        prompt: `${transcript ? `Conversation so far:\n${transcript}\n\n` : ''}Member: ${question}\n${agent.name}:`,
        config: { maxOutputTokens: 400 },
    });
    return text.trim();
}

/** Short, readable error text (no raw URLs) for the dashboard. */
export function friendlyError(error: unknown): string {
    const message = String((error as any)?.message || error);
    if (/503|UNAVAILABLE|high demand|overloaded/i.test(message)) {
        return 'The AI service is busy right now (Google overload). Try again in a minute.';
    }
    if (/402|credits are depleted|prepayment/i.test(message)) {
        return 'The AI credits are used up. Add credits in Google AI Studio.';
    }
    if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(message)) {
        return 'The AI usage limit was reached. Try again later.';
    }
    if (/API key not valid|API_KEY_INVALID|401|403/i.test(message)) {
        return 'The AI service rejected the API key. Check GEMINI_API_KEY.';
    }
    if (/404|no longer available/i.test(message)) {
        return 'The AI model is no longer available. Update the model name.';
    }
    return message.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 140);
}

export async function runAgent(id: AgentId): Promise<AgentRunResult> {
    await ensureAgentProfile(id);
    switch (id) {
        case 'community': return runCommunity();
        case 'liveroom': return runLiveRoom();
        case 'recruiting': return runRecruiting();
        case 'academy': return runAcademy();
        case 'tester': return runTester();
    }
}
