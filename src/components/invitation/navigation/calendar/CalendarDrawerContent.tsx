import { AppleIcon } from "./AppleIcon";
import { GoogleIcon } from "./GoogleIcon";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { APP_TIMEZONE } from "@/lib/types";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

function toCalDT(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0];
}

function toGoogleCalendarUrl(date: Date, title: string): string {
  const start = toCalDT(date);
  const end = toCalDT(new Date(date.getTime() + 60 * 60 * 1000));
  const params = new URLSearchParams({
    action: "TEMPLATE",
    dates: `${start}/${end}`,
    details: title,
    text: title,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcs(date: Date, title: string) {
  const dt = toCalDT(date);
  const dtEnd = toCalDT(new Date(date.getTime() + 60 * 60 * 1000));
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `DTSTART:${dt}Z`,
    `DTEND:${dtEnd}Z`,
    `SUMMARY:${title}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\n");
  const blob = new Blob([ics], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "event.ics";
  a.click();
  URL.revokeObjectURL(url);
}

export function CalendarDrawerContent({
  eventDate,
}: {
  eventDate?: Date | string | null | undefined;
}) {
  const { textColor } = useNavbarStyleStore();
  const date = eventDate ? new Date(eventDate) : null;
  const formatted = date
    ? date.toLocaleDateString("en-MY", {
        day: "numeric",
        month: "long",
        timeZone: APP_TIMEZONE,
        weekday: "long",
        year: "numeric",
      })
    : "Not set";

  return (
    <div className="grid gap-3">
      <p className="text-sm" style={{ color: textColor }}>
        {formatted}
      </p>
      {date && (
        <Card className="overflow-hidden rounded-2xl p-0 shadow-sm">
          <CardContent className="p-0">
            <Calendar
              className="w-full"
              components={{ Nav: () => <div hidden /> }}
              defaultMonth={date}
              mode="single"
              onSelect={() => {}}
              selected={date}
            />
          </CardContent>
        </Card>
      )}
      {date && (
        <div className="flex gap-1">
          <a
            className="flex-1"
            href={toGoogleCalendarUrl(date, "Event")}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Button className="w-full gap-1" size="sm" variant="outline">
              <GoogleIcon className="size-4" />
              Google Calendar
            </Button>
          </a>
          <Button
            className="flex-1 gap-1"
            onClick={() => downloadIcs(date, "Event")}
            size="sm"
            variant="outline"
          >
            <AppleIcon className="size-4 text-black" />
            Apple Calendar
          </Button>
        </div>
      )}
    </div>
  );
}
