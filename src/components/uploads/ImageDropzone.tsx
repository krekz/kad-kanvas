import { useRef, useState } from "react";
import { pickFiles } from "@/lib/uploads/image-dropzone-files";
import { cn } from "@/lib/utils";
import { ACCEPTED_IMAGE_TYPES_VALUE } from "@/lib/image-validation";

export function ImageDropzone({
  accept = ACCEPTED_IMAGE_TYPES_VALUE,
  children,
  className,
  clickOnly = false,
  describedBy,
  disabled = false,
  dragActiveClassName,
  id,
  inputRef,
  invalid = false,
  multiple = false,
  onFiles,
}: {
  accept?: string;
  children: React.ReactNode;
  className?: string;
  clickOnly?: boolean;
  describedBy?: string;
  disabled?: boolean;
  dragActiveClassName?: string;
  id?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  invalid?: boolean;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const fallbackRef = useRef<HTMLInputElement>(null);
  const resolvedRef = inputRef ?? fallbackRef;
  const [dragOver, setDragOver] = useState(false);

  function emit(files: FileList | File[] | null | undefined) {
    if (!files || disabled) return;
    const picked = pickFiles(files, multiple);
    if (picked.length === 0) return;
    onFiles(picked);
  }

  return (
    <>
      <input
        accept={accept}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className="hidden"
        disabled={disabled}
        id={id}
        multiple={multiple}
        onChange={(event) => {
          emit(event.target.files);
          event.target.value = "";
        }}
        ref={resolvedRef}
        type="file"
      />
      <button
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className={cn(
          className,
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          dragOver && dragActiveClassName,
        )}
        disabled={disabled}
        onClick={() => resolvedRef.current?.click()}
        onDragLeave={() => setDragOver(false)}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled && !clickOnly) setDragOver(true);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (clickOnly) return;
          emit(event.dataTransfer.files);
        }}
        type="button"
      >
        {children}
      </button>
    </>
  );
}
