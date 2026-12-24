'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import { useToast } from '@upllyft-b2b/ui';
import { ImagePlus } from 'lucide-react';
import { useId } from 'react';
import { useUploadOrgLogo } from '@/hooks/use-org-setup';

const ACCEPT = 'image/png,image/jpeg,image/webp';
const MAX_BYTES = 2 * 1024 * 1024;

/** Logo preview + upload. Saves straight away (upload, then PATCH settings). */
export function LogoField({
  slug,
  logo,
}: {
  slug: string;
  logo: string | null;
}) {
  const { toast } = useToast();
  const inputId = useId();
  const upload = useUploadOrgLogo(slug);

  const onPick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast({
        title: 'That image is too large',
        description: 'Use a file under 2 MB.',
        variant: 'destructive',
      });
      return;
    }
    upload.mutate(file, {
      onSuccess: () => toast({ title: 'Logo saved', variant: 'success' }),
      onError: (err) =>
        toast({
          title: 'Could not upload the logo',
          description: getApiErrorMessage(err),
          variant: 'destructive',
        }),
    });
  };

  return (
    <div className="flex items-center gap-4">
      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-gray-100 text-gray-400">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- just-uploaded, user-supplied
          <img src={logo} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="w-6 h-6" aria-hidden="true" />
        )}
      </div>
      <div>
        <label
          htmlFor={inputId}
          className="cursor-pointer text-sm font-medium text-teal-700 hover:text-teal-800 focus-within:ring-2 focus-within:ring-teal-500 rounded"
        >
          {upload.isPending
            ? 'Uploading…'
            : logo
              ? 'Change logo'
              : 'Upload logo'}
          <input
            id={inputId}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            disabled={upload.isPending}
            onChange={(e) => {
              onPick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        <p className="text-xs text-gray-500 mt-0.5">
          PNG, JPG or WebP, up to 2 MB.
        </p>
      </div>
    </div>
  );
}
