export interface WinnerResult {
  winner: "A" | "B" | "tie" | "inconclusive";
  zScore: number;
  pValue: number;
  passRateA: number;
  passRateB: number;
  significant: boolean;
  label: string;
}

function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

export function twoProportionWinner(
  passesA: number,
  nA: number,
  passesB: number,
  nB: number,
): WinnerResult {
  const passRateA = nA === 0 ? 0 : passesA / nA;
  const passRateB = nB === 0 ? 0 : passesB / nB;

  if (nA === 0 || nB === 0) {
    return {
      winner: "inconclusive",
      zScore: 0,
      pValue: 1,
      passRateA,
      passRateB,
      significant: false,
      label: "Need both prompts scored",
    };
  }

  const pooled = (passesA + passesB) / (nA + nB);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
  const zScore = se === 0 ? 0 : (passRateB - passRateA) / se;
  const pValue = Math.min(1, 2 * (1 - normalCdf(Math.abs(zScore))));
  const significant = pValue < 0.05 && Math.abs(passRateB - passRateA) > 0;

  if (!significant) {
    return {
      winner: Math.abs(passRateB - passRateA) < 0.0001 ? "tie" : "inconclusive",
      zScore,
      pValue,
      passRateA,
      passRateB,
      significant: false,
      label:
        Math.abs(passRateB - passRateA) < 0.0001
          ? "No pass-rate difference"
          : "No statistically significant winner",
    };
  }

  const winner = passRateB > passRateA ? "B" : "A";
  return {
    winner,
    zScore,
    pValue,
    passRateA,
    passRateB,
    significant: true,
    label: winner === "B" ? "Prompt B wins" : "Prompt A wins",
  };
}

export function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
