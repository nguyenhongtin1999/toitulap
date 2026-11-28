export type IslandWindowScene = "idle" | "reminder" | "focus" | "music" | "incident";

export function IslandWindow({ scene }: { scene: IslandWindowScene }) {
  return (
    <span className="oco-window" data-oco-scene={scene} aria-hidden="true">
      <span className="oco-pane">
        {scene !== "incident" && <img className="oco-mascot" src="/island-co-vang.webp" width={280} height={280} alt="" draggable={false} decoding="async" />}
        <span className="oco-sill" />
      </span>
    </span>
  );
}
