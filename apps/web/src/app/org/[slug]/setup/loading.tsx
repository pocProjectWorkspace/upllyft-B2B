import { FormSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <FormSkeleton bare />
    </div>
  );
}
