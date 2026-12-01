"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DocsSearch, type SearchEntry } from "./DocsSearch";
import { REPO } from "@/lib/content";

type Group = {
  title: string;
  links: { label: string; href: string }[];
};

export function DocsSide({ groups, entries }: { groups: Group[]; entries: SearchEntry[] }) {
  const pathname = usePathname();

  return (
    <aside className="docs-side" aria-label="Documentation">
      <DocsSearch entries={entries} />
      <nav aria-label="Documentation pages">
        {groups.map((group) => (
          <div className="docs-group" key={group.title}>
            <p className="docs-group-title">{group.title}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <a className="docs-repo" href={`${REPO}/tree/main/docs`}>
        Documentation source
      </a>
    </aside>
  );
}
