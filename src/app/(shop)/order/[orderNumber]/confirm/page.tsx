import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmPayment } from "@/components/shop/ConfirmPayment";

export const metadata: Metadata = {
  title: "Confirming your payment",
  robots: { index: false },
};

type Props = Pick<PageProps<"/order/[orderNumber]/confirm">, "params">;

async function Confirm({ params }: Props) {
  const { orderNumber } = await params;
  return <ConfirmPayment orderNumber={orderNumber.toUpperCase()} />;
}

/** Paystack sends the customer back here after paying or cancelling. */
export default function ConfirmPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense>
        <Confirm params={params} />
      </Suspense>
    </div>
  );
}
