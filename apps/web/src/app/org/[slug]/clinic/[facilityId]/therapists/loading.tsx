import { RowsSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto">
      <RowsSkeleton rows={6} />
    </div>
  );
}
