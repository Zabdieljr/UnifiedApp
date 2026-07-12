// Pure, dependency-free poll vote-tallying logic.
// Extracted from the server action so it can be unit-tested without Firestore.
// Kept import-free (structural types only) so it also transpiles standalone.

export interface VotableOption {
    id: string;
    votes: number;
}

export interface VotablePoll<O extends VotableOption> {
    status: 'open' | 'closed';
    options: O[];
    voters?: Record<string, string>;
}

export interface PollVoteResult<O extends VotableOption> {
    ok: boolean;
    /** True when the vote was a no-op (same choice re-submitted) */
    noop?: boolean;
    error?: string;
    options?: O[];
    voters?: Record<string, string>;
    totalVotes?: number;
}

/**
 * Apply a single user's vote to a poll and return the new tallies.
 *
 * Rules:
 *  - Closed polls reject the vote.
 *  - Unknown option ids reject the vote.
 *  - Re-voting the same option is a no-op (no double count).
 *  - Changing vote moves one count from the old option to the new one.
 *  - Vote counts never go negative.
 */
export function applyPollVote<O extends VotableOption>(
    poll: VotablePoll<O>,
    userId: string,
    optionId: string,
): PollVoteResult<O> {
    if (poll.status !== 'open') {
        return { ok: false, error: 'This poll is closed' };
    }

    const voters = { ...(poll.voters || {}) };
    const previousChoice = voters[userId];

    if (previousChoice === optionId) {
        return { ok: true, noop: true };
    }

    if (!poll.options.some(o => o.id === optionId)) {
        return { ok: false, error: 'Invalid option' };
    }

    const options = poll.options.map(opt => {
        let votes = opt.votes;
        if (opt.id === previousChoice) votes -= 1; // move their vote away
        if (opt.id === optionId) votes += 1;       // to the new option
        return { ...opt, votes: Math.max(0, votes) };
    });

    voters[userId] = optionId;
    const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);

    return { ok: true, options, voters, totalVotes };
}
