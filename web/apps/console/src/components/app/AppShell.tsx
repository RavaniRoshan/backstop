import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "@/lib/link";
import { usePathname } from "@/lib/link";
import {
  ArrowUpRight,
  FlaskConical,
  Github,
  Menu,
  X,
} from "@backstop/icons";
import { Mark } from "@/components/site/Mark";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { REPO } from "@/lib/content";
import { CONSOLE_LINKS, CONSOLE_SECTIONS, normalize } from "@/lib/nav";
import { CommandPaletteTrigger } from "./CommandPaletteTrigger";
import { ConnectRuntime } from "./ConnectRuntime";

// The palette (cmdk) and the toast surface (sonner) are interaction-time
// layers. Splitting them keeps the console entry bundle from carrying both on
// every page load.
const CommandPalette = lazy(() =>
  import("./CommandPalette").then((module) => ({
    default: module.CommandPalette,
  })),
);
const Toaster = lazy(() =>
  import("sonner").then((module) => ({ default: module.Toaster })),
);
import { workspace } from "@/lib/telemetry";
import { useResolvedTheme } from "@/lib/use-theme";
import { readReducedMotion } from "@/lib/preferences";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const current = normalize(pathname);
  const theme = useResolvedTheme();
  const reduceMotion = useReducedMotion() || readReducedMotion();

  const active =
    CONSOLE_LINKS.filter((link) => current.startsWith(normalize(link.href))).sort(
      (a, b) => b.href.length - a.href.length,
    )[0] ?? CONSOLE_LINKS[0];

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      closeButton.current?.focus();
      const previous = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previous;
      };
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      trigger.current?.focus();
    }
  }, [open]);

  return (
    <div className="app-theme app-frame">
      <a className="skip" href="#app-content">
        Skip to content
      </a>
      <aside
        className="app-side"
        id="app-side"
        data-open={open ? "true" : undefined}
      >
        <div className="app-side-head">
          <Link className="app-brand" href="/" aria-label="Backstop home">
            <Mark size={20} />
            <span>Backstop</span>
            <i>console</i>
          </Link>
          <button
            ref={closeButton}
            type="button"
            className="app-side-close"
            aria-label="Close console navigation"
            onClick={() => setOpen(false)}
          >
            <X size={17} />
          </button>
        </div>

        <div className="app-workspace">
          <span>{workspace.label}</span>
          <strong>{workspace.detail}</strong>
        </div>

        <nav className="app-nav" aria-label="Console">
          {CONSOLE_SECTIONS.map((section) => (
            <div className="app-nav-group" key={section.label}>
              <p>{section.label}</p>
              <ul>
                {section.links.map((link) => {
                  const Icon = link.icon;
                  const isActive = link === active;
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={isActive ? "page" : undefined}
                      >
                        <Icon size={15} aria-hidden="true" />
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="app-side-foot">
          <a href={REPO} rel="noreferrer">
            <Github size={14} aria-hidden="true" />
            Source repository
          </a>
          <Link href="/">
            Back to site
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="app-scrim"
          aria-label="Close console navigation"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="app-main">
        <header className="app-top">
          <button
            ref={trigger}
            type="button"
            className="app-menu"
            aria-expanded={open}
            aria-controls="app-side"
            aria-label="Open console navigation"
            onClick={() => setOpen((value) => !value)}
          >
            <Menu size={18} />
          </button>
          <p className="app-crumb">
            <span>Console</span>
            <i aria-hidden="true">/</i>
            {active.label}
          </p>
          <div className="app-top-meta">
            <CommandPaletteTrigger />
            <ThemeToggle />
            {workspace.simulated ? (
              <span className="app-sim">
                <FlaskConical size={13} aria-hidden="true" />
                Simulated data
              </span>
            ) : (
              <ConnectRuntime />
            )}
            <a className="app-github" href={REPO} rel="noreferrer" aria-label="Backstop on GitHub">
              <Github size={15} aria-hidden="true" />
              <span>GitHub</span>
            </a>
          </div>
        </header>

        <main id="app-content" className="app-content">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.2, 0.7, 0.2, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      <Suspense fallback={null}>
        <CommandPalette />
      </Suspense>

      <Suspense fallback={null}>
        <Toaster
          position="bottom-right"
          theme={theme}
          offset={18}
          toastOptions={{ className: "app-toast" }}
          style={
            {
              "--normal-bg": "var(--surface)",
              "--normal-text": "var(--ink)",
              "--normal-border": "var(--line)",
              "--success-bg": "var(--surface)",
              "--success-text": "var(--ink)",
              "--success-border": "var(--violet-wash-line)",
              "--error-bg": "var(--surface)",
              "--error-text": "var(--ink)",
              "--error-border": "var(--danger)",
              "--font-family": "var(--font-sans)",
            } as React.CSSProperties
          }
        />
      </Suspense>
    </div>
  );
}
