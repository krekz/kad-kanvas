import { OBJECT_TYPES } from "../../canvas/canvas.zod";
import type { SerializedObject } from "../../canvas/canvas.zod";
import type {
  GroupObjectProps,
  TextObjectProps,
} from "../../canvas/object-types";
import { estimateObjectBounds } from "../../canvas/geometry";
import { childrenBbox } from "../../canvas/group-geometry";
import { withGroupBbox } from "../../canvas/group-tree";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "../../canvas/layout";
import { uid } from "../../canvas/uid";
import { useEditorCanvasStore } from "../../../stores/editor-canvas-store";

type TemplateLine = {
  align?: "center" | "left" | "right";
  charSpacing?: number;
  fill: string;
  fontFamily: string;
  fontSize: number;
  fontStyle?: "italic" | "normal";
  fontWeight?: string;
  gapAfter?: number;
  lineHeight?: number;
  text: string;
  width?: number;
};

type TextTemplate = {
  front: readonly TemplateLine[];
  id: string;
  label: string;
  opening: readonly TemplateLine[];
  programme: readonly TemplateLine[];
};

const DOA_ARABIC = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";

const INK = "#341a20";
const SOFT = "#6b4f3a";
const MUTED = "#5a4632";

const invite = (text: string): TemplateLine => ({
  text,
  fontFamily: "Cormorant Garamond",
  fontSize: 17,
  fill: SOFT,
  gapAfter: 14,
});

const names = (
  text: string,
  overrides: Partial<TemplateLine> = {},
): TemplateLine => ({
  text,
  fontFamily: "Great Vibes",
  fontSize: 46,
  fill: INK,
  gapAfter: 18,
  ...overrides,
});

const dateLine = (
  text: string,
  overrides: Partial<TemplateLine> = {},
): TemplateLine => ({
  text,
  fontFamily: "Cormorant Garamond",
  fontSize: 19,
  fontWeight: "bold",
  fill: INK,
  gapAfter: 4,
  ...overrides,
});

const timeLine = (text: string): TemplateLine => ({
  text,
  fontFamily: "Cormorant Garamond",
  fontSize: 16,
  fill: SOFT,
  gapAfter: 14,
});

const venueLine = (text: string): TemplateLine => ({
  text,
  fontFamily: "Cormorant Garamond",
  fontSize: 17,
  fill: INK,
  gapAfter: 18,
});

const welcomeLine = (text: string): TemplateLine => ({
  text,
  fontFamily: "Cormorant Garamond",
  fontSize: 15,
  fontStyle: "italic",
  fill: MUTED,
  lineHeight: 1.5,
  gapAfter: 18,
});

const parentsLines = (
  daughter: string,
  son: string,
  fontFamily = "Cormorant Garamond",
): TemplateLine[] => [
  { text: daughter, fontFamily, fontSize: 14, fill: SOFT, gapAfter: 2 },
  {
    text: "and",
    fontFamily,
    fontSize: 14,
    fontStyle: "italic",
    fill: SOFT,
    gapAfter: 2,
  },
  { text: son, fontFamily, fontSize: 14, fill: SOFT, gapAfter: 18 },
];

const doaLines = (
  english: string,
  fontFamily = "Cormorant Garamond",
): TemplateLine[] => [
  {
    text: DOA_ARABIC,
    fontFamily: "Amiri",
    fontSize: 22,
    fill: INK,
    gapAfter: 4,
  },
  {
    text: english,
    fontFamily,
    fontSize: 13,
    fontStyle: "italic",
    fill: SOFT,
    gapAfter: 18,
  },
];

const programmeLines = (
  heading: string,
  body: string,
  fontFamily = "Cormorant Garamond",
): TemplateLine[] => [
  {
    text: heading,
    fontFamily,
    fontSize: 16,
    fontWeight: "bold",
    fill: INK,
    charSpacing: 200,
    gapAfter: 8,
  },
  {
    text: body,
    fontFamily,
    fontSize: 15,
    fill: MUTED,
    lineHeight: 1.6,
  },
];

const DAUGHTER = "Daughter of Mr. Ahmad bin Hassan & Mrs. Siti binti Omar";
const SON = "Son of Mr. Rahman bin Abdullah & Mrs. Aminah binti Yusuf";
const PROGRAMME_BODY =
  "11:00 AM  Guest arrival\n12:30 PM  Ceremony begins\n1:00 PM  Reception and photography";

