import type { Metadata } from "next";
import { NotFoundMessage } from "@/components/shop/NotFoundMessage";
import ShopLayout from "./(shop)/layout";

export const metadata: Metadata = { title: "Page not found" };

// Shown for URLs that match no route. These sit outside the (shop) group, so
// the shop header and footer are added here.
export default function NotFound() {
  return (
    <ShopLayout params={Promise.resolve({})}>
      <NotFoundMessage />
    </ShopLayout>
  );
}
