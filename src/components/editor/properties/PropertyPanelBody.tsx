import ShadowProperties from "./appearance/ShadowProperties";
import { MultiSelectionBlock } from "./MultiSelectionBlock";
import { SelectionProperties } from "./SelectionProperties";
import { usePropertyPanel } from "./property-panel-context";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

export function PropertyPanelBody() {
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const {
    elements,
    fontOptions,
    generalControls,
    groupLeaf,
    groupLeafHeight,
    groupLeaves,
    groupLockedContents,
    groupSelection,
    isGroupSelection,
    isMulti,
    multiSelection,
    navbarControls,
    onShadowUpdate,
    onUpdateFor,
    selectedObj,
    shadowCaption,
    shadowIsGroup,
    shadowShow,
    shadowValue,
    sizeCapHeight,
    singleCommit,
    toggleLock,
  } = usePropertyPanel();
  return (
    <fieldset aria-disabled={readOnly} className="contents" disabled={readOnly}>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="min-w-0 space-y-6 p-4">
          <SelectionProperties
            elements={elements}
            fontOptions={fontOptions}
            generalControls={generalControls}
            groupLeaf={groupLeaf}
            groupLeafHeight={groupLeafHeight}
            groupLeaves={groupLeaves}
            groupLockedContents={groupLockedContents}
            isGroupSelection={isGroupSelection}
            isMulti={isMulti}
            multiSelection={multiSelection}
            navbarControls={navbarControls}
            onUpdateFor={onUpdateFor}
            selectedObj={selectedObj}
            shadowCaption={shadowCaption}
            shadowValue={shadowValue}
            sizeCapHeight={sizeCapHeight}
            singleCommit={singleCommit}
            toggleLock={toggleLock}
          />
          {shadowShow ? (
            <ShadowProperties
              caption={shadowCaption}
              label={shadowIsGroup ? "Group shadow" : "Shadow"}
              onCommit={singleCommit}
              onUpdate={onShadowUpdate}
              shadow={shadowValue}
            />
          ) : null}
          {groupSelection && groupLeaves.length >= 2 && (
            <MultiSelectionBlock
              elements={elements}
              fontOptions={fontOptions}
              lockedContents={groupLockedContents}
              mode="group"
              selection={groupSelection}
            />
          )}
        </div>
      </div>
    </fieldset>
  );
}
