const items = [
  "One wrap call",
  "No proxy",
  "No network hop",
  "In-process enforcement",
  "MIT licensed",
  "Python 3.10–3.12",
];

export function Ticker() {
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {[0, 1].map((copy) => (
          <ul className="ticker-group" key={copy}>
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
