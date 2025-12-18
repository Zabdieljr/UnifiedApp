
import { LibraryContent } from '@/components/library-content';
import { getAllTopicsWithSubtopicsAction } from '@/app/actions';

export const dynamic = 'force-dynamic';

export default async function PublicLibraryPage() {
  const { topics, error } = await getAllTopicsWithSubtopicsAction();
  
  const content = topics?.map(topic => ({
      id: topic.id,
      title: topic.title,
      theme: topic.category,
      author: 'MYKYWA Team',
      date: topic.createdAt,
      imageUrl: topic.coverImageUrl || 'https://picsum.photos/seed/placeholder/600/400',
      description: topic.description,
      pests: [], // This can be populated later if needed
      isPublic: true,
  })) || [];

  return (
    <div className="container mx-auto p-4 sm:p-6">
      <LibraryContent content={content} />
    </div>
  );
}

