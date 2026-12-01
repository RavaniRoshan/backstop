'use client';
import { useState } from 'react';
import { RotateCcw } from '@backstop/icons';
import { Verification } from '@/scenes/Verification';

export function VerifyPanel() {
  const [run, setRun] = useState(0);

  return (
    <div className="verify-panel">
      <div className="verify-panel-head">
        <span>
          <i aria-hidden="true" />
          Offline verification
        </span>
        <button type="button" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw size={12} aria-hidden="true" />
          Replay
        </button>
      </div>
      <Verification replay={run} />
    </div>
  );
}
