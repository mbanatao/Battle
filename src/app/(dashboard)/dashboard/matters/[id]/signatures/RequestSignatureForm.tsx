type AvailableDocument = {
  id: string;
  file_name: string;
  documents: { title: string | null } | null;
};

export function RequestSignatureForm({ availableDocs }: { availableDocs: AvailableDocument[] }) {
  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950">
      <p className="text-sm font-semibold">DocuSign is not connected</p>
      <p className="mt-1 text-xs">
        BatallaOS will not create a signature record or claim that an envelope was sent until the live provider integration and webhook verification are complete.
      </p>
      <p className="mt-3 text-xs opacity-80">
        {availableDocs.length > 0
          ? `${availableDocs.length} document version${availableDocs.length === 1 ? '' : 's'} will become available when e-signing is enabled.`
          : 'No document versions are currently available for signing.'}
      </p>
      <button
        type="button"
        disabled
        className="mt-4 w-full rounded-md bg-muted px-4 py-2 text-sm font-medium text-muted-foreground opacity-70"
      >
        Send via DocuSign — Not available
      </button>
    </div>
  );
}
