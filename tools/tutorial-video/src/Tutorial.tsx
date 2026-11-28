/**
 * EpiGrades tutorial: export grades from Auriga (20 s, 1920×1080, 30 fps).
 * Every Auriga frame is a real screenshot (personal data masked before use);
 * this file only adds framing, a cursor, a highlight and step labels.
 */
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { SCENES, NARRATION, type Scene } from "./scenes";

export const FPS = 30;
export const TOTAL_FRAMES = 20 * FPS;

const ease = Easing.bezier(0.25, 0.1, 0.25, 1);
const INK = "#1d1d1f";
const CANVAS = "#f4f4f6";
const IMG_W = 1920;
const IMG_H = 861;
const WIN_S = 0.9;
const WIN_X = (1920 - IMG_W * WIN_S) / 2;
const WIN_Y = 48;

function SceneView({ scene }: { scene: Scene }) {
  const f = useCurrentFrame();
  const dur = scene.to - scene.from;
  const fps = FPS;
  // Gentle zoom towards the focus area.
  const z = scene.zoom ?? 1;
  const p = interpolate(f, [0, dur * fps], [0, 1], { extrapolateRight: "clamp", easing: ease });
  const z0 = scene.zoomFrom ?? 1;
  const scale = z0 + (z - z0) * p;
  const [fx, fy] = scene.focus ?? [960, 540];
  const fadeIn = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp" });

  // Cursor path in image pixels (1920×1080 frame).
  const pts = scene.cursor ?? [];
  let cx = 0, cy = 0, click = 0;
  if (pts.length) {
    const t = f / fps;
    let i = 0;
    while (i < pts.length - 1 && t >= pts[i + 1]!.t) i++;
    const a = pts[i]!, b = pts[Math.min(i + 1, pts.length - 1)]!;
    const k = b.t === a.t ? 1 : interpolate(t, [a.t, b.t], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
    cx = a.x + (b.x - a.x) * k;
    cy = a.y + (b.y - a.y) * k;
    const c = pts.find((q) => q.click && t >= q.t && t < q.t + 0.35);
    click = c ? 1 - (t - c.t) / 0.35 : 0;
  }
  const hl = scene.highlight;
  const hlOn = hl ? interpolate(f / fps, [hl.at, hl.at + 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ opacity: fadeIn, backgroundColor: CANVAS }}>
      <div style={{ position: "absolute", left: WIN_X, top: WIN_Y, width: IMG_W * WIN_S, height: IMG_H * WIN_S, borderRadius: 18, overflow: "hidden", boxShadow: "0 0 0 1px rgba(0,0,0,.06), 0 24px 60px rgba(0,0,0,.12)", background: "#fff" }}>
        <div style={{ width: IMG_W, height: IMG_H, transform: `scale(${WIN_S})`, transformOrigin: "0 0" }}>
          <div style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: `${fx}px ${fy}px` }}>
            <Img src={staticFile(scene.image)} style={{ width: IMG_W, height: IMG_H, display: "block" }} />
            {hl && (
              <div
                style={{
                  position: "absolute", left: hl.x - 8, top: hl.y - 8, width: hl.w + 16, height: hl.h + 16,
                  borderRadius: 12, border: "4px solid #2c4fd6", opacity: hlOn,
                  boxShadow: `0 0 0 ${8 + 6 * Math.sin((f / fps) * 5)}px rgba(44,79,214,0.18)`,
                }}
              />
            )}
            {pts.length > 0 && (
              <div style={{ position: "absolute", left: cx, top: cy }}>
                {click > 0 && (
                  <div style={{ position: "absolute", left: -28, top: -28, width: 56, height: 56, borderRadius: 28, background: "rgba(44,79,214,0.25)", transform: `scale(${1.6 - click * 0.6})`, opacity: click }} />
                )}
                <svg width="38" height="38" viewBox="0 0 24 24" style={{ position: "absolute", left: -4, top: -3, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.35))" }}>
                  <path d="M4 2l15 11.2-6.6 1 3.9 7.4-2.7 1.4-3.9-7.5L4 20z" fill="#fff" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>
      {scene.label && <StepLabel n={scene.step} text={scene.label} />}
    </AbsoluteFill>
  );
}

function StepLabel({ n, text }: { n?: number; text: string }) {
  const f = useCurrentFrame();
  const y = interpolate(f, [0, 10], [16, 0], { extrapolateRight: "clamp", easing: ease });
  const o = interpolate(f, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: WIN_X, top: WIN_Y + IMG_H * WIN_S + 40, transform: `translateY(${y}px)`, opacity: o, display: "flex", alignItems: "center", gap: 16, padding: "16px 26px 16px 18px", borderRadius: 18, background: "rgba(29,29,31,0.92)", color: "#fff", fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif", fontSize: 34, fontWeight: 600, letterSpacing: -0.3 }}>
      {n !== undefined && (
        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 46, height: 46, borderRadius: 23, background: "#fff", color: INK, fontSize: 26 }}>{n}</span>
      )}
      {text}
    </div>
  );
}

export function Tutorial() {
  return (
    <AbsoluteFill style={{ backgroundColor: CANVAS }}>
      {SCENES.map((s, i) => (
        <Sequence key={i} from={Math.round(s.from * FPS)} durationInFrames={Math.round((s.to - s.from) * FPS)}>
          <SceneView scene={s} />
        </Sequence>
      ))}
      <div style={{ position: "absolute", right: WIN_X, top: WIN_Y + IMG_H * WIN_S + 58, fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif", fontSize: 30, fontWeight: 600, color: INK, letterSpacing: -0.3 }}>EpiGrades</div>
      {NARRATION.map((n, i) => (
        <Sequence key={`a${i}`} from={Math.round(n.at * FPS)}>
          <Audio src={staticFile(n.file)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
