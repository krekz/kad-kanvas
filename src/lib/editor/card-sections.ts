import { objectBox } from "../canvas/group-geometry";
import type { ObjectProps } from "../canvas/canvas.zod";
import { FRONT_HEIGHT } from "../canvas/layout";
import { CARD_SECTIONS, type CardSection } from "./editor-canvas-schema";

const sectionHints = new Map<string, CardSection>();

export function getSectionHint(id: string): CardSection | undefined {
  return sectionHints.get(id);
}

export function setSectionHint(id: string, section: CardSection): void {
  sectionHints.set(id, section);
}

function overlapsSection(props: ObjectProps, section: CardSection): boolean {
  const bounds = objectBox(props);
  const bottom = bounds.top + bounds.height;
  return section === CARD_SECTIONS.front
    ? bounds.top < FRONT_HEIGHT
    : bottom > FRONT_HEIGHT;
}

export function sectionOfObject(obj: {
  id: string;
  props: ObjectProps;
}): CardSection {
  const hinted = sectionHints.get(obj.id);
  if (hinted !== undefined && overlapsSection(obj.props, hinted)) {
    return hinted;
  }

  const overFront = overlapsSection(obj.props, CARD_SECTIONS.front);
  const overContent = overlapsSection(obj.props, CARD_SECTIONS.content);
  let section: CardSection;
  if (overFront !== overContent) {
    section = overFront ? CARD_SECTIONS.front : CARD_SECTIONS.content;
  } else {
    section =
      obj.props.top < FRONT_HEIGHT
        ? CARD_SECTIONS.front
        : CARD_SECTIONS.content;
  }
  sectionHints.set(obj.id, section);
  return section;
}

export function splitBySection<T extends { id: string; props: ObjectProps }>(
  objects: T[],
): { front: T[]; content: T[] } {
  const front: T[] = [];
  const content: T[] = [];
  for (const obj of objects) {
    (sectionOfObject(obj) === CARD_SECTIONS.front ? front : content).push(obj);
  }
  return { content, front };
}

export function toCanvasLocal(top: number, section: CardSection): number {
  return section === CARD_SECTIONS.content ? top - FRONT_HEIGHT : top;
}

export function toStoreTop(top: number, section: CardSection): number {
  return section === CARD_SECTIONS.content ? top + FRONT_HEIGHT : top;
}
