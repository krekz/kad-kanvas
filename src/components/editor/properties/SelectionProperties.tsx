import { LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import type { MultiSelection } from "@/types/editor/properties/multi-selection";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import { DefaultProperties } from "./DefaultProperties";
import { EditableGroupLeaf } from "./EditableGroupLeaf";
import GroupContainerSection from "./GroupContainerSection";
import { LockedSelectionNotice } from "./LockedSelectionNotice";
import MultiSelectionProperties from "./multi/MultiSelectionProperties";
import { SingleObjectBlock } from "./SingleObjectBlock";

export function SelectionProperties({
  elements,
  fontOptions,
  generalControls,
  groupLeaf,
  groupLeafHeight,
  groupLeaves,
  groupLockedContents,
  isGroupSelection,
  isMulti,
  multiSelection,
  navbarControls,
  onUpdateFor,
  selectedObj,
  shadowCaption,
  shadowValue,
  sizeCapHeight,
  singleCommit,
  toggleLock,
}: {
  elements: boolean;
  fontOptions?: readonly string[] | undefined;
  generalControls?: ReactNode;
  groupLeaf?: SerializedObject | undefined;
  groupLeafHeight: number;
  groupLeaves: SerializedObject[];
  groupLockedContents: number;
  isGroupSelection: boolean;
  isMulti: boolean;
  multiSelection: MultiSelection;
  navbarControls?: ReactNode;
  onUpdateFor: (id: string | null, updates: Partial<ObjectProps>) => void;
  selectedObj?: SerializedObject | undefined;
  shadowCaption: string | undefined;
  shadowValue: ObjectProps["shadow"];
  sizeCapHeight: number;
  singleCommit: () => void;
  toggleLock: (ids: string[]) => void;
}) {
  if (isMulti) {
    if (multiSelection.units.length === 0)
      return (
        <p className="py-12 text-center text-muted-foreground text-sm leading-relaxed">
          <LockKeyhole className="mx-auto mb-2 opacity-50" size={20} />
          All selected elements are locked
        </p>
      );
    return (
      <MultiSelectionProperties
        elements={elements}
        fontOptions={fontOptions}
        selection={multiSelection}
      />
    );
  }
  if (!selectedObj)
    return (
      <DefaultProperties
        generalControls={generalControls}
        navbarControls={navbarControls}
      />
    );
  if (selectedObj.props.locked)
    return (
      <LockedSelectionNotice onUnlock={() => toggleLock([selectedObj.id])} />
    );
  if (isGroupSelection) {
    return (
      <>
        {groupLeaf ? (
          <EditableGroupLeaf
            elements={elements}
            fontOptions={fontOptions}
            groupLeaf={groupLeaf}
            groupLeafHeight={groupLeafHeight}
            groupLockedContents={groupLockedContents}
            onUpdateFor={onUpdateFor}
            shadow={shadowValue}
            shadowCaption={shadowCaption}
            singleCommit={singleCommit}
          />
        ) : groupLeaves.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            No editable contents
            {groupLockedContents > 0 ? ` · ${groupLockedContents} locked` : ""}
          </p>
        ) : null}
        <GroupContainerSection group={selectedObj} />
      </>
    );
  }
  return (
    <SingleObjectBlock
      elements={elements}
      fontOptions={fontOptions}
      object={selectedObj}
      onCommit={singleCommit}
      onUpdateFor={onUpdateFor}
      sizeCapHeight={sizeCapHeight}
    />
  );
}
