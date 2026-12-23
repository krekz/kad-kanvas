import { FOOTER_LINKS } from "@/lib/site-links";
import { CoffeeMark } from "./CoffeeMark";
import { GithubMark } from "./GithubMark";

export function SiteFooter() {
  const { repositoryUrl, coffeeUrl } = FOOTER_LINKS;
  if (!repositoryUrl && !coffeeUrl) return null;

  return (
    <footer className="border-t border-border/70 px-6 py-4">
      <nav
        aria-label="Project links"
        className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground"
      >
        {repositoryUrl && (
          <a
            className="inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-foreground hover:underline"
            href={repositoryUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            <GithubMark className="size-4" />
            View source on GitHub
          </a>
        )}
        {coffeeUrl && (
          <a
            className="inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-foreground hover:underline"
            href={coffeeUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            <CoffeeMark className="size-4" />
            Buy me a coffee
          </a>
        )}
      </nav>
    </footer>
  );
}
