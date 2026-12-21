"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { dangerButton } from "@/components/ui/styles";
import { deleteProductForever } from "@/server/actions/admin/products";
import { ConfirmButtons } from "./ConfirmButtons";
import { Dialog } from "./Dialog";
import { ErrorMessage } from "./Message";
import { useAdminAction } from "./useAdminAction";

export function DeleteProduct({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const { isBusy, message, run } = useAdminAction();
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`${dangerButton} w-full`}
      >
        Delete product
      </button>
      {isOpen && (
        <Dialog title="Delete this product?" onClose={() => setIsOpen(false)}>
          <p>
            {name} and its photos will be gone for good. To only hide it, untick
            &ldquo;Show in shop&rdquo; instead.
          </p>
          <ErrorMessage>{message}</ErrorMessage>
          <ConfirmButtons
            isBusy={isBusy}
            isDanger
            yes="Yes, delete it"
            onYes={() =>
              run(
                () => deleteProductForever({ id }),
                () => router.replace("/admin/products"),
              )
            }
            no="Keep it"
            onNo={() => setIsOpen(false)}
          />
        </Dialog>
      )}
    </>
  );
}
