import { redirect } from 'next/navigation';

// A Live Stream is a room in stream format, so watching it happens on the room page
// (real video, chat and reactions). Old /live/{id} links keep working.
export default async function LiveStreamPage({ params }: { params: Promise<{ streamId: string }> }) {
    const { streamId } = await params;
    redirect(`/rooms/${encodeURIComponent(streamId)}`);
}
