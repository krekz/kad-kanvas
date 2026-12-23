import { CircleQuestionMark } from "lucide-react";
import { useState } from "react";
import { ShortcutsOverlay } from "@/components/editor/shortcuts/ShortcutsOverlay";
import { Button } from "../../ui/button";

export const ShortcutHelpButton = () => {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  return (
    <>
      <ShortcutsOverlay onOpenChange={setShortcutsOpen} open={shortcutsOpen} />
      <Button
        aria-label="Open keyboard shortcuts"
        className="hidden text-center lg:absolute lg:right-3 lg:bottom-5 lg:z-40 lg:block lg:size-9 lg:cursor-pointer lg:shadow-lg"
        onClick={() => setShortcutsOpen(true)}
        size="icon"
        type="button"
      >
        <CircleQuestionMark className="mx-auto" size={14} />
      </Button>
    </>
  );
};
