import "@backstop/tokens/marketing.css";
import "@backstop/tokens/console.css";
import "@backstop/typography";
import "./styles/globals.css";
import "./styles/app-theme.css";

import { StrictMode, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { AppShell } from "./components/app/AppShell";
import { applyPreferences } from "./lib/preferences";

applyPreferences();

const pages = import.meta.glob("./pages/*.tsx");

async function boot() {
  const el = document.getElementById("root");
  if (!el) throw new Error("Missing #root");

  const key = el.dataset.page ?? "overview";
  const loader = pages[`./pages/${key}.tsx`];
  if (!loader) throw new Error(`Unknown console page: ${key}`);

  const mod = (await loader()) as { default: ComponentType };
  const Page = mod.default;

  createRoot(el).render(
    <StrictMode>
      <AppShell>
        <Page />
      </AppShell>
    </StrictMode>,
  );
}

void boot();
