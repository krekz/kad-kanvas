import * as fabric from "fabric";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useClickOutsideDeselect } from "./use-click-outside-deselect";
import { useFabricKeyboard } from "./use-fabric-keyboard";
import { resizeCanvasBitmap } from "../../../lib/canvas/canvas-bitmap";
import {
  bakeGroupChildren,
  createFabricObject,
  drawOverlay,
  getFabricId,
  getSceneBounds,
  isObjectProps,
  type SizeBadge,
  type SnapGuides,
  snapPeerObjects,
  snapResizeToPeers,
  snapToCenter,
  snapToPeers,
} from "../../../lib/canvas/canvas-hook-helpers";
import {
  type CanvasLoadState,
  createCanvasInteraction,
  enterGroupEditing,
  isCropSessionObject,
  isPersistableTarget,
  persistableTransform,
  sameLoadState,
} from "../../../lib/canvas/canvas-interaction";
import { setCanvasMultiSelection } from "../../../lib/canvas/canvas-lock";
import { applyCanvasReadOnly } from "../../../lib/canvas/canvas-read-only";
import {
  canvasDisplayScale,
  cardSceneHeight,
  refreshCanvasTextLayout,
  setCanvasCoordinateSection,
  syncDocumentHeight,
} from "../../../lib/canvas/document-scene";
import {
  enterGalleryCropMode,
  findFabricImageById,
} from "../../../lib/canvas/gallery-crop";
import {
  groupChildBounds,
  groupChildPatch,
} from "../../../lib/canvas/group-child-transform";
import { rebuildGroupInPlace } from "../../../lib/canvas/group-fabric";
import {
  findObject,
  isObjectLocked,
  mapObjects,
} from "../../../lib/canvas/group-tree";
import {
  canvasImageStatus,
  retryCanvasImages,
} from "../../../lib/canvas/image-resources";
import { objectBox } from "../../../lib/canvas/group-geometry";
import { OBJECT_TYPES } from "../../../lib/canvas/canvas.zod";
import { sectionOfObject, toStoreTop } from "../../../lib/editor/card-sections";
import { CARD_SECTIONS } from "../../../lib/editor/editor-canvas-schema";
import { useEditorCanvasRuntimeStore } from "../../../stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "../../../stores/editor-canvas-store";
import type { SerializedObject } from "../../../lib/canvas/canvas.zod";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "../../../lib/canvas/layout";
import { MAX_DOCUMENT_HEIGHT } from "../../../lib/canvas/canvas.zod";

interface UseFabricCanvasConfig {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  containerRef: React.RefObject<HTMLElement | null>;
  readOnly?: boolean;
  isMobile?: boolean;
}

function renderedZoom(canvas: fabric.Canvas) {
  return canvas.getZoom() * canvasDisplayScale(canvas);
}