export const TEXT_TEMPLATES: readonly TextTemplate[] = [
  {
    id: "classic-formal",
    label: "Classic formal",
    front: [
      invite("You are invited to celebrate the wedding of"),
      names("Sarah & Adam"),
      dateLine("Saturday, 14 June 2026"),
      timeLine("at 11:00 AM"),
      venueLine("Harmoni Hall, Kuala Lumpur"),
    ],
    opening: [
      welcomeLine(
        "With hearts full of gratitude, we welcome you to share this joyous occasion with us.",
      ),
      ...parentsLines(DAUGHTER, SON),
      ...doaLines("In the name of Allah, the Most Gracious, the Most Merciful"),
    ],
    programme: programmeLines("Programme", PROGRAMME_BODY),
  },
  {
    id: "script-led",
    label: "Script led",
    front: [
      invite("Together with their families"),
      names("Sarah & Adam", { fontSize: 58, gapAfter: 22 }),
      dateLine("Saturday, 14 June 2026", { fontFamily: "EB Garamond" }),
      timeLine("11:00 AM"),
      venueLine("Harmoni Hall, Kuala Lumpur"),
    ],
    opening: [
      welcomeLine(
        "Your presence will make our day complete. Join us as we exchange vows and begin forever.",
      ),
      ...parentsLines(DAUGHTER, SON, "EB Garamond"),
      ...doaLines(
        "With the blessing of Allah, we begin this new chapter.",
        "EB Garamond",
      ),
    ],
    programme: programmeLines(
      "Order of the Day",
      "11:00 AM  Doors open\n12:00 PM  Solemnisation\n1:00 PM  Reception",
      "EB Garamond",
    ),
  },
  {
    id: "minimal-modern",
    label: "Minimal modern",
    front: [
      {
        text: "THE WEDDING OF",
        fontFamily: "Manrope",
        fontSize: 13,
        fill: "#173a40",
        charSpacing: 320,
        gapAfter: 16,
      },
      names("Sarah & Adam", {
        fontFamily: "Marcellus",
        fontSize: 36,
        charSpacing: 120,
      }),
      dateLine("SATURDAY · 14 . 06 . 2026", {
        fontFamily: "Manrope",
        fontSize: 15,
        fill: "#173a40",
        charSpacing: 140,
      }),
      {
        text: "11:00 AM — HARMONI HALL, KUALA LUMPUR",
        fontFamily: "Manrope",
        fontSize: 12,
        fill: SOFT,
        charSpacing: 80,
        gapAfter: 18,
      },
    ],
    opening: [
      {
        text: "We are getting married, and we would love you there.",
        fontFamily: "Manrope",
        fontSize: 15,
        fill: MUTED,
        lineHeight: 1.6,
        gapAfter: 18,
      },
      ...parentsLines(DAUGHTER, SON, "Manrope"),
      ...doaLines("Blessed by Allah, we start our life together.", "Manrope"),
    ],
    programme: programmeLines(
      "RUNNING ORDER",
      "11:00  Arrival\n12:30  Ceremony\n13:00  Reception",
      "Manrope",
    ),
  },
  {
    id: "traditional",
    label: "Traditional",
    front: [
      {
        text: DOA_ARABIC,
        fontFamily: "Amiri",
        fontSize: 24,
        fill: INK,
        gapAfter: 16,
      },
      invite(
        "With the grace of Allah, we joyfully invite you to the wedding of",
      ),
      names("Sarah & Adam"),
      dateLine("Saturday, 14 June 2026"),
      timeLine("at 11:00 AM"),
      venueLine("Harmoni Hall, Kuala Lumpur"),
    ],
    opening: [
      welcomeLine(
        "Assalamualaikum. It is our honour to welcome you to this blessed gathering.",
      ),
      ...parentsLines(DAUGHTER, SON, "Cormorant Infant"),
      ...doaLines(
        "May Allah bless this union with love, mercy, and barakah.",
        "Cormorant Infant",
      ),
    ],
    programme: programmeLines(
      "Atur Cara Majlis",
      "11:00 AM  Ketibaan tetamu\n12:30 PM  Akad nikah\n1:00 PM  Majlis resepsi",
      "Cormorant Infant",
    ),
  },
  {
    id: "editorial-left",
    label: "Editorial left",
    front: [
      {
        ...invite("You are invited to celebrate the wedding of"),
        align: "left",
        width: 360,
      },
      names("Sarah & Adam", { align: "left", width: 360 }),
      dateLine("Saturday, 14 June 2026", { align: "left", width: 360 }),
      {
        ...timeLine("11:00 AM · Harmoni Hall, Kuala Lumpur"),
        align: "left",
        width: 360,
      },
    ],
    opening: [
      {
        ...welcomeLine(
          "Please join us for a day of family, food, and celebration in Kuala Lumpur.",
        ),
        align: "left",
        width: 360,
      },
      ...parentsLines(DAUGHTER, SON).map((line) => ({
        ...line,
        align: "left" as const,
        width: 360,
      })),
      ...doaLines(
        "In the name of Allah, the Most Gracious, the Most Merciful",
      ).map((line) => ({ ...line, align: "left" as const, width: 360 })),
    ],
    programme: programmeLines("Programme", PROGRAMME_BODY).map((line) => ({
      ...line,
      align: "left" as const,
      width: 360,
    })),
  },
  {
    id: "grand-serif",
    label: "Grand serif",
    front: [
      {
        text: "You are invited to celebrate the wedding of",
        fontFamily: "Playfair Display",
        fontSize: 16,
        fill: SOFT,
        charSpacing: 120,
        gapAfter: 18,
      },
      names("SARAH & ADAM", {
        fontFamily: "Cinzel",
        fontSize: 38,
        charSpacing: 160,
      }),
      dateLine("Saturday, the Fourteenth of June", {
        fontFamily: "Playfair Display",
      }),
      timeLine("Two Thousand Twenty-Six · 11:00 AM"),
      venueLine("Harmoni Hall, Kuala Lumpur"),
    ],
    opening: [
      {
        text: "It is with great pleasure that we invite you to witness our union.",
        fontFamily: "Playfair Display",
        fontSize: 15,
        fontStyle: "italic",
        fill: MUTED,
        lineHeight: 1.5,
        gapAfter: 18,
      },
      ...parentsLines(DAUGHTER, SON, "Playfair Display"),
      ...doaLines(
        "In the name of Allah, the Most Gracious, the Most Merciful",
        "Playfair Display",
      ),
    ],
    programme: programmeLines("Programme", PROGRAMME_BODY, "Playfair Display"),
  },
];

