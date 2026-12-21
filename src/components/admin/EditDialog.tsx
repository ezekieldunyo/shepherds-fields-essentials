"use client";

import { useState, type SyntheticEvent } from "react";
import { ctaButton, dangerButton, outlineButton } from "@/components/ui/styles";
import type { ActionResult } from "@/server/actions/admin/result";
import { ConfirmButtons } from "./ConfirmButtons";
import { Dialog } from "./Dialog";
import { ErrorMessage } from "./Message";
import { useAdminAction } from "./useAdminAction";

type Props = {
  title: string;
  onSave: (text: (field: string) => string) => Promise<ActionResult>;
  /** Leave out when it can't be deleted. */
  remove?: { question: string; action: () => Promise<ActionResult> };
  onClose: () => void;
  /** The form's fields, given the message for each one. */
  children: (
    errors: Record<string, string>,
    clearError: (name: string) => void,
  ) => React.ReactNode;
};

/** A pop-up form to add, change or delete one thing. */
export function EditDialog({
  title,
  onSave,
  remove,
  onClose,
  children,
}: Props) {
  const { isBusy, message, errors, run, clearError } = useAdminAction();
  const [isAsking, setIsAsking] = useState(false);

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    run(() => onSave((field) => String(data.get(field) ?? "")), onClose);
  }

  return (
    <Dialog
      title={isAsking && remove ? remove.question : title}
      onClose={onClose}
    >
      {isAsking && remove && (
        <>
          <p>This can&apos;t be undone.</p>
          <ErrorMessage>{message}</ErrorMessage>
          <ConfirmButtons
            isBusy={isBusy}
            isDanger
            yes="Yes, delete it"
            onYes={() => run(remove.action, onClose)}
            no="Keep it"
            onNo={() => setIsAsking(false)}
          />
        </>
      )}
      {/* Hidden, not removed, so "Keep it" brings back what was typed. */}
      <form
        hidden={isAsking}
        onSubmit={onSubmit}
        onChange={(e) => {
          const { name } = e.target as Partial<HTMLInputElement>;
          if (name) clearError(name);
        }}
        noValidate
        className="space-y-4"
      >
        {children(errors, clearError)}
        {!isAsking && <ErrorMessage>{message}</ErrorMessage>}
        <div className="flex flex-col gap-3">
          <button type="submit" disabled={isBusy} className={ctaButton}>
            {isBusy ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className={outlineButton}
          >
            Go back
          </button>
          {remove && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setIsAsking(true)}
              className={dangerButton}
            >
              Delete
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
