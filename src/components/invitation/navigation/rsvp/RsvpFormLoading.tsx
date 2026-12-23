import { Bone } from "@/components/ui/bone";

export function RsvpFormLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading your RSVP"
      className="grid gap-1"
      role="status"
    >
      <Bone className="h-4 w-32 max-w-full" />
      <Bone className="h-10 w-full" />
      <Bone className="h-10 w-2/3" />
    </div>
  );
}