export function useFabricCanvas({
  canvasRef,
  containerRef,
  readOnly = false,
  isMobile = false,
}: UseFabricCanvasConfig) {
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const objects = useEditorCanvasStore((state) => state.objects);
  const editingGroupId = useEditorCanvasStore((state) => state.editingGroupId);
  const selectedObjectId = useEditorCanvasStore(
    (state) => state.selectedObjectId,
  );
  const multiSelectedIds = useEditorCanvasStore(
    (state) => state.multiSelectedIds,
  );
  const height = cardSceneHeight(objects);
  const handMode =
    isMobile &&
    (!selectedObjectId || isObjectLocked(objects, selectedObjectId)) &&
    multiSelectedIds.length === 0 &&
    !editingGroupId;
  const [reconcileState, setReconcileState] = useState<CanvasLoadState>({
    phase: "loading",
  });
  const [images, setImages] = useState({
    failed: 0,
    loading: 0,
    loadingIds: [] as string[],
  });
  const [retryVersion, setRetryVersion] = useState(0);
  const [canvasInstance, setCanvasInstance] = useState<fabric.Canvas | null>(
    null,
  );
  const [sceneHeight, setSceneHeight] = useState(() =>
    Math.min(height, MAX_DOCUMENT_HEIGHT),
  );
  const [interaction] = useState(createCanvasInteraction);

  const isReadOnly = useEffectEvent(() => readOnly);
  useFabricKeyboard({
    fabricRef,
    enabled: !readOnly && !handMode,
  });
  useClickOutsideDeselect({
    containerRef,
    fabricRef,
    tapToSelect: isMobile && !readOnly,
  });

  useEffect(() => {
    if (!canvasRef.current || fabricRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      enableRetinaScaling: false,
      backgroundColor: "transparent",
      fireRightClick: true,
      height: Math.min(MAX_DOCUMENT_HEIGHT, FRONT_HEIGHT * 2),
      preserveObjectStacking: true,
      selection: true,
      stopContextMenu: false,
      width: CANVAS_WIDTH,
    });

    resizeCanvasBitmap(canvas, canvas.height);
    const stopRenderLimit = canvas.on("editor:render-limit", () => {
      const message =
        "This card exceeds the supported rendering height. Reduce its content to continue editing.";
      setReconcileState((previous) =>
        previous.phase === "error" && previous.message === message
          ? previous
          : { phase: "error", message },
      );
    });
    fabricRef.current = canvas;
    setCanvasInstance(canvas);
    setCanvasCoordinateSection(canvas, CARD_SECTIONS.front);
    let disposed = false;
    canvas.selectionKey = ["ctrlKey", "metaKey"];
    useEditorCanvasRuntimeStore.getState().setCanvas(canvas);
    const canvasEl = canvasRef.current;
    if (canvasEl instanceof HTMLCanvasElement) {
      Object.assign(canvasEl, { _fabricCanvas: canvas });
    }

    const fo = fabric.FabricObject.ownDefaults;
    fo.cornerColor = "#4fb8b2";
    fo.cornerStrokeColor = "#ffffff";
    fo.cornerSize = 9;
    fo.cornerStyle = "circle";
    fo.transparentCorners = false;
    fo.borderColor = "rgba(79, 184, 178, 0.3)";
    fo.borderScaleFactor = 2;

    const rotateIconRender = (
      ctx: CanvasRenderingContext2D,
      left: number,
      top: number,
      _styleOverride: fabric.ControlRenderingStyleOverride,
      _fabricObject: fabric.FabricObject,
    ) => {
      const size = 24;
      ctx.save();
      ctx.translate(left, top);
      ctx.beginPath();
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fillStyle = "#4fb8b2";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, size / 2 - 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const r = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.7, Math.PI * 0.4);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.stroke();
      const tipX = r * Math.cos(Math.PI * 0.4);
      const tipY = r * Math.sin(Math.PI * 0.4);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + 3.5, tipY - 2);
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + 1.5, tipY + 3.5);
      ctx.stroke();
      ctx.restore();
    };

    function setupMtr(control: fabric.Control) {
      control.y = 0.5;
      control.offsetY = 36;
      control.offsetX = 0;
      control.withConnection = false;
      control.sizeX = 24;
      control.sizeY = 24;
      control.touchSizeX = 28;
      control.touchSizeY = 28;
      control.render = rotateIconRender;
    }

    const { controls } = fabric.FabricObject.createControls();
    fabric.FabricObject.prototype.controls = controls;
    setupMtr(controls.mtr);

    const guides: SnapGuides = {
      horizontal: false,
      horizontalCenterY: null,
      lines: [],
      peerX: null,
      peerY: null,
      vertical: false,
    };
    let rotationInfo: { angle: number; x: number; y: number } | null = null;
    let sizeInfo: SizeBadge = null;
    let hoveredObj: fabric.FabricObject | null = null;
    let groupTransformStart: {
      target: fabric.FabricObject;
      group: fabric.Group;
      position: fabric.Point;
      matrix: ReturnType<fabric.Group["calcTransformMatrix"]>;
      bounds: ReturnType<typeof groupChildBounds>;
    } | null = null;
    const captureGroupTransform = (target: fabric.FabricObject | undefined) => {
      const group = target?.group;
      groupTransformStart =
        target &&
        group &&
        !(group instanceof fabric.ActiveSelection) &&
        !group.group
          ? {
              target,
              group,
              position: target.getXY(),
              matrix: group.calcTransformMatrix(),
              bounds: groupChildBounds(group),
            }
          : null;
    };
    canvas.on("editor:transform-start", ({ target }) =>
      captureGroupTransform(target),
    );
    canvas.on("mouse:down:before", (e) => {
      captureGroupTransform(e.target);
      setCanvasMultiSelection(canvas, e.e.shiftKey || !e.target);
      const active = canvas.getActiveObject();
      if (
        e.e.shiftKey &&
        active &&
        isObjectLocked(
          useEditorCanvasStore.getState().objects,
          getFabricId(active),
        )
      )
        canvas.discardActiveObject(e.e);
      else if (
        e.e.shiftKey &&
        e.target &&
        active &&
        isObjectLocked(
          useEditorCanvasStore.getState().objects,
          getFabricId(e.target),
        )
      ) {
        const onDeselect = active.onDeselect.bind(active);
        active.onDeselect = () => true;
        queueMicrotask(() => {
          active.onDeselect = onDeselect;
        });
      }
    });
    canvas.on("mouse:up", () => {
      setCanvasMultiSelection(canvas, false);
    });
    const clearHover = () => {
      if (!hoveredObj) return;
      hoveredObj = null;
      canvas.setCursor("default");
      canvas.requestRenderAll();
    };

    canvas.on("mouse:over", (e) => {
      if (!e.target || e.target === canvas.getActiveObject()) return;
      hoveredObj = e.target;
      canvas.setCursor("pointer");
      canvas.requestRenderAll();
    });

    canvas.on("mouse:out", (e) => {
      if (!e.target || e.target === hoveredObj) clearHover();
    });

    canvas.on("mouse:down", (e) => {
      if (isReadOnly()) return;
      clearHover();
      const target = e.target
        ? findObject(
            useEditorCanvasStore.getState().objects,
            getFabricId(e.target),
          )
        : null;
      useEditorCanvasStore
        .getState()
        .setActiveSection(
          target
            ? sectionOfObject(target)
            : e.scenePoint.y < FRONT_HEIGHT
              ? CARD_SECTIONS.front
              : CARD_SECTIONS.content,
        );
      if (!e.target) {
        useEditorCanvasStore.getState().setEditingGroup(null);
      }
    });

    const selectionHandler = () => {
      if (isReadOnly()) return;
      interaction.handleSelectionChanged(canvas);
    };

    canvas.on("selection:created", selectionHandler);
    canvas.on("selection:updated", selectionHandler);

    canvas.on("selection:cleared", () => {
      interaction.handleSelectionCleared();
    });

    canvas.on("mouse:dblclick", (e) => {
      if (isReadOnly()) return;
      const dblTarget = e.target;
      if (
        dblTarget &&
        isObjectLocked(
          useEditorCanvasStore.getState().objects,
          getFabricId(dblTarget),
        )
      )
        return;
      if (dblTarget instanceof fabric.FabricImage) {
        const dblId = getFabricId(dblTarget);
        if (dblId && isCropSessionObject(dblId)) {
          return;
        }
        if (dblId) {
          const storeObj = findObject(
            useEditorCanvasStore.getState().objects,
            dblId,
          );
          if (storeObj && storeObj.props.type === OBJECT_TYPES.image) {
            e.e.preventDefault();
            queueMicrotask(() => {
              if (
                disposed ||
                isReadOnly() ||
                !canvas.getObjects().includes(dblTarget) ||
                findObject(useEditorCanvasStore.getState().objects, dblId) !==
                  storeObj
              )
                return;
              const found = findFabricImageById(dblId);
              if (!found) return;
              enterGalleryCropMode(
                found.canvas,
                found.image,
                (crop) => {
                  if (isReadOnly()) return;
                  useEditorCanvasStore.getState().pushHistory();
                  useEditorCanvasStore.getState().updateObject(dblId, crop);
                },
                () => {},
              );
            });
            return;
          }
        }
      }

      const target = e.target;
      if (!target || target instanceof fabric.ActiveSelection) return;
      if (target instanceof fabric.Group) {
        enterGroupEditing(target);
      }
    });

    canvas.on("object:moving", (e) => {
      if (isReadOnly()) return;
      interaction.beginInteraction();
      const obj = e.target;

      if (isCropSessionObject(getFabricId(obj))) {
        return;
      }

      if (!useEditorCanvasRuntimeStore.getState().snapEnabled) {
        guides.horizontal = false;
        guides.lines = [];
        guides.peerX = null;
        guides.peerY = null;
        guides.vertical = false;
      } else {
        const zoom = renderedZoom(canvas);
        const stored = findObject(
          useEditorCanvasStore.getState().objects,
          getFabricId(obj),
        );
        const inFrontSection = stored
          ? sectionOfObject(stored) === CARD_SECTIONS.front
          : getSceneBounds(obj).top < FRONT_HEIGHT;
        const horizontalCenterY = inFrontSection ? FRONT_HEIGHT / 2 : null;
        guides.lines = [];
        snapToCenter(obj, horizontalCenterY, guides, zoom);

        const peers = snapPeerObjects(canvas, obj);
        const snapResult = snapToPeers(obj, peers, guides, {
          canvasHeight: canvas.height,
          canvasWidth: canvas.width,
          horizontalCenterY,
          zoom,
        });
        if (snapResult.left !== obj.left || snapResult.top !== obj.top) {
          obj.set({ left: snapResult.left, top: snapResult.top });
          obj.setCoords();
        }
      }

      canvas.requestRenderAll();
    });

    canvas.on("object:rotating", (e) => {
      if (isReadOnly()) return;
      interaction.beginInteraction();
      const obj = e.target;

      const center = obj.getCenterPoint();
      const angle = ((obj.angle % 360) + 360) % 360;
      rotationInfo = {
        angle: Math.round(angle),
        x: center.x,
        y: obj.top - 20,
      };

      canvas.requestRenderAll();
    });

    let resizingTarget: fabric.FabricObject | undefined;
    const handleObjectScale = (e: {
      target?: fabric.FabricObject;
      transform?: fabric.Transform;
    }) => {
      if (isReadOnly()) return;
      interaction.beginInteraction();
      const obj = e.target;
      if (!obj) return;

      if (isCropSessionObject(getFabricId(obj))) {
        return;
      }

      resizingTarget = obj;
      if (!useEditorCanvasRuntimeStore.getState().snapEnabled) {
        sizeInfo = null;
        guides.horizontal = false;
        guides.lines = [];
        guides.peerX = null;
        guides.peerY = null;
        guides.vertical = false;
      } else {
        const zoom = renderedZoom(canvas);
        guides.lines = [];
        guides.horizontal = false;
        guides.vertical = false;
        guides.peerX = null;
        guides.peerY = null;
        const peers = snapPeerObjects(canvas, obj);
        const sizeResult = snapResizeToPeers(obj, peers, guides, e.transform, {
          zoom,
        });
        const bounds = getSceneBounds(obj);
        sizeInfo = {
          height: bounds.bottom - bounds.top,
          snappedHeight: sizeResult.snappedHeight,
          snappedWidth: sizeResult.snappedWidth,
          width: bounds.right - bounds.left,
          x: bounds.centerX,
          y: bounds.bottom + 20,
        };
      }
      canvas.requestRenderAll();
    };
    canvas.on("object:scaling", handleObjectScale);
    canvas.on("object:resizing", handleObjectScale);

    let textExitTarget: fabric.FabricObject | null = null;
    canvas.on("object:modified", (e) => {
      if (isReadOnly()) return;
      interaction.endInteraction();
      const obj = e.target;
      if (obj === resizingTarget) {
        resizingTarget = undefined;
        guides.lines = [];
        if (
          !isCropSessionObject(getFabricId(obj)) &&
          useEditorCanvasRuntimeStore.getState().snapEnabled
        ) {
          snapResizeToPeers(
            obj,
            snapPeerObjects(canvas, obj),
            guides,
            e.transform,
            {
              zoom: renderedZoom(canvas),
            },
            true,
          );
        }
      }
      const fromTextEditing = obj === textExitTarget;
      if (fromTextEditing) textExitTarget = null;

      if (isCropSessionObject(getFabricId(obj))) {
        return;
      }

      guides.vertical = false;
      guides.horizontal = false;
      rotationInfo = null;
      sizeInfo = null;
      if (
        groupTransformStart?.target === obj &&
        obj.group === groupTransformStart.group
      ) {
        const start = groupTransformStart;
        groupTransformStart = null;
        const state = useEditorCanvasStore.getState();
        const id = getFabricId(obj);
        const groupId = getFabricId(start.group);
        const selected = findObject(state.objects, id);
        const group = findObject(state.objects, groupId);
        const update = persistableTransform(selected, obj, CARD_SECTIONS.front);
        if (
          !selected ||
          group?.props.type !== "group" ||
          !update ||
          isObjectLocked(state.objects, id)
        )
          return;
        const delta = obj
          .getXY()
          .subtract(start.position)
          .transform(fabric.util.invertTransform(start.matrix), true);
        update.left = selected.props.left + delta.x;
        update.top = selected.props.top + delta.y;
        const candidate = { ...selected.props, ...update };
        if (!isObjectProps(candidate)) return;
        const children = mapObjects(group.props.children, id, (object) => ({
          ...object,
          props: candidate,
        }));
        const patch = groupChildPatch(
          start.group,
          group.props,
          children,
          start.bounds,
          groupChildBounds(start.group, undefined, start.matrix),
        );
        state.runHistoryAction(() => state.updateObject(groupId, patch));
        canvas.requestRenderAll();
        return;
      }
      let modifiedGroup = obj instanceof fabric.Group ? obj : undefined;
      if (obj.group && !(obj.group instanceof fabric.ActiveSelection)) {
        modifiedGroup = obj.group;
        while (
          modifiedGroup.group &&
          !(modifiedGroup.group instanceof fabric.ActiveSelection)
        )
          modifiedGroup = modifiedGroup.group;
      }

      if (obj instanceof fabric.ActiveSelection) {
        const children = obj.getObjects();
        const childrenIds = children.flatMap((c) => {
          const id = getFabricId(c);
          return id ? [id] : [];
        });

        obj.removeAll();

        const currentState = useEditorCanvasStore.getState();
        const fabricById = new Map(
          canvas.getObjects().map((fo) => {
            const key = getFabricId(fo);
            const entry: [string, fabric.FabricObject] = [key, fo];
            return entry;
          }),
        );
        const updates: {
          id: string;
          updates: Partial<SerializedObject["props"]>;
        }[] = [];

        for (const id of childrenIds) {
          const storeObj = findObject(currentState.objects, id);
          const realObj = fabricById.get(id);
          if (!realObj) continue;
          const update = persistableTransform(
            storeObj,
            realObj,
            CARD_SECTIONS.front,
          );
          if (!update) continue;

          updates.push({ id, updates: update });
        }
        obj.add(...children);
        obj.setCoords();
        currentState.runHistoryAction(() =>
          currentState.updateObjects(updates),
        );
        canvas.requestRenderAll();
      } else if (modifiedGroup) {
        const id = getFabricId(modifiedGroup);
        if (!id) return;

        const currentState = useEditorCanvasStore.getState();
        const storeObj = findObject(currentState.objects, id);
        if (!storeObj || storeObj.props.type !== OBJECT_TYPES.group) {
          canvas.renderAll();
          return;
        }
        if (
          obj instanceof fabric.Group &&
          !(obj instanceof fabric.ActiveSelection) &&
          obj === modifiedGroup &&
          !obj.group
        ) {
          const update = persistableTransform(
            storeObj,
            obj,
            CARD_SECTIONS.front,
          );
          if (!update) {
            canvas.renderAll();
            return;
          }
          currentState.runHistoryAction(() =>
            currentState.updateObject(id, update),
          );
          canvas.requestRenderAll();
          return;
        }
        if (!isPersistableTarget(storeObj, modifiedGroup)) {
          canvas.renderAll();
          return;
        }
        const baked = bakeGroupChildren(
          modifiedGroup,
          CARD_SECTIONS.front,
          storeObj.props.children,
        );
        if (!baked) {
          canvas.renderAll();
          return;
        }
        const bbox = rebuildGroupInPlace(
          modifiedGroup,
          baked,
          createFabricObject,
          CARD_SECTIONS.front,
        );
        if (!bbox) {
          canvas.renderAll();
          return;
        }
        currentState.runHistoryAction(() =>
          currentState.updateObject(id, {
            angle: 0,
            children: baked,
            height: bbox.height,
            left: bbox.left,
            scaleX: 1,
            scaleY: 1,
            top: toStoreTop(bbox.top, CARD_SECTIONS.front),
            width: bbox.width,
          }),
        );
        canvas.requestRenderAll();
      } else {
        const id = getFabricId(obj);

        const currentState = useEditorCanvasStore.getState();
        const storeObj = findObject(currentState.objects, id);
        const update = persistableTransform(storeObj, obj, CARD_SECTIONS.front);
        if (!update) {
          canvas.renderAll();
          return;
        }

        const store = useEditorCanvasStore.getState();
        if (fromTextEditing) store.updateObject(id, update);
        else store.runHistoryAction(() => store.updateObject(id, update));
        canvas.renderAll();
      }
    });

    let textHistoryPushed = false;
    canvas.on("text:editing:entered", () => {
      if (isReadOnly()) return;
      textHistoryPushed = false;
      interaction.beginTextEditing();
    });

    const persistText = (obj: fabric.FabricObject | undefined) => {
      if (isReadOnly()) return;
      if (!(obj instanceof fabric.Textbox)) return;
      const id = getFabricId(obj);
      const store = useEditorCanvasStore.getState();
      const stored = findObject(store.objects, id);
      if (
        stored?.props.type !== OBJECT_TYPES.text ||
        stored.props.text === obj.text ||
        isObjectLocked(store.objects, id)
      )
        return;
      if (!textHistoryPushed) {
        store.runHistoryAction(() =>
          store.updateObject(id, { text: obj.text }),
        );
        textHistoryPushed = true;
      } else store.updateObject(id, { text: obj.text });
    };
    canvas.on("text:changed", (e) => persistText(e.target));
    canvas.on("text:editing:exited", (e) => {
      persistText(e.target);
      textExitTarget = textHistoryPushed ? e.target : null;
      textHistoryPushed = false;
      interaction.endTextEditing();
    });

    canvas.on("mouse:up", () => {
      resizingTarget = undefined;
      groupTransformStart = null;
      interaction.endInteraction();
      clearHover();
      if (
        guides.vertical ||
        guides.horizontal ||
        rotationInfo ||
        sizeInfo ||
        guides.lines.length > 0 ||
        guides.peerX ||
        guides.peerY
      ) {
        guides.vertical = false;
        guides.horizontal = false;
        guides.lines = [];
        guides.peerX = null;
        guides.peerY = null;
        rotationInfo = null;
        sizeInfo = null;
        canvas.requestRenderAll();
      }
    });

    canvas.on("after:render", () => {
      const stored = useEditorCanvasStore.getState().objects;
      const lockedObjects = [
        ...new Set([hoveredObj, canvas.getActiveObject()]),
      ].filter(
        (object): object is fabric.FabricObject =>
          !!object &&
          !(object instanceof fabric.ActiveSelection) &&
          isObjectLocked(stored, getFabricId(object)),
      );
      drawOverlay(
        canvas.getContext(),
        canvas.height,
        guides,
        rotationInfo,
        sizeInfo,
        hoveredObj,
        canvas.viewportTransform,
        lockedObjects,
      );
    });

    return () => {
      disposed = true;
      useEditorCanvasRuntimeStore.getState().cancelCropSession(canvas);
      if (useEditorCanvasRuntimeStore.getState().canvas === canvas)
        useEditorCanvasRuntimeStore.getState().setCanvas(null);
      interaction.endTextEditing();
      interaction.endInteraction();
      stopRenderLimit();
      void canvas.dispose();
      fabricRef.current = null;
      setCanvasInstance(null);
    };
  }, [canvasRef, fabricRef, interaction]);

  useLayoutEffect(() => {
    useEditorCanvasRuntimeStore.getState().setReadOnly(readOnly);
    return () => useEditorCanvasRuntimeStore.getState().setReadOnly(false);
  }, [readOnly]);

  useLayoutEffect(() => {
    if (canvasInstance)
      applyCanvasReadOnly(canvasInstance, readOnly, interaction, handMode);
  }, [canvasInstance, readOnly, handMode, interaction]);

  useEffect(() => {
    const repaintOnFontLoad = () => {
      const canvas = fabricRef.current;
      if (canvas && !canvas.disposed && !canvas.destroyed) {
        refreshCanvasTextLayout(canvas);
        setSceneHeight(syncDocumentHeight(canvas));
      }
    };
    const canvas = fabricRef.current;
    const updateImages = () => {
      if (!canvas || canvas.disposed || canvas.destroyed) return;
      setSceneHeight(syncDocumentHeight(canvas));
      setImages((previous) => {
        const next = canvasImageStatus(canvas);
        const sameIds =
          previous.loadingIds.length === next.loadingIds.length &&
          previous.loadingIds.every((id, i) => id === next.loadingIds[i]);
        return previous.failed === next.failed &&
          previous.loading === next.loading &&
          sameIds
          ? previous
          : next;
      });
    };
    canvas?.on("editor:resource", updateImages);
    canvas?.on("editor:reconciled", updateImages);

    document.fonts.addEventListener("loadingdone", repaintOnFontLoad);
    const cancelReconcile = interaction.scheduleReconcile(
      fabricRef.current,
      {
        cropSessionId:
          useEditorCanvasRuntimeStore.getState().cropSession?.objectId ?? null,
        editingGroupId,
        multiSelectedIds,
        section: CARD_SECTIONS.front,
        selectedObjectId,
        storeObjects: objects,
      },
      undefined,
      (state) => {
        setReconcileState((previous) =>
          sameLoadState(previous, state) ? previous : state,
        );
      },
    );
    return () => {
      cancelReconcile();
      canvas?.off("editor:resource", updateImages);
      canvas?.off("editor:reconciled", updateImages);
      document.fonts.removeEventListener("loadingdone", repaintOnFontLoad);
    };
  }, [
    objects,
    editingGroupId,
    selectedObjectId,
    multiSelectedIds,
    fabricRef,
    interaction,
    retryVersion,
  ]);

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setSceneHeight(syncDocumentHeight(canvas));
    canvas.renderAll();
  }, [height, fabricRef]);
  const state: CanvasLoadState =
    reconcileState.phase === "error"
      ? reconcileState
      : images.failed > 0
        ? {
            phase: "error",
            message:
              "Some images could not be loaded. Your document is preserved.",
          }
        : reconcileState.phase === "loading" ||
            !canvasInstance ||
            images.loading > 0 ||
            reconcileState.objects !== objects
          ? { phase: "loading" }
          : reconcileState;
  const pendingBoxes = (() => {
    if (!canvasInstance || state.phase !== "loading") return [];
    const collectLiveIds = (
      liveObjects: readonly fabric.FabricObject[],
      into: Set<string>,
    ) => {
      for (const object of liveObjects) {
        const id = getFabricId(object);
        if (id) into.add(id);
        if (object instanceof fabric.Group) {
          collectLiveIds(object.getObjects(), into);
        }
      }
    };
    const liveIds = new Set<string>();
    collectLiveIds(canvasInstance.getObjects(), liveIds);
    const pendingIds = new Set<string>(images.loadingIds);
    const visitPending = (nodes: typeof objects) => {
      for (const node of nodes) {
        if (node.props.type === OBJECT_TYPES.group) {
          visitPending(node.props.children);
          continue;
        }
        if (!liveIds.has(node.id)) pendingIds.add(node.id);
      }
    };
    visitPending(objects);
    if (pendingIds.size === 0) return [];
    const boxes: {
      id: string;
      left: number;
      top: number;
      width: number;
      height: number;
    }[] = [];
    const visit = (nodes: typeof objects) => {
      for (const node of nodes) {
        if (node.props.type === OBJECT_TYPES.group) {
          const childPending = node.props.children.some((child) =>
            pendingIds.has(child.id),
          );
          if (childPending) {
            boxes.push({ id: node.id, ...objectBox(node.props) });
          }
          continue;
        }
        if (!pendingIds.has(node.id)) continue;
        boxes.push({ id: node.id, ...objectBox(node.props) });
      }
    };
    visit(objects);
    return boxes;
  })();
  return {
    canvas: canvasInstance,
    pendingBoxes,
    state,
    sceneHeight:
      state.phase === "loading" ? Math.max(height, sceneHeight) : sceneHeight,
    handMode,
    retry: () => {
      const canvas = fabricRef.current;
      if (!canvas || canvas.disposed || canvas.destroyed) return;
      retryCanvasImages(canvas);
      setRetryVersion((version) => version + 1);
    },
  };
}
