import Link from "next/link";

type BreadcrumbProps = { parent: { href: string; label: string }; title: string };

export function Breadcrumb({ parent, title }: BreadcrumbProps) {
  return (
    <nav aria-label={parent.label} className="mb-4 flex min-w-0 items-center gap-2 text-sm">
      <Link href={parent.href} className="shrink-0 text-brand hover:text-brand-strong">
        {parent.label}
      </Link>
      <span aria-hidden="true" className="text-border-strong">
        /
      </span>
      <span aria-current="page" className="truncate text-muted-foreground">
        {title}
      </span>
    </nav>
  );
}
