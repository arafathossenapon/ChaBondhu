import * as Dialog from "@radix-ui/react-dialog";
import { useRef, useState } from "react";

export function Decision({
  title,
  description,
  save,
  needsReason,
}: {
  title: string;
  description: string;
  save: (reason: string) => Promise<void>;
  needsReason?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!lock.current) {
          setOpen(next);
          setError("");
        }
      }}
    >
      <Dialog.Trigger className="button button-outline">{title}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="menu-overlay" />
        <Dialog.Content className="grower-dialog max-h-[85dvh] overflow-y-auto">
          <Dialog.Title>{title}?</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <form
            noValidate
            className="space-y-3"
            onSubmit={async (event) => {
              event.preventDefault();
              if (lock.current) return;
              const reason = String(
                new FormData(event.currentTarget).get("reason") ?? "",
              ).trim();
              if (needsReason && (!reason || reason.length > 1000)) {
                setError("Enter a reason of 1–1,000 characters.");
                return;
              }
              setError("");
              setBusy(true);
              lock.current = true;
              try {
                await save(reason);
                setOpen(false);
              } catch (failure) {
                setError(
                  failure instanceof Error
                    ? failure.message
                    : "The decision could not be saved.",
                );
              } finally {
                lock.current = false;
                setBusy(false);
              }
            }}
          >
            {needsReason && (
              <label className="form-field">
                Rejection reason
                <textarea
                  className="w-full rounded border p-2"
                  name="reason"
                  rows={4}
                  maxLength={1000}
                  required
                />
              </label>
            )}
            {error && (
              <p role="alert" className="field-error">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Dialog.Close className="button button-outline" disabled={busy}>
                Cancel
              </Dialog.Close>
              <button className="button button-leaf" disabled={busy}>
                {busy ? "Saving…" : title}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
