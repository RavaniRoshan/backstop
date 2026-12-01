import { stats } from "@/lib/content";

export function StatStrip() {
  const [featured, ...rows] = stats;
  const [figure, unit] = featured.value.split(" ");

  return (
    <section className="stats" aria-label="Backstop at a glance">
      <div className="shell">
        <div className="stats-ledger">
          <dl className="stat-feature">
            <dt>{featured.label}</dt>
            <dd className="stat-figure">
              {figure} <span>{unit}</span>
            </dd>
            <dd className="stat-caption">{featured.note}</dd>
          </dl>

          <dl className="stat-rows">
            {rows.map((stat) => (
              <div className="stat-row" key={stat.label}>
                <dt>
                  {stat.label}
                  <span>{stat.note}</span>
                </dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="stats-note">
          Overhead from the committed 2026-10-20 snapshot: Linux x86_64,
          CPython 3.12.3, local mock transport, 2,000 requests. Verify figures
          come from <code>backstop verify</code> with no network and no key.
        </p>
      </div>
    </section>
  );
}
