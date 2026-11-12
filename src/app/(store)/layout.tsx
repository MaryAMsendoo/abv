import { StorefrontStateProvider } from "@/context/StorefrontState";
import { StorefrontFooter } from "@/components/storefront/layout/StorefrontFooter";
import { FooterGate } from "@/components/storefront/layout/FooterGate";
import { StorefrontHeader } from "@/components/storefront/layout/StorefrontHeader";
import { MobileTabBar } from "@/components/storefront/layout/MobileTabBar";
import { WhatsAppButton } from "@/components/storefront/layout/WhatsAppButton";
import { WelcomeOffer } from "@/components/storefront/layout/WelcomeOffer";

export default function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <a
        className="sr-only z-50 rounded-md bg-white px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        href="#main-content"
      >
        Skip to content
      </a>
      <StorefrontStateProvider>
       <div className="storefront contents">
        <StorefrontHeader />
        {children}
        <FooterGate>
          <StorefrontFooter />
        </FooterGate>
        <MobileTabBar />
        <WhatsAppButton />
        <WelcomeOffer />
       </div>
      </StorefrontStateProvider>
    </>
  );
}
