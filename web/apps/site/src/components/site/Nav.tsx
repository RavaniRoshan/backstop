
import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/link";
import { usePathname } from "@/lib/link";
import { ChevronDown, Github, Menu, X } from "@backstop/icons";
import { Mark } from "./Mark";
import { ButtonLink } from "./ButtonLink";
import { MegaMenu, type MenuId } from "./MegaMenu";
import { ThemeToggle } from "./ThemeToggle";

const menus: { id: MenuId; label: string }[] = [
  { id: "product", label: "Product" },
  { id: "solutions", label: "Solutions" },
  { id: "resources", label: "Resources" },
];

const mobileLinks = [
  { label: "Token budgets", href: "/product/budget-enforcement/" },
  { label: "Solutions", href: "/solutions/ai-agents/" },
  { label: "Guardrails", href: "/guardrails/" },
  { label: "Runtime", href: "/runtime/" },
  { label: "Changelog", href: "/changelog/" },
  { label: "Docs", href: "/docs/" },
];

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuId | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const overlayOpen = useRef(false);
  const menuButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    overlayOpen.current = open || menu !== null;
    if (overlayOpen.current && header.current) {
      header.current.dataset.hidden = "false";
    }
  }, [open, menu]);

  useEffect(() => {
    setOpen(false);
    setMenu(null);
  }, [pathname]);

  useEffect(() => {
    const node = header.current;
    if (!node) return;

    let frame = 0;
    let lastY = window.scrollY;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;

      node.dataset.scrolled = y > 8 ? "true" : "false";

      if (overlayOpen.current || y < 24) {
        node.dataset.hidden = "false";
      } else if (delta > 4) {
        node.dataset.hidden = "true";
      } else if (delta < -2) {
        node.dataset.hidden = "false";
      }
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    function onPointer(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setMenu(null);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [menu]);

  useEffect(() => {
    if (!open && !menu) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (open) {
        setOpen(false);
        toggle.current?.focus();
      } else if (menu) {
        menuButtons.current[menu]?.focus();
        setMenu(null);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, menu]);

  function cancelClose() {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setMenu(null);
    }, 140);
  }

  useEffect(() => cancelClose, []);

  const docsActive = pathname === "/docs" || pathname.startsWith("/docs/");

  return (
    <header className="mast" ref={header}>
      <div className="shell nav">
        <Link className="brand" href="/" aria-label="Backstop home">
          <Mark size={22} />
          Backstop
        </Link>

        <nav
          id="site-nav"
          className={`nav-links${open ? " is-open" : ""}`}
          aria-label="Main"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          <div className="nav-primary">
            {menus.map((item) => (
              <button
                key={item.id}
                type="button"
                className="nav-trigger"
                data-open={menu === item.id ? "true" : undefined}
                aria-haspopup="true"
                aria-expanded={menu === item.id}
                aria-controls={menu === item.id ? `mega-${item.id}` : undefined}
                onMouseEnter={() => {
                  cancelClose();
                  setMenu(item.id);
                }}
                onClick={() => {
                  cancelClose();
                  setMenu(item.id);
                }}
                ref={(node) => {
                  menuButtons.current[item.id] = node;
                }}
              >
                {item.label}
                <ChevronDown size={13} aria-hidden="true" />
              </button>
            ))}
            <Link
              href="/docs/"
              aria-current={docsActive ? "page" : undefined}
              onMouseEnter={() => {
                cancelClose();
                setMenu(null);
              }}
              onClick={() => setMenu(null)}
            >
              Docs
            </Link>
          </div>

          <div className="nav-mobile">
            {mobileLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                aria-current={
                  !link.href.startsWith("/#") && pathname === link.href
                    ? "page"
                    : undefined
                }
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {menu && <MegaMenu id={menu} onNavigate={() => setMenu(null)} />}
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          <a
            className="nav-github"
            href="https://github.com/RavaniRoshan/backstop"
            aria-label="Backstop on GitHub"
          >
            <Github size={17} />
            <span>GitHub</span>
          </a>
          <ButtonLink href="/get-started/" size="sm">
            Get started
          </ButtonLink>
          <button
            ref={toggle}
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="site-nav"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  );
}
