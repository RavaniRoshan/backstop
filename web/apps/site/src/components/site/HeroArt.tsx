
import { useState } from "react";
import { RotateCcw } from "@backstop/icons";
import { Verification } from "@/scenes/Verification";

const callBars = [
  18, 24, 16, 30, 26, 38, 32, 22, 28, 34, 20, 14, 10, 8,
];

export function HeroArt() {
  const [replay, setReplay] = useState(0);

  return (
    <div className="hero-stage" aria-label="Runtime enforcement preview">
      <picture>
        {/* The wide panorama is cropped to a tall box on phones; a centre crop
            at full height keeps it sharp at a fraction of the bytes. */}
        <source
          media="(max-width: 860px)"
          srcSet="/assets/terrain-mobile.webp"
          width={1080}
          height={724}
        />
        <img
          className="hero-stage-img"
          src="/assets/terrain.webp"
          alt=""
          width={2172}
          height={724}
          fetchPriority="high"
        />
      </picture>
      <div className="hero-stage-scrim" aria-hidden="true" />

      <span className="hero-stage-tag">
        <i aria-hidden="true" />
        In-process enforcement
      </span>

      <div className="hero-terminal">
        <Verification replay={replay} />
      </div>

      <aside className="hero-satellite" aria-label="Runtime session snapshot">
        <div className="sat-head">
          <span>Runtime</span>
          <span className="sat-live">
            <i aria-hidden="true" />
            synthetic
          </span>
        </div>
        <div className="sat-session">
          <span>research-agent</span>
          <b>
            10,000 <small>/ 10,000</small>
          </b>
        </div>
        <div className="sat-bar" aria-hidden="true">
          <i style={{ width: "100%" }} />
        </div>
        <div className="sat-row">
          <span>Budget reached</span>
          <span className="sat-deny">Deny</span>
        </div>
        <div className="sat-session sat-session-quiet">
          <span>review-agent</span>
          <b>
            4,600 <small>/ 12,000</small>
          </b>
        </div>
        <div className="sat-chart" aria-hidden="true">
          {callBars.map((height, index) => (
            <i
              key={index}
              data-denied={index >= callBars.length - 2 ? "true" : undefined}
              style={{ height }}
            />
          ))}
        </div>
        <div className="sat-legend">
          <span>
            <i aria-hidden="true" />
            Admitted
          </span>
          <span>
            <i aria-hidden="true" />
            Denied
          </span>
        </div>
      </aside>

      <div className="hero-stage-foot">
        <span>Offline verification · local mock transport</span>
        <button type="button" onClick={() => setReplay((value) => value + 1)}>
          <RotateCcw size={13} />
          Replay
        </button>
      </div>
    </div>
  );
}
