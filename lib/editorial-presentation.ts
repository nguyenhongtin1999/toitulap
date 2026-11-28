import { editorialWebCard, type EditorialWebReleases } from "./editorial-directory.ts";
import { cardImagePath, type WebEditorialArea } from "./laundry-editorial.ts";
import type {CmsPresentation} from "./cms-guide-presentation";
import {isNativeEditorialClient,readEditorialOrigin} from "./editorial-client.ts";
import {cmsImagePath} from "./guide-cms.ts";
import type { LibraryApp } from "./app-library.ts";

export function webEditorialPresentation(area: WebEditorialArea, rawId: string, releases: EditorialWebReleases) {
  const card = editorialWebCard(area, rawId);
  if (!card) return null;
  const current = releases.get(card.id)?.entry;
  if (!current) return null;
  const bundled = card.bundled.entry;
  return {
    label: current.label === bundled.label ? undefined : current.label,
    hint: current.hint === bundled.hint ? undefined : current.hint,
    keywords: current.keywords,
    image: current.imageId ? isNativeEditorialClient()&&readEditorialOrigin()?new URL(cmsImagePath(area,card.id,current.imageId),readEditorialOrigin()!).href:cardImagePath(card,current.imageId):undefined,
    position: current.position === bundled.position ? undefined : current.position,
  };
}

export function presentLibraryApp<App extends LibraryApp>(app: App, releases: EditorialWebReleases): App {
  const edit = webEditorialPresentation("apps", app.id, releases);
  if (!edit) return app;
  return {
    ...app, title: edit.label ?? app.title, shortTitle: edit.label ?? app.shortTitle, subtitle: edit.hint || app.subtitle,
    keywords: [...app.keywords, app.title, app.shortTitle, app.subtitle, ...edit.keywords],
  };
}

/** Reorder only inside the existing group; untouched items keep their relative order. */
export function orderWebEditorialItems<T>(area: WebEditorialArea, items: readonly T[], id: (item: T) => string, releases: EditorialWebReleases): T[] {
  const result = [...items];
  if (!releases.size) return result;
  const groups = new Map<string, number[]>();
  for (const [index, item] of items.entries()) {
    const card = editorialWebCard(area, id(item));
    if (!card) continue;
    const slots = groups.get(card.group) ?? [];
    slots.push(index);
    groups.set(card.group, slots);
  }
  for (const slots of groups.values()) {
    const moved: { index: number; position: number }[] = [];
    const remaining: number[] = [];
    for (const index of slots) {
      const position = webEditorialPresentation(area, id(items[index]), releases)?.position;
      if (position === undefined) remaining.push(index);
      else moved.push({ index, position: Math.min(position, slots.length - 1) });
    }
    if (!moved.length) continue;
    const order: Array<number | null> = Array(slots.length).fill(null);
    for (const { index, position } of moved.sort((a, b) => a.position - b.position || a.index - b.index)) {
      const next = order.findIndex((value, i) => value === null && i >= position);
      order[next < 0 ? order.lastIndexOf(null) : next] = index;
    }
    for (const [i, index] of order.entries()) result[slots[i]] = items[index ?? remaining.shift()!];
  }
  return result;
}

export type EditorialGuidePresentation = CmsPresentation;
export function presentGuide<T extends { id: string; title: string }>(
  area: Exclude<WebEditorialArea, "apps">, guide: T, releases: EditorialWebReleases,
): T & EditorialGuidePresentation {
  const edit = webEditorialPresentation(area, guide.id, releases);
  if (!edit) return guide;
  return {
    ...guide, title: edit.label ?? guide.title, editorialHint: edit.hint || undefined,
    editorialImage: edit.image, editorialTerms: [guide.title, ...edit.keywords],
  };
}
