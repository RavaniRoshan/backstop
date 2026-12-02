import { Search } from "@backstop/icons";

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
