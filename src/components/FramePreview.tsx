import type { FrameDimensions } from "./frameCompatibility";

type Props = {
  animal: { slug: string; name: string };
  frame?: FrameDimensions;
  background?: string;
  withMat: boolean;
};

export default function FramePreview({ animal, frame, background, withMat }: Props) {
  const src = `/animal-images/${animal.slug}.webp`;
  if (!frame) {
    return <img src={src} alt={animal.name} style={{ width: "300px", maxWidth: "100%", height: "auto" }} />;
  }
  return (
    <div className="frame-preview" style={{
      width: `${frame.frameWidthCm * 6}px`, maxWidth: "100%",
      aspectRatio: frame.frameWidthCm / frame.frameHeightCm,
      boxSizing: "border-box", position: "relative",
      background: background ?? "#222", boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
    }}>
      <div style={{
        position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
        width: `${frame.imageAreaWidthCm / frame.frameWidthCm * 100}%`,
        height: `${frame.imageAreaHeightCm / frame.frameHeightCm * 100}%`,
        background: withMat ? "#f8f8f4" : "#222",
        boxShadow: withMat ? "inset 0 2px 6px rgba(0,0,0,0.18)" : undefined,
        display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
      }}>
        <img src={src} alt={animal.name} style={{
          display: "block", objectFit: "cover",
          width: withMat ? `${frame.matOpeningWidthCm / frame.imageAreaWidthCm * 100}%` : "100%",
          height: withMat ? `${frame.matOpeningHeightCm / frame.imageAreaHeightCm * 100}%` : "100%",
        }} />
      </div>
    </div>
  );
}
