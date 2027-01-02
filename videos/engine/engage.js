// Engagement pointers aimed at Instagram's OWN Reels UI (user request, 29 Nov 2026):
// 👇 finger to the real Follow button (bottom-left, next to the username) and 👉 to the
// Like / Comment / Share icons in the right-hand column. Replaces our own fake FOLLOW/REPOST buttons.
// Usage: import { engagement } from '/engine/engage.js';  in renderFrame: engagement(ctx, t, { total, ctaStart });
// Positions are approximate for a 1080x1920 full-screen reel on most phones.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const pr = (t, a, b) => clamp((t - a) / (b - a));
const eb = v => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
const F = (w, s) => `${w} ${s}px Inter, "Noto Color Emoji", sans-serif`;
export const IG = { follow: [355, 1700], like: [1012, 1250], comment: [1012, 1392], share: [1012, 1532] };

function bubble(x, text, X, Y, bg, fg, s, align = 'right') {
  x.save(); x.font = F(900, 42); const w = x.measureText(text).width + 48, h = 76;
  x.translate(X, Y); x.scale(s, s);
  const x0 = align === 'right' ? -w : align === 'left' ? 0 : -w / 2;
  x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 18; x.beginPath(); x.roundRect(x0, -h / 2, w, h, 33); x.fillStyle = bg; x.fill(); x.shadowColor = 'transparent';
  x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.9)'; x.stroke();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, x0 + w / 2, 3); x.restore();
}
function ring(x, X, Y, t, col) {
  for (let i = 0; i < 2; i++) { const p = ((t * 1.4) + i * 0.5) % 1; x.save(); x.globalAlpha *= (1 - p); x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.arc(X, Y, 30 + p * 45, 0, 7); x.stroke(); x.restore(); }
}
function finger(x, emoji, X, Y, size = 88) { x.save(); x.font = `${size}px "Noto Color Emoji"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, X, Y); x.restore(); }

// one prompt: kind = follow | like | comment | share
export function prompt(x, t, kind, t0, t1, label) {
  if (t < t0 - 0.05 || t > t1 + 0.25) return;
  const s = eb(pr(t, t0, t0 + 0.35)) * (1 - pr(t, t1, t1 + 0.25)); if (s <= 0.01) return;
  const tap = Math.abs(Math.sin((t - t0) * 6));
  x.save(); x.globalAlpha = clamp(s);
  if (kind === 'follow') {
    const [X, Y] = IG.follow; ring(x, X, Y, t, '#f4cf6a');
    bubble(x, label || 'FOLLOW karo 🔔', X + 48, Y - 88, '#f4cf6a', '#0b1020', s, 'left');
    finger(x, '👇', X, Y - 92 + tap * 22);
  } else {
    const [X, Y] = IG[kind]; const col = { like: '#ef4444', comment: '#3b82f6', share: '#22c55e' }[kind];
    const def = { like: 'LIKE karo ❤️', comment: 'COMMENT karo 💬', share: 'SHARE karo ✈️' }[kind];
    ring(x, X, Y, t, col);
    bubble(x, label || def, X - 120, Y, col, '#ffffff', s, 'right');
    finger(x, '👉', X - 80 + tap * 18, Y + 2, 76);
  }
  x.restore();
}
// default schedule for a reel: like, follow, share at ~20/45/68 %, then comment + follow during the CTA
export function engagement(x, t, o) {
  const T = o.ctaStart || o.total * 0.85, e = o.total;
  const P = o.plan || [
    ['like', 0.18 * e, 0.18 * e + 2.0], ['follow', 0.42 * e, 0.42 * e + 2.2], ['share', 0.66 * e, 0.66 * e + 2.2, o.shareLabel],
    ['comment', T, T + 1.8], ['follow', T + 1.8, (o.end || e) - 0.1],
  ];
  P.forEach(([k, a, b, l]) => prompt(x, t, k, a, b, l));
}
export const isOn = (t, plan, kind) => plan.some(([k, a, b]) => k === kind && t >= a - 0.05 && t <= b + 0.25);
