import { useId, type ReactNode } from "react";
import { Crown, Flower2, Gem, Sparkles, Sprout, Sun, Waves } from "lucide-react";
import { avatarFrameFor } from "../lib/avatar-frames.mjs";
import {AvatarPhoto} from './avatar-photo';

const badges = { sprout: Sprout, sun: Sun, waves: Waves, flower: Flower2, sparkles: Sparkles, gem: Gem, crown: Crown };

/** Decorative only: the enclosing button or profile provides the accessible name. */
export function AvatarFrame({ avatar, frame = "none", children, className = "", compact = false }: {
  avatar?: string; frame?: string; children?: ReactNode; className?: string; compact?: boolean;
}) {
  const design = avatarFrameFor(frame);
  const Badge = badges[design.badge as keyof typeof badges];
  const labelPath = `avatar-frame-arc-${useId().replace(/:/g, "")}`;
  return <span className={`decorated-avatar${compact ? " is-compact" : ""} ${className}`} data-frame={design.id} aria-hidden="true">
    <span className="decorated-avatar-face"><AvatarPhoto src={avatar}>{children}</AvatarPhoto></span>
    {design.id !== "none" && <>
      <span className="decorated-avatar-ring" />
      <span className="decorated-avatar-detail" />
      <svg className="decorated-avatar-arc" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <defs><path id={labelPath} d="M 4.9 50.3 A 56 56 0 0 1 92.1 14.1" /></defs>
        <text className="decorated-avatar-arc-text" dominantBaseline="central">
          <textPath href={`#${labelPath}`} startOffset="47%" textAnchor="middle" dy="2.5">{compact ? design.shortLabel : design.label}</textPath>
        </text>
      </svg>
      {Badge && <span className="decorated-avatar-badge"><Badge strokeWidth={2.2} /></span>}
    </>}
  </span>;
}
