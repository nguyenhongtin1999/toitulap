// Keep the destination ID stable; only its user-facing name changes.
export const HOME_APP_NAME = 'Nhà ở';

// Display aliases for old system metadata; never rewrite saved records.
export function homeAppSourceLabel(label) {
  if (typeof label !== 'string') return label;
  for (const legacy of ['Nhà dễ thở', 'Nhà']) {
    if (label === legacy) return HOME_APP_NAME;
    if (label.startsWith(legacy + ' · ')) return HOME_APP_NAME + label.slice(legacy.length);
  }
  return label;
}

export function homeAppActionLabel(action) {
  return action?.appId === 'homecare' && typeof action.label === 'string'
    ? action.label.replace(/Nhà dễ thở|Nhà(?! ở)(?=$|[ ·:…])/u, HOME_APP_NAME)
    : action?.label;
}
