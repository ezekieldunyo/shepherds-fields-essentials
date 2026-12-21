import { ctaButton, dangerButton, outlineButton } from "@/components/ui/styles";

/** The two buttons at the end of a pop-up question. */
export function ConfirmButtons({
  isBusy,
  isDanger = false,
  yes,
  onYes,
  no,
  onNo,
}: {
  isBusy: boolean;
  isDanger?: boolean;
  yes: string;
  onYes: () => void;
  no: string;
  onNo: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={isBusy}
        onClick={onYes}
        className={isDanger ? dangerButton : ctaButton}
      >
        {isBusy ? "Please wait…" : yes}
      </button>
      <button
        type="button"
        disabled={isBusy}
        onClick={onNo}
        className={outlineButton}
      >
        {no}
      </button>
    </div>
  );
}
