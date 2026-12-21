import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandButton } from "@/components/ui/styles";

export default function AdminNotFound() {
  return (
    <EmptyState
      heading="h1"
      title="We can't find this"
      message="It may have been deleted."
    >
      <Link href="/admin" className={brandButton}>
        Go to the dashboard
      </Link>
    </EmptyState>
  );
}