function lineToObject(line: TemplateLine, top: number): SerializedObject {
  const props: TextObjectProps = {
    angle: 0,
    charSpacing: line.charSpacing ?? 0,
    fill: line.fill,
    fontFamily: line.fontFamily,
    fontSize: line.fontSize,
    fontStyle: line.fontStyle ?? "normal",
    fontWeight: line.fontWeight ?? "normal",
    left: 0,
    lineHeight: line.lineHeight ?? 1.4,
    opacity: 1,
    scaleX: 1,
    scaleY: 1,
    text: line.text,
    textAlign: line.align ?? "center",
    top,
    type: OBJECT_TYPES.text,
    underline: false,
    width: line.width ?? CANVAS_WIDTH - 64,
  };
  return {
    id: uid(),
    name: line.text.split("\n")[0].slice(0, 28) || "Text",
    props,
  };
}

function buildSectionGroup(
  label: string,
  lines: readonly TemplateLine[],
): SerializedObject & { props: GroupObjectProps } {
  const children: SerializedObject[] = [];
  let top = 0;
  for (const line of lines) {
    const child = lineToObject(line, top);
    const width = line.width ?? CANVAS_WIDTH - 64;
    child.props.left = line.align === "left" ? 44 : (CANVAS_WIDTH - width) / 2;
    children.push(child);
    top += estimateObjectBounds(child.props).height + (line.gapAfter ?? 12);
  }
  const bbox = childrenBbox(children);
  const group: SerializedObject & { props: GroupObjectProps } = {
    id: uid(),
    name: label,
    props: {
      angle: 0,
      children,
      height: bbox.height,
      left: bbox.left,
      opacity: 1,
      scaleX: 1,
      scaleY: 1,
      top: bbox.top,
      type: OBJECT_TYPES.group,
      width: bbox.width,
    },
  };
  return withGroupBbox(group);
}

export function buildTemplateGroups(template: TextTemplate): {
  front: SerializedObject & { props: GroupObjectProps };
  programme: SerializedObject & { props: GroupObjectProps };
  opening: SerializedObject & { props: GroupObjectProps };
} {
  return {
    front: buildSectionGroup(`${template.label} · Front`, template.front),
    opening: buildSectionGroup(`${template.label} · Opening`, template.opening),
    programme: buildSectionGroup(
      `${template.label} · Programme`,
      template.programme,
    ),
  };
}

function shiftGroup(
  group: SerializedObject & { props: GroupObjectProps },
  dx: number,
  dy: number,
): SerializedObject {
  const props = group.props;
  return {
    ...group,
    props: {
      ...props,
      left: props.left + dx,
      top: props.top + dy,
      children: props.children.map((child) => ({
        ...child,
        props: {
          ...child.props,
          left: child.props.left + dx,
          top: child.props.top + dy,
        },
      })),
    },
  };
}

export function insertTextTemplate(template: TextTemplate): void {
  const store = useEditorCanvasStore.getState();
  const groups = buildTemplateGroups(template);
  const front = groups.front;
  const frontProps = front.props;
  const frontHeight = frontProps.height ?? 0;

  const heroCenterY = FRONT_HEIGHT / 2;
  const frontDy = heroCenterY - (frontProps.top + frontHeight / 2);
  const frontDx =
    CANVAS_WIDTH / 2 - (frontProps.left + (frontProps.width ?? 0) / 2);
  const placedFront = shiftGroup(front, frontDx, frontDy);

  const openingProps = groups.opening.props;
  const openingDy = FRONT_HEIGHT + 48 - openingProps.top;
  const openingDx =
    CANVAS_WIDTH / 2 - (openingProps.left + (openingProps.width ?? 0) / 2);
  const placedOpening = shiftGroup(groups.opening, openingDx, openingDy);

  const openingBottom =
    openingProps.top + openingDy + (openingProps.height ?? 0);
  const programmeProps = groups.programme.props;
  const programmeDy = openingBottom + 56 - programmeProps.top;
  const programmeDx =
    CANVAS_WIDTH / 2 - (programmeProps.left + (programmeProps.width ?? 0) / 2);
  const placedProgramme = shiftGroup(
    groups.programme,
    programmeDx,
    programmeDy,
  );

  store.runHistoryAction(() => {
    store.addObjects([placedFront, placedOpening, placedProgramme]);
  });
  store.selectObject(placedFront.id);
}
