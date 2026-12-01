import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui-components/react/dialog";
import { Command } from "cmdk";
import { ArrowRight, Search } from "@backstop/icons";
import { CONSOLE_SECTIONS, GUIDE_LINKS } from "@/lib/nav";

/**
 * Client-side navigation palette over the console's static route map.
 * Base UI portals to <body>, so the portal surfaces carry `.app-theme` to pick
 * up the console token scope.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);

  function setOpenWithFocus(next: boolean) {
    if (next) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else {
      const node = returnFocus.current;
      requestAnimationFrame(() => node?.focus());
    }
    setOpen(next);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpenWithFocus(!open);
        return;
      }
      if (event.key !== "/" || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      event.preventDefault();
      setOpenWithFocus(true);
    }
    function onOpenEvent() {
      setOpenWithFocus(true);
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("app:command-open", onOpenEvent);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("app:command-open", onOpenEvent);
    };
  }, [open]);

  function go(href: string) {
    setOpenWithFocus(false);
    window.location.assign(href);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpenWithFocus}>
      <Dialog.Portal>
        <Dialog.Backdrop className="app-theme app-palette-backdrop" />
        <Dialog.Popup className="app-theme app-palette" aria-label="Console command menu">
          <Dialog.Title className="sr-only">Console command menu</Dialog.Title>
          <Command label="Console command menu" loop>
            <div className="app-palette-input-row">
              <Search size={15} aria-hidden="true" />
              <Command.Input
                autoFocus
                placeholder="Jump to a page — requests, budgets, playground…"
                aria-label="Search console pages"
              />
              <kbd>esc</kbd>
            </div>
            <Command.List className="app-palette-list">
              <Command.Empty className="app-palette-empty">
                No page matches that search.
              </Command.Empty>

              {CONSOLE_SECTIONS.map((section) => (
                <Command.Group
                  key={section.label}
                  heading={section.label}
                  className="app-palette-group"
                >
                  {section.links.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Command.Item
                        key={link.href}
                        value={`${link.label} ${link.hint ?? ""} ${section.label}`}
                        onSelect={() => go(link.href)}
                        className="app-palette-item"
                      >
                        <Icon size={14} aria-hidden="true" />
                        <span>{link.label}</span>
                        {link.hint ? <em>{link.hint}</em> : null}
                        <ArrowRight
                          size={12}
                          aria-hidden="true"
                          className="app-palette-go"
                        />
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              ))}

              <Command.Group heading="Site" className="app-palette-group">
                {GUIDE_LINKS.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Command.Item
                      key={link.href}
                      value={`${link.label} ${link.hint ?? ""}`}
                      onSelect={() => go(link.href)}
                      className="app-palette-item"
                    >
                      <Icon size={14} aria-hidden="true" />
                      <span>{link.label}</span>
                      {link.hint ? <em>{link.hint}</em> : null}
                      <ArrowRight
                        size={12}
                        aria-hidden="true"
                        className="app-palette-go"
                      />
                    </Command.Item>
                  );
                })}
              </Command.Group>
            </Command.List>
            <footer className="app-palette-foot" aria-hidden="true">
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> move
              </span>
              <span>
                <kbd>↵</kbd> open
              </span>
              <span>
                <kbd>⌘</kbd>
                <kbd>K</kbd> toggle
              </span>
            </footer>
          </Command>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function CommandPaletteTrigger() {
  return (
    <button
      type="button"
      className="app-command-trigger"
      onClick={() => window.dispatchEvent(new Event("app:command-open"))}
    >
      <Search size={14} aria-hidden="true" />
      <span>Search</span>
      <kbd>⌘K</kbd>
    </button>
  );
}
