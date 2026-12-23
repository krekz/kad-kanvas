import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import {
  TEXT_TEMPLATES,
  insertTextTemplate,
} from "@/lib/editor/templates/text-templates";

export function TemplatesPanel() {
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  return (
    <div className="grid gap-1 p-2">
      {TEXT_TEMPLATES.map((template) => (
        <button
          aria-label={`Insert template: ${template.label}`}
          className="cursor-pointer rounded-xl border border-sidebar-border bg-card px-3 py-2.5 text-left font-medium text-sm shadow-xs transition-colors hover:border-primary/30 hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
          disabled={readOnly}
          key={template.id}
          onClick={() => insertTextTemplate(template)}
          type="button"
        >
          {template.label}
        </button>
      ))}
    </div>
  );
}
