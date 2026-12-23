import * as fabric from "fabric";
import type {
  ImageProps as FabricImageProps,
  ObjectEvents as FabricObjectEvents,
  SerializedImageProps,
} from "fabric";
import { toast } from "sonner";
import { MAX_IMAGE_PIXELS } from "./canvas.zod";

declare module "fabric" {
  interface StaticCanvasEvents {
    "editor:resource": { target: FabricImageConcrete };
  }
}

type FabricImageConcrete = fabric.FabricImage<
  Partial<FabricImageProps>,
  SerializedImageProps,
  FabricObjectEvents
>;

const MAX_TOTAL_IMAGE_PIXELS = 50_000_000;

interface ImageResource {
  image: FabricImageConcrete;
  pixels: number;
  reject: () => void;
  source: string;
  status: "error" | "loading" | "ready";
  retry: () => void;
  dispose: () => void;
}
const resources = new WeakMap<FabricImageConcrete, ImageResource>();

function imageCanvas(image: FabricImageConcrete) {
  let target: fabric.FabricObject | undefined = image;
  while (target && !target.canvas) target = target.group;
  return target?.canvas;
}
function notify(image: FabricImageConcrete) {
  const canvas = imageCanvas(image);
  if (canvas && !canvas.disposed && !canvas.destroyed) {
    canvas.fire("editor:resource", { target: image });
    const resource = resources.get(image);
    if (resource?.status === "error")
      toast.error("Some images could not be loaded", {
        action: { label: "Retry", onClick: resource.retry },
      });
  }
}
export function watchImageResource(
  image: FabricImageConcrete,
  element: HTMLImageElement,
  onReady: () => void,
): void {
  resources.get(image)?.dispose();
  const source = element.getAttribute("src") ?? element.src;
  const resource: ImageResource = {
    image,
    pixels: 0,
    reject: () => {
      image.setElement(document.createElement("canvas"), {
        width: image.width,
        height: image.height,
      });
      element.removeAttribute("src");
      resource.pixels = 0;
      resource.status = "error";
    },
    source,
    status: element.complete
      ? element.naturalWidth > 0
        ? "ready"
        : "error"
      : "loading",
    retry: () => {
      if (resources.get(image) !== resource) return;
      resource.status = "loading";
      notify(image);
      element.removeAttribute("src");
      element.src = source;
    },
    dispose: () => {
      element.removeEventListener("load", loaded);
      element.removeEventListener("error", failed);
    },
  };
  function loaded() {
    if (resources.get(image) !== resource) return;
    try {
      resource.pixels = element.naturalWidth * element.naturalHeight;
      if (resource.pixels > MAX_IMAGE_PIXELS) {
        resource.reject();
        throw new Error("Image exceeds the decoding budget");
      }
      const canvas = imageCanvas(image);
      if (canvas) enforceCanvasImageBudget(canvas);
      if (resource.status === "error")
        throw new Error("Card exceeds the image budget");
      if (image.getElement() !== element)
        image.setElement(element, { width: image.width, height: image.height });
      onReady();
      resource.status = "ready";
    } catch {
      resource.status = "error";
    }
    notify(image);
  }
  function failed() {
    if (resources.get(image) !== resource) return;
    resource.reject();
    notify(image);
  }
  resources.set(image, resource);
  element.addEventListener("load", loaded);
  element.addEventListener("error", failed);
  if (resource.status === "ready") loaded();
  else if (resource.status === "error") {
    resource.reject();
    notify(image);
  }
}
export function imageResourceSource(
  image: FabricImageConcrete,
): string | undefined {
  return resources.get(image)?.source;
}

function canvasResources(canvas: fabric.StaticCanvas): ImageResource[] {
  const found: ImageResource[] = [];
  const collect = (objects: readonly fabric.FabricObject[]) => {
    const images = objects.filter(
      (o): o is FabricImageConcrete => o instanceof fabric.FabricImage,
    );
    for (const image of images) {
      const resource = resources.get(image);
      if (resource) found.push(resource);
    }
    for (const object of objects) {
      if (object instanceof fabric.Group) collect(object.getObjects());
    }
  };
  collect(canvas.getObjects());
  return found;
}
export function canvasImageStatus(canvas: fabric.StaticCanvas): {
  failed: number;
  loading: number;
  loadingIds: string[];
} {
  const images = canvasResources(canvas);
  const loading = images.filter((image) => image.status === "loading");
  return {
    failed: images.filter((image) => image.status === "error").length,
    loading: loading.length,
    loadingIds: loading.flatMap((resource) => {
      const dataId: unknown = resource.image.get("data-id");
      return typeof dataId === "string" && dataId ? [dataId] : [];
    }),
  };
}
export function retryCanvasImages(canvas: fabric.StaticCanvas): void {
  for (const image of canvasResources(canvas))
    if (image.status === "error") image.retry();
}

export function enforceCanvasImageBudget(canvas: fabric.StaticCanvas): void {
  const sources = new Set<string>();
  let pixels = 0;
  let rejected: FabricImageConcrete | null = null;
  for (const resource of canvasResources(canvas)) {
    if (resource.pixels === 0 || sources.has(resource.source)) continue;
    const next = pixels + resource.pixels;
    if (next > MAX_TOTAL_IMAGE_PIXELS) {
      resource.reject();
      rejected ??= resource.image;
    } else {
      pixels = next;
      sources.add(resource.source);
    }
  }
  if (rejected) notify(rejected);
}
