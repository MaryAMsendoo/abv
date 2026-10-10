import Link from "next/link";

export function StoreBreadcrumb({ currentPage }: { currentPage: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-8 text-sm font-medium">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link className="hover:text-brand-copper" href="/">
            Home
          </Link>
        </li>
        <li aria-hidden="true" className="text-muted">
          /
        </li>
        <li aria-current="page" className="text-brand-copper">
          {currentPage}
        </li>
      </ol>
    </nav>
  );
}
