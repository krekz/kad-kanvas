const CONTROL_SELECTOR = [
  "input",
  "textarea",
  "select",
  "button",
  "a[href]",
  "summary",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='button']",
  "[role='slider']",
  "[role='spinbutton']",
  "[role='combobox']",
  "[role='listbox']",
  "[role='option']",
  "[role='menuitem']",
  "[role='menuitemcheckbox']",
  "[role='menuitemradio']",
  "[role='tab']",
  "[role='tablist']",
  "[role='tree']",
].join(",");
const WORKFLOW_SELECTOR = [
  "[role='dialog']:not([hidden]):not([aria-hidden='true']):not([data-state='closed'])",
  "[role='alertdialog']:not([hidden]):not([aria-hidden='true']):not([data-state='closed'])",
  "[role='menu']:not([hidden]):not([aria-hidden='true']):not([data-state='closed'])",
  "[data-editor-shortcuts-blocked]",
].join(",");

export function shouldIgnoreEditorShortcut(event: KeyboardEvent): boolean {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.key === "Process" ||
    event.altKey
  )
    return true;
  const target =
    event.target instanceof Element ? event.target : document.activeElement;
  if (
    target?.closest(CONTROL_SELECTOR) ||
    document.querySelector(WORKFLOW_SELECTOR)
  )
    return true;
  return (
    document.querySelector("[data-editor-shortcuts]") !== null &&
    target !== document.body &&
    target !== document.documentElement &&
    target?.closest("[data-editor-shortcuts]") === null
  );
}
