export function SectionBackdrops({
  bgImage,
  backgroundColor,
  contentBackgroundColor,
  contentBgImage,
  frontHeight,
  renderedHeight,
  stickyContentBackground,
}: {
  bgImage: string | null | undefined;
  backgroundColor: string | undefined;
  contentBackgroundColor: string | undefined;
  contentBgImage: string | null | undefined;
  frontHeight: number;
  renderedHeight: number;
  stickyContentBackground: boolean;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        data-invitation-section="front"
        style={{
          height: `calc(var(--canvas-scale, 1) * ${frontHeight}px)`,
          backgroundColor,
          backgroundImage: bgImage ? `url(${bgImage})` : undefined,
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      />
      <div
        aria-hidden="true"
        data-invitation-section="content"
        style={{
          height: `calc(var(--canvas-scale, 1) * ${Math.max(0, renderedHeight - frontHeight)}px)`,
          backgroundColor: contentBackgroundColor,
          backgroundImage:
            contentBgImage && !stickyContentBackground
              ? `url(${contentBgImage})`
              : undefined,
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        {stickyContentBackground && contentBgImage && (
          <div
            className="sticky top-0 h-dvh bg-center"
            style={{
              backgroundImage: `url(${contentBgImage})`,
              backgroundSize: "100% 100%",
            }}
          />
        )}
      </div>
    </>
  );
}
