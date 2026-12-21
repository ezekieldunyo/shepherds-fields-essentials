import type { Metadata } from "next";
import { TrackForm } from "@/components/shop/TrackForm";

export const metadata: Metadata = {
  title: "Track your order",
  description:
    "See how your order is going with your order number and phone number.",
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-brand">Track your order</h1>
        <p>Enter your details to see how your order is going.</p>
      </div>
      <TrackForm />
    </div>
  );
}
