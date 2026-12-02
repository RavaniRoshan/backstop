import { useState, type FormEvent } from "react";
import { Dialog } from "@base-ui-components/react/dialog";
import { X } from "@backstop/icons";
import { connect, disconnect, readConfig, workspace } from "@/lib/telemetry";

/**
 * Attach the console to a running Backstop dashboard.
 *
 * The runtime exposes `GET /api/snapshot`; this dialog only stores the origin
 * and bearer token in this browser and hands them to the live adapter. Nothing
 * is sent until Connect, and the token never enters the build.
 */
export function ConnectRuntime() {
  const [open, setOpen] = useState(false);
  const [endpoint, setEndpoint] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function launch() {
    const config = readConfig();
    setEndpoint(config.endpoint);
    setToken(config.token);
    setError("");
    setOpen(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const value = endpoint.trim();
    const normalized =
      value && !/^https?:\/\//i.test(value) ? `http://${value}` : value;
    await connect({ endpoint: normalized, token });
    setBusy(false);
    if (workspace.label === "Connection failed") {
      setError(workspace.detail);
      return;
    }
    setOpen(false);
  }

  function detach() {
    disconnect();
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="app-connect"
        onClick={launch}
        aria-haspopup="dialog"
      >
        <i
          className={`app-health-dot${
            workspace.label === "Connection failed"
              ? " app-health-dot--degraded"
              : ""
          }`}
          aria-hidden="true"
        />
        {workspace.label}
      </button>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="app-theme app-connect-backdrop" />
          <Dialog.Popup
            className="app-theme app-connect-panel"
            aria-labelledby="connect-title"
          >
            <header className="app-inspector-head">
              <div>
                <p className="app-eyebrow">Telemetry</p>
                <Dialog.Title id="connect-title" className="app-connect-title">
                  Connect a runtime
                </Dialog.Title>
              </div>
              <Dialog.Close
                className="app-inspector-close"
                aria-label="Close connection dialog"
              >
                <X size={16} aria-hidden="true" />
              </Dialog.Close>
            </header>

            <form className="app-connect-form" onSubmit={submit}>
              <Dialog.Description className="app-connect-copy">
                Point this console at a process running{" "}
                <code>backstop dashboard</code>. It reads the snapshot endpoint
                every two seconds; the connection is read-only and stays in this
                browser.
              </Dialog.Description>

              <label className="app-connect-field">
                <span>Endpoint</span>
                <input
                  type="url"
                  inputMode="url"
                  placeholder="http://127.0.0.1:8787"
                  value={endpoint}
                  onChange={(event) => setEndpoint(event.target.value)}
                  required
                />
              </label>

              <label className="app-connect-field">
                <span>Bearer token</span>
                <input
                  type="password"
                  autoComplete="off"
                  placeholder="required off loopback"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                />
              </label>

              {error ? (
                <p className="app-connect-error" role="alert">
                  {error}
                </p>
              ) : null}

              <div className="app-connect-actions">
                <button type="submit" className="app-connect-primary" disabled={busy}>
                  {busy ? "Connecting…" : "Connect"}
                </button>
                {readConfig().endpoint ? (
                  <button
                    type="button"
                    className="app-connect-secondary"
                    onClick={detach}
                  >
                    Disconnect
                  </button>
                ) : null}
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
