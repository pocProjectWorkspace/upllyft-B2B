'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  useToast,
} from '@upllyft-b2b/ui';
import { AlertCircle, Download, FileText, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorState } from '@/components/error-state';
import { RowsSkeleton } from '@/components/skeletons';
import {
  useDeleteTherapistCredential,
  useTherapistCredentials,
  useUploadTherapistCredential,
} from '@/hooks/use-clinic-therapists';
import { getCredentialDownloadUrl } from '@/lib/api/clinic-therapists';
import { formatDateUS } from '@/lib/clinic-format';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = '.pdf,.jpg,.jpeg,.png';

/**
 * Uploaded compliance documents (DHA/HAAD licences, certificates). The platform
 * endpoints behind this are platform-staff only and not clinic-scoped, so the
 * section is read-only for everyone else, as on the platform (where owners got 403).
 */
export function CredentialDocuments({
  therapistId,
  canManage,
}: {
  therapistId: string;
  canManage: boolean;
}) {
  const { toast } = useToast();
  const credentials = useTherapistCredentials(therapistId, canManage);
  const remove = useDeleteTherapistCredential(therapistId);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const download = async (credentialId: string) => {
    try {
      const { url } = await getCredentialDownloadUrl(therapistId, credentialId);
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      toast({
        title: getApiErrorMessage(err, 'Couldn’t get a download link'),
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold text-gray-900">Documents</h3>
        {canManage && (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Upload Credential
          </button>
        )}
      </div>

      {!canManage ? (
        <p className="text-sm text-gray-500">
          Credential documents are reviewed by Upllyft platform staff. The
          licence status above is what this clinic maintains.
        </p>
      ) : credentials.isPending ? (
        <RowsSkeleton rows={2} />
      ) : credentials.isError ? (
        <ErrorState
          variant="inline"
          description="Couldn’t load the documents."
          error={credentials.error}
          onRetry={() => credentials.refetch()}
        />
      ) : credentials.data.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-6 text-center border border-dashed border-gray-200">
          <FileText
            className="w-8 h-8 text-gray-300 mx-auto mb-2"
            aria-hidden="true"
          />
          <p className="text-sm text-gray-500">No documents uploaded yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <caption className="sr-only">Credential documents</caption>
            <thead>
              <tr className="border-b border-gray-100">
                <th
                  scope="col"
                  className="text-left py-2 pr-4 text-xs font-medium text-gray-500 uppercase"
                >
                  Label
                </th>
                <th
                  scope="col"
                  className="text-left py-2 pr-4 text-xs font-medium text-gray-500 uppercase"
                >
                  Uploaded
                </th>
                <th
                  scope="col"
                  className="text-left py-2 pr-4 text-xs font-medium text-gray-500 uppercase"
                >
                  Expiry
                </th>
                <th
                  scope="col"
                  className="text-right py-2 text-xs font-medium text-gray-500 uppercase"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {credentials.data.map((c) => {
                const expired =
                  !!c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <tr key={c.id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <FileText
                          className="w-4 h-4 text-gray-400 flex-shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-sm font-medium text-gray-900">
                          {c.label || c.fileName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-sm text-gray-500">
                      {formatDateUS(c.createdAt)}
                    </td>
                    <td className="py-3 pr-4">
                      {c.expiresAt ? (
                        <span className="flex items-center gap-1.5">
                          <span className="text-sm text-gray-500">
                            {formatDateUS(c.expiresAt)}
                          </span>
                          {expired && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-red-50 text-red-600 rounded">
                              Expired
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => download(c.id)}
                          className="p-1.5 text-gray-400 hover:text-teal-600 rounded-lg hover:bg-teal-50"
                          aria-label={`Download ${c.label || c.fileName}`}
                        >
                          <Download className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              id: c.id,
                              label: c.label || c.fileName,
                            })
                          }
                          disabled={remove.isPending}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50"
                          aria-label={`Delete ${c.label || c.fileName}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(o) => !o && setConfirmDelete(null)}
        title="Delete this document?"
        description={`${confirmDelete?.label ?? 'The document'} will be removed from storage. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        busy={remove.isPending}
        onConfirm={() => {
          if (!confirmDelete) return;
          remove.mutate(confirmDelete.id, {
            onSuccess: () => {
              toast({ title: 'Credential deleted', variant: 'success' });
              setConfirmDelete(null);
            },
            onError: (err) =>
              toast({
                title: getApiErrorMessage(err, 'Couldn’t delete the document'),
                variant: 'destructive',
              }),
          });
        }}
      />

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Credential</DialogTitle>
            <DialogDescription>PDF, JPG, or PNG. Max 10MB.</DialogDescription>
          </DialogHeader>
          {uploadOpen && (
            <UploadForm
              therapistId={therapistId}
              onClose={() => setUploadOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function UploadForm({
  therapistId,
  onClose,
}: {
  therapistId: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const upload = useUploadTherapistCredential(therapistId);
  const [file, setFile] = useState<File | null>(null);
  const [label, setLabel] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!file || !label.trim()) return;
    if (file.size > MAX_FILE_SIZE) {
      setError('File size must be under 10MB.');
      return;
    }
    const form = new FormData();
    form.append('file', file);
    form.append('label', label.trim());
    if (expiresAt) form.append('expiresAt', new Date(expiresAt).toISOString());
    setError(null);
    upload.mutate(form, {
      onSuccess: () => {
        toast({ title: 'Credential uploaded', variant: 'success' });
        onClose();
      },
      onError: (err) =>
        setError(getApiErrorMessage(err, 'Upload failed. Please try again.')),
    });
  };

  const input =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent';

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label
          htmlFor="cred-file"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          File <span className="text-red-500">*</span>
        </label>
        <input
          id="cred-file"
          type="file"
          accept={ACCEPTED_TYPES}
          onChange={(ev) => {
            const f = ev.target.files?.[0] ?? null;
            setFile(f);
            setError(
              f && f.size > MAX_FILE_SIZE
                ? 'File size must be under 10MB.'
                : null,
            );
          }}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
        />
      </div>
      <div>
        <label
          htmlFor="cred-label"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Label <span className="text-red-500">*</span>
        </label>
        <input
          id="cred-label"
          type="text"
          value={label}
          onChange={(ev) => setLabel(ev.target.value)}
          placeholder="e.g. HAAD Licence, DHA Registration"
          className={input}
        />
      </div>
      <div>
        <label
          htmlFor="cred-expiry"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Expiry Date <span className="text-gray-400">(optional)</span>
        </label>
        <input
          id="cred-expiry"
          type="date"
          value={expiresAt}
          onChange={(ev) => setExpiresAt(ev.target.value)}
          className={input}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl"
        >
          <AlertCircle
            className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <button
          type="button"
          onClick={onClose}
          disabled={upload.isPending}
          className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={upload.isPending || !file || !label.trim()}
          className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-teal-600 rounded-xl hover:bg-teal-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          {upload.isPending ? 'Uploading…' : 'Upload'}
        </button>
      </div>
    </form>
  );
}
