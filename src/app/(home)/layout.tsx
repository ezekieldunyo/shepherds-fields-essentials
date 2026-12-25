import { Bodoni_Moda, Figtree } from "next/font/google";
import { HomeFooter } from "@/components/shop/HomeFooter";
import { HomeHeader } from "@/components/shop/HomeHeader";

// Only the home page uses these, so other pages don't download them.
const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  weight: "600",
  display: "swap",
});
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

/** The home page has its own header and footer; other pages use (shop). */
export default function HomeLayout({ children }: LayoutProps<"/">) {
  return (
    <div
      className={`${bodoni.variable} ${figtree.variable} flex flex-1 flex-col font-body text-ink`}
    >
      <HomeHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <HomeFooter />
    </div>
  );
}
