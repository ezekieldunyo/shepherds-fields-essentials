import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderList } from "@/components/admin/OrderList";
import { Pager } from "@/components/admin/Pager";
import { PhoneIcon, WhatsAppIcon } from "@/components/shop/icons";
import { brandButton, card, outlineButton } from "@/components/ui/styles";
import { getCustomer } from "@/lib/admin-customers";
import { listOrders } from "@/lib/admin-orders";
import { requireAdmin } from "@/lib/auth";
import { formatGHS } from "@/lib/money";
import { formatGhanaPhone } from "@/lib/phone";
import { telHref, whatsappChatHref } from "@/lib/site";
import { customerFiltersSchema } from "@/lib/validation/admin-shop";

export const metadata: Metadata = { title: "Customer" };

const number = "text-2xl font-bold wrap-anywhere text-brand";

export default async function CustomerPage({
  params,
  searchParams,
}: PageProps<"/admin/customers/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { page } = customerFiltersSchema.parse(await searchParams);
  const [customer, { orders, hasMore }] = await Promise.all([
    getCustomer(id),
    listOrders({ status: "all", date: "any", page }, id),
  ]);
  if (!customer) notFound();

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/admin/customers"
          className="inline-flex min-h-11 items-center font-medium text-brand"
        >
          ‹ All customers
        </Link>
        <h1 className="text-2xl font-bold wrap-anywhere text-brand">
          {customer.name}
        </h1>
        <p>{formatGhanaPhone(customer.phone)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <a href={telHref(customer.phone)} className={`${brandButton} px-3!`}>
          <PhoneIcon className="size-5 shrink-0" />
          Call
        </a>
        <a
          href={whatsappChatHref(customer.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${outlineButton} px-3!`}
        >
          <WhatsAppIcon className="size-5 shrink-0" />
          WhatsApp
        </a>
        <section className={card}>
          <h2 className="text-sm font-medium">Orders</h2>
          <p className={number}>{customer.orders}</p>
        </section>
        <section className={card}>
          <h2 className="text-sm font-medium">Total spent</h2>
          <p className={number}>{formatGHS(customer.spent)}</p>
        </section>
      </div>
      <p className="text-sm text-gray-700">
        Cancelled orders, and online orders that were never paid, don&apos;t
        count.
      </p>

      <h2 className="text-lg font-semibold text-brand">Their orders</h2>
      <OrderList orders={orders} />
      <Pager
        path={`/admin/customers/${id}`}
        params={{}}
        page={page}
        hasMore={hasMore}
      />
    </div>
  );
}
