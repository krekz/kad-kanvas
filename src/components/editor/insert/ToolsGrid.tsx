import {
  Circle,
  Flower2,
  Image as ImageIcon,
  Layers,
  type LucideIcon,
  Minus,
  Pencil,
  Square,
  Timer,
  Triangle as TriangleIcon,
  Type,
} from "lucide-react";
import { OBJECT_TYPES, type ObjectType } from "@/lib/canvas/canvas.zod";
import {
  createObject,
  defaults,
  INSERT_SHAPES,
} from "@/lib/canvas/shape-registry";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useEditorDrawingStore } from "@/stores/editor-drawing-store";
import { formatCountdown } from "@/lib/canvas/countdown";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "@/lib/canvas/layout";

const TOOL_TILE =
  "flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-sidebar-border bg-card px-1 py-4 shadow-xs  hover:border-primary/30 hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-sidebar-accent";

const DEFAULT_POSITION = { left: 180, top: FRONT_HEIGHT / 2 };

const SHAPE_ICONS: Record<ObjectType, LucideIcon> = {
  circle: Circle,
  element: Flower2,
  ellipse: Circle,
  group: Layers,
  image: ImageIcon,
  line: Minus,
  rect: Square,
  stroke: Pencil,
  text: Type,
  triangle: TriangleIcon,
};

function nextName(type: ObjectType, base: string) {
  const count = useEditorCanvasStore
    .getState()
    .objects.filter((object) => object.props.type === type).length;
  return `${base} ${count + 1}`;
}

export function ToolsGrid({ onClose }: { onClose: () => void }) {
  const addObject = useEditorCanvasStore((s) => s.addObject);
  const drawingMode = useEditorDrawingStore((state) => state.mode);
  return (
    <div className="grid grid-cols-3 gap-1 p-2">
      {INSERT_SHAPES.map((type) => {
        const Icon = SHAPE_ICONS[type];
        return (
          <button
            className={TOOL_TILE}
            key={type}
            onClick={() => {
              const created =
                type === OBJECT_TYPES.text
                  ? createObject(type, {
                      ...DEFAULT_POSITION,
                      text: "Insert text",
                    })
                  : createObject(type, DEFAULT_POSITION);
              addObject(
                type === OBJECT_TYPES.text
                  ? created
                  : {
                      ...created,
                      name: nextName(type, defaults[type].name),
                    },
              );
            }}
            type="button"
          >
            <Icon size={20} />
            <span className="whitespace-nowrap text-center text-[9px] uppercase tracking-[0.08em]">
              {defaults[type].label}
            </span>
          </button>
        );
      })}
      <button
        aria-controls={
          drawingMode !== "closed" ? "drawing-mode-picker" : undefined
        }
        aria-expanded={drawingMode !== "closed"}
        className={TOOL_TILE}
        onClick={() => {
          if (drawingMode === "closed")
            useEditorDrawingStore.setState({ mode: "picker" });
          if (!window.matchMedia("(min-width: 1280px)").matches) onClose();
        }}
        type="button"
      >
        <Pencil aria-hidden size={20} />
        <span className="whitespace-nowrap text-center text-[9px] uppercase tracking-[0.08em]">
          Draw
        </span>
      </button>
      <button
        className={TOOL_TILE}
        onClick={() => {
          const created = createObject(OBJECT_TYPES.text, {
            ...DEFAULT_POSITION,
            charSpacing: 80,
            countdown: true,
            fill: "#173a40",
            fontFamily: "Oswald",
            fontSize: 30,
            fontWeight: "bold",
            left: 16,
            text: formatCountdown(null),
            width: CANVAS_WIDTH - 32,
          });
          addObject({ ...created, name: "Countdown" });
        }}
        title="Add countdown"
        type="button"
      >
        <Timer size={20} />
        <span className="whitespace-nowrap text-center text-[9px] uppercase tracking-[0.08em]">
          Countdown
        </span>
      </button>
    </div>
  );
}
