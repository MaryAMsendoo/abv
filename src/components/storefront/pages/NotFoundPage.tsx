import { StorefrontFooter } from "@/components/storefront/layout/StorefrontFooter";
import { StorefrontHeader } from "@/components/storefront/layout/StorefrontHeader";
import { StoreBreadcrumb } from "@/components/storefront/layout/StoreBreadcrumb";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { StorefrontStateProvider } from "@/context/StorefrontState";

export function NotFoundPage() {
  return (
    <StorefrontStateProvider>
      <a
        className="sr-only z-50 rounded-md bg-white px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        href="#main-content"
      >
        Skip to content
      </a>
      <StorefrontHeader />
      <main className="flex flex-1 items-center py-8 sm:py-12" id="main-content">
        <Container>
          <StoreBreadcrumb currentPage="404 Error" />
          <section className="mx-auto flex min-h-[24rem] max-w-3xl flex-col items-center justify-center text-center">
            <p className="text-6xl font-semibold tracking-tight text-foreground sm:text-7xl">
              404
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Not found
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-muted sm:text-base">
              The page you visited could not be found. You can return to the
              home page or continue browsing the shop.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/">Back to home page</ButtonLink>
              <ButtonLink href="/shop" variant="outline">
                Browse the shop
              </ButtonLink>
            </div>
          </section>
        </Container>
      </main>
      <StorefrontFooter />
    </StorefrontStateProvider>
  );
}
