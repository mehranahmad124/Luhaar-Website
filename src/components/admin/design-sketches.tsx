import type { DesignGroupKey } from "@/lib/homepage-designs";

/*
 * Small drawings of each homepage section design for the Layout page. Fixed warm colours (not
 * the admin theme), so they read as a picture of the website in light and dark admin modes.
 */
const C = {
  bg: "#F6F1E7",
  panel: "#FFFFFF",
  photo: "#D9C9AE",
  photo2: "#C7B392",
  dark: "#2E2B27",
  ink: "#3B3833",
  line: "#CBBFAA",
  accent: "#A0763F",
  soft: "#EBE1D0",
};

const bar = (w: string, color = C.line, h = 4) => <span className="block rounded-full" style={{ width: w, height: h, background: color }} />;
const title = (w = "55%", color = C.ink) => bar(w, color, 6);
const btn = (color = C.accent, w = 26) => <span className="block rounded-full" style={{ width: w, height: 9, background: color }} />;
const photo = (className = "", color = C.photo) => <span className={`block rounded-md ${className}`} style={{ background: color }} />;
const copy = (color = C.ink, align: "start" | "center" = "start") => (
  <span className={`flex flex-col gap-1.5 ${align === "center" ? "items-center" : "items-start"}`}>
    {bar("28px", C.accent, 3)}
    {title("70px", color)}
    {bar("54px", color === C.ink ? C.line : "#ffffff88")}
    {btn()}
  </span>
);
const grid = (n: number, cols: number, ratio = "4/5", round = "rounded-md") => (
  <span className="grid w-full gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className={`block ${round}`} style={{ aspectRatio: ratio, background: i % 2 ? C.photo2 : C.photo }} />
    ))}
  </span>
);
const head = (align: "start" | "center" = "start") => <span className={`flex w-full ${align === "center" ? "justify-center" : ""}`}>{title("40%")}</span>;

function Sketch({ group, id }: { group: DesignGroupKey; id: string }) {
  const k = `${group}:${id}`;
  switch (k) {
    /* Hero */
    case "hero:overlay":
      return (
        <span className="relative flex h-full w-full items-center rounded-md px-3" style={{ background: `linear-gradient(90deg, ${C.dark} 0%, #6E5D46 60%, ${C.photo2} 100%)` }}>
          {copy("#FFFFFF")}
        </span>
      );
    case "hero:split":
      return (
        <span className="flex h-full w-full items-center gap-3 rounded-md p-3" style={{ background: C.panel }}>
          <span className="flex-1">{copy()}</span>
          {photo("h-full aspect-[4/5]")}
        </span>
      );
    case "hero:centered":
      return (
        <span className="flex h-full w-full flex-col items-center gap-2 p-2">
          {copy(C.ink, "center")}
          {photo("w-full flex-1")}
        </span>
      );
    case "hero:stacked":
      return (
        <span className="flex h-full w-full flex-col items-center gap-2 overflow-hidden rounded-md" style={{ background: C.dark }}>
          {photo("w-full h-[55%] rounded-none")}
          <span className="flex flex-col items-center gap-1.5">
            {title("60px", "#FFFFFF")}
            {btn()}
          </span>
        </span>
      );
    case "hero:badge":
      return (
        <span className="relative block h-full w-full rounded-md" style={{ background: `linear-gradient(135deg, ${C.photo2}, #8D7A5E)` }}>
          <span className="absolute bottom-2 left-2 rounded-md p-2 shadow" style={{ background: C.panel }}>
            {copy()}
          </span>
        </span>
      );
    case "hero:minimal":
      return (
        <span className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-md" style={{ background: C.soft }}>
          {bar("18px", C.accent, 2)}
          {title("90px")}
          {title("60px")}
          {btn()}
        </span>
      );

    /* Collections */
    case "collections:grid":
      return <span className="flex w-full flex-col gap-2">{head()}{grid(6, 3)}</span>;
    case "collections:circles":
      return (
        <span className="flex w-full flex-col gap-3">
          {head("center")}
          <span className="flex justify-center gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="flex flex-col items-center gap-1">
                <span className="block h-9 w-9 rounded-full" style={{ background: i % 2 ? C.photo2 : C.photo }} />
                {bar("20px")}
              </span>
            ))}
          </span>
        </span>
      );
    case "collections:spotlight":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-2 gap-1.5">
            {photo("aspect-[4/5]")}
            {grid(4, 2, "1/1")}
          </span>
        </span>
      );
    case "collections:tiles":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="relative block aspect-[16/10] rounded-md" style={{ background: `linear-gradient(to top, ${C.dark}, ${i % 2 ? C.photo2 : C.photo})` }}>
                <span className="absolute bottom-1 left-1">{bar("18px", "#FFFFFF", 3)}</span>
              </span>
            ))}
          </span>
        </span>
      );
    case "collections:carousel":
      return (
        <span className="flex w-full flex-col gap-2 overflow-hidden">
          {head()}
          <span className="flex gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="block aspect-[4/5] w-[27%] shrink-0 rounded-md" style={{ background: i % 2 ? C.photo2 : C.photo }} />
            ))}
          </span>
        </span>
      );
    case "collections:list":
      return (
        <span className="flex w-full flex-col gap-1.5">
          {head()}
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex items-center gap-2 border-b pb-1.5" style={{ borderColor: C.line }}>
              <span className="block h-6 w-6 rounded" style={{ background: i % 2 ? C.photo2 : C.photo }} />
              {title("45%")}
              <span className="ml-auto">{bar("8px", C.accent)}</span>
            </span>
          ))}
        </span>
      );

    /* Product rows */
    case "products:grid":
      return <span className="flex w-full flex-col gap-2">{head()}{grid(8, 4)}</span>;
    case "products:carousel":
      return (
        <span className="flex w-full flex-col gap-2 overflow-hidden">
          {head()}
          <span className="flex gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="flex w-[24%] shrink-0 flex-col gap-1">
                <span className="block aspect-[4/5] rounded-md" style={{ background: i % 2 ? C.photo2 : C.photo }} />
                {bar("80%")}
              </span>
            ))}
          </span>
        </span>
      );
    case "products:spotlight":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-2 gap-1.5">
            {photo("aspect-[4/5]")}
            {grid(4, 2)}
          </span>
        </span>
      );
    case "products:compact":
      return <span className="flex w-full flex-col gap-2">{head()}{grid(10, 5)}</span>;
    case "products:wide":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex items-center gap-1.5 rounded-md border p-1" style={{ borderColor: C.line, background: C.panel }}>
                <span className="block aspect-[4/5] w-[38%] rounded" style={{ background: i % 2 ? C.photo2 : C.photo }} />
                <span className="flex flex-1 flex-col gap-1">
                  {title("90%")}
                  {bar("60%")}
                </span>
              </span>
            ))}
          </span>
        </span>
      );

    /* Introduction */
    case "introduction:split":
    case "introduction:reverse": {
      const text = (
        <span className="flex flex-1 flex-col gap-1.5">
          {bar("24px", C.accent, 3)}
          {title("80%")}
          {bar("100%")}
          {bar("90%")}
          {bar("70%")}
        </span>
      );
      return (
        <span className="flex h-full w-full items-center gap-3 rounded-md p-3" style={{ background: C.panel }}>
          {id === "reverse" && photo("aspect-[4/3] w-[45%]")}
          {text}
          {id === "split" && photo("aspect-[4/3] w-[45%]")}
        </span>
      );
    }
    case "introduction:centered":
      return (
        <span className="flex h-full w-full flex-col items-center gap-1.5 rounded-md p-3" style={{ background: C.panel }}>
          {title("50%")}
          {bar("70%")}
          {bar("60%")}
          {photo("mt-1 w-full flex-1")}
        </span>
      );

    /* Craftsmanship */
    case "craftsmanship:dark":
      return (
        <span className="flex h-full w-full flex-col gap-2 rounded-md p-3" style={{ background: C.dark }}>
          {title("40%", "#FFFFFF")}
          <span className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col gap-1">
                <span className="block aspect-[4/3] rounded" style={{ background: "#5B554C" }} />
                {bar("70%", "#D9CDB8", 3)}
              </span>
            ))}
          </span>
        </span>
      );
    case "craftsmanship:light":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col gap-1 rounded border p-1" style={{ borderColor: C.line, background: C.panel }}>
                <span className="block aspect-[4/3] rounded" style={{ background: C.photo }} />
                {bar("80%")}
              </span>
            ))}
          </span>
        </span>
      );
    case "craftsmanship:timeline":
      return (
        <span className="relative flex w-full flex-col gap-2 pl-1">
          {head("center")}
          <span className="absolute top-6 bottom-1 left-[0.6rem] w-px" style={{ background: C.line }} />
          {[1, 2, 3].map((n) => (
            <span key={n} className="relative flex items-center gap-2">
              <span className="grid h-4 w-4 place-items-center rounded-full border text-[7px]" style={{ borderColor: C.accent, color: C.accent, background: C.bg }}>
                {n}
              </span>
              <span className="flex flex-1 flex-col gap-1">
                {title("50%")}
                {bar("80%")}
              </span>
              <span className="block aspect-[4/3] w-[24%] rounded" style={{ background: C.photo }} />
            </span>
          ))}
        </span>
      );

    /* Highlights */
    case "highlights:strip":
    case "highlights:dark": {
      const dark = id === "dark";
      return (
        <span className="grid h-full w-full grid-cols-4 items-center gap-1.5 rounded-md px-2" style={{ background: dark ? C.dark : C.soft }}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex flex-col items-center gap-1 border-l first:border-l-0" style={{ borderColor: dark ? "#ffffff30" : C.line }}>
              <span className="block h-5 w-5 rounded-full border" style={{ borderColor: dark ? "#D9CDB8" : C.accent, background: dark ? "transparent" : C.panel }} />
              {bar("70%", dark ? "#FFFFFF" : C.ink, 3)}
              {bar("50%", dark ? "#ffffff60" : C.line, 2)}
            </span>
          ))}
        </span>
      );
    }
    case "highlights:cards":
      return (
        <span className="grid w-full grid-cols-4 gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex flex-col items-center gap-1 rounded-md border px-1 py-2" style={{ borderColor: C.line, background: C.panel }}>
              <span className="block h-5 w-5 rounded-full border" style={{ borderColor: C.accent }} />
              {bar("70%", C.ink, 3)}
              {bar("50%", C.line, 2)}
            </span>
          ))}
        </span>
      );
    case "highlights:inline":
      return (
        <span className="flex w-full items-center justify-center gap-3 rounded-md border-y py-2" style={{ borderColor: C.line, background: C.panel }}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex items-center gap-1">
              <span className="block h-2.5 w-2.5 rounded-full" style={{ background: C.accent }} />
              {bar("18px", C.ink, 3)}
            </span>
          ))}
        </span>
      );

    /* Testimonials */
    case "testimonials:cards":
      return (
        <span className="flex w-full flex-col items-center gap-2">
          {title("40%")}
          <span className="text-[8px] tracking-widest" style={{ color: C.accent }}>★★★★★</span>
          <span className="grid w-full grid-cols-3 gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex flex-col gap-1 rounded-md border p-1.5" style={{ borderColor: C.line, background: C.bg }}>
                <span className="text-[10px] leading-none font-bold" style={{ color: C.accent }}>&ldquo;</span>
                {bar("100%")}
                {bar("70%")}
              </span>
            ))}
          </span>
        </span>
      );
    case "testimonials:spotlight":
      return (
        <span className="grid h-full w-full grid-cols-[1.3fr_1fr] gap-1.5">
          <span className="flex flex-col justify-center gap-1.5 rounded-md p-2" style={{ background: C.dark }}>
            <span className="text-sm leading-none font-bold" style={{ color: "#D9CDB8" }}>&ldquo;</span>
            {title("90%", "#FFFFFF")}
            {title("70%", "#FFFFFF")}
          </span>
          <span className="flex flex-col gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex flex-1 flex-col justify-center gap-1 rounded border px-1.5" style={{ borderColor: C.line, background: C.bg }}>
                {bar("90%")}
                {bar("60%")}
              </span>
            ))}
          </span>
        </span>
      );
    case "testimonials:quote":
      return (
        <span className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-md" style={{ background: C.panel }}>
          <span className="text-lg leading-none font-bold" style={{ color: C.accent }}>&ldquo;</span>
          {title("80%")}
          {title("60%")}
          <span className="text-[8px] tracking-widest" style={{ color: C.accent }}>★★★★★</span>
        </span>
      );
    case "testimonials:list":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-2 gap-x-3 gap-y-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col gap-1 border-l-2 pl-1.5" style={{ borderColor: C.accent }}>
                {title("90%")}
                {bar("50%")}
              </span>
            ))}
          </span>
        </span>
      );

    /* Promo banner */
    case "cta_banner:dark":
      return (
        <span className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-md" style={{ background: C.dark }}>
          {bar("30px", "#D9CDB8", 3)}
          {title("60%", "#FFFFFF")}
          {btn(C.bg)}
        </span>
      );
    case "cta_banner:fullbleed":
      return (
        <span className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-md" style={{ background: `linear-gradient(rgba(30,28,25,.55), rgba(30,28,25,.55)), linear-gradient(135deg, ${C.photo2}, #7E6A50)` }}>
          {title("60%", "#FFFFFF")}
          {bar("45%", "#ffffffa0")}
          {btn(C.bg)}
        </span>
      );
    case "cta_banner:light":
      return (
        <span className="flex h-full w-full items-center gap-3 rounded-md p-3" style={{ background: C.soft }}>
          <span className="flex flex-1 flex-col gap-1.5">
            {bar("24px", C.accent, 3)}
            {title("80%")}
            {bar("60%")}
            {btn(C.ink)}
          </span>
          {photo("aspect-[4/3] w-[42%]")}
        </span>
      );
    case "cta_banner:compact":
      return (
        <span className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-3" style={{ background: C.dark }}>
          {title("55%", "#FFFFFF")}
          {btn(C.bg, 30)}
        </span>
      );

    /* Custom forging */
    case "custom_forging:boxed":
      return (
        <span className="flex h-full w-full items-center gap-3 rounded-md border p-3" style={{ borderColor: C.line, background: C.panel }}>
          <span className="flex flex-1 flex-col gap-1.5">
            {title("80%")}
            {bar("100%")}
            {bar("70%")}
            <span className="flex gap-1">
              {btn(C.ink)}
              <span className="block h-[9px] w-[26px] rounded-full border" style={{ borderColor: C.ink }} />
            </span>
          </span>
          {photo("aspect-[4/3] w-[38%]")}
        </span>
      );
    case "custom_forging:dark":
      return (
        <span className="flex h-full w-full flex-col justify-center gap-1.5 rounded-md p-3" style={{ background: "#3A3C37" }}>
          {title("60%", "#FFFFFF")}
          {bar("80%", "#ffffff60")}
          <span className="flex gap-1">
            {btn(C.bg)}
            <span className="block h-[9px] w-[26px] rounded-full border border-white/70" />
          </span>
        </span>
      );
    case "custom_forging:centered":
      return (
        <span className="flex h-full w-full flex-col items-center justify-center gap-1.5">
          {title("60%")}
          {bar("16px", C.accent, 2)}
          {bar("70%")}
          <span className="flex gap-1">
            {btn(C.ink)}
            <span className="block h-[9px] w-[26px] rounded-full border" style={{ borderColor: C.ink }} />
          </span>
        </span>
      );

    /* ── Newer designs ── */
    case "hero:arch":
      return (
        <span className="flex h-full w-full items-center gap-3 p-2">
          <span className="flex-1">{copy()}</span>
          <span className="block h-full w-[34%] rounded-t-full border-2 p-0.5" style={{ borderColor: C.accent }}>
            <span className="block h-full w-full rounded-t-full" style={{ background: C.photo2 }} />
          </span>
        </span>
      );
    case "hero:diagonal":
      return (
        <span className="relative flex h-full w-full items-center overflow-hidden rounded-md px-3" style={{ background: C.dark }}>
          <span className="absolute inset-y-0 right-0 w-[58%]" style={{ background: `linear-gradient(135deg, ${C.photo2}, #8D7A5E)`, clipPath: "polygon(22% 0,100% 0,100% 100%,0 100%)" }} />
          <span className="relative">{copy("#FFFFFF")}</span>
        </span>
      );
    case "hero:glass":
      return (
        <span className="grid h-full w-full place-items-center rounded-md" style={{ background: `linear-gradient(135deg, #8D7A5E, ${C.photo2} 50%, #6E5D46)` }}>
          <span className="rounded-md border border-white/60 px-4 py-2.5 backdrop-blur" style={{ background: "rgba(246,241,231,.72)" }}>
            {copy(C.ink, "center")}
          </span>
        </span>
      );
    case "collections:masonry":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-3 items-start gap-1.5">
            {[["4/5", "1/1"], ["1/1", "4/5"], ["3/4", "4/3"]].map((col, i) => (
              <span key={i} className="flex flex-col gap-1.5">
                {col.map((r, j) => (
                  <span key={j} className="block rounded-md" style={{ aspectRatio: r, background: (i + j) % 2 ? C.photo2 : C.photo }} />
                ))}
              </span>
            ))}
          </span>
        </span>
      );
    case "collections:numbered":
      return (
        <span className="flex w-full flex-col gap-1.5">
          {head()}
          <span className="grid grid-cols-2 gap-x-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <span key={n} className="flex items-center gap-1.5 border-t py-1.5" style={{ borderColor: C.line }}>
                <span className="font-serif text-[13px] leading-none" style={{ color: C.accent }}>
                  0{n}
                </span>
                {title("50%")}
                <span className="ml-auto block h-4 w-4 rounded-sm" style={{ background: n % 2 ? C.photo : C.photo2 }} />
              </span>
            ))}
          </span>
        </span>
      );
    case "collections:quad":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="mx-auto grid w-[72%] grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="grid aspect-square place-items-center rounded-md" style={{ background: `linear-gradient(rgba(46,43,39,.3), rgba(46,43,39,.3)), ${i % 2 ? C.photo2 : C.photo}` }}>
                {bar("40%", "#FFFFFF", 4)}
              </span>
            ))}
          </span>
        </span>
      );
    case "collections:arches":
      return (
        <span className="flex w-full flex-col gap-2">
          {head("center")}
          <span className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col items-center gap-1">
                <span className="block aspect-[3/4] w-full rounded-t-full" style={{ background: i % 2 ? C.photo2 : C.photo }} />
                {bar("70%", C.ink, 3)}
              </span>
            ))}
          </span>
        </span>
      );
    case "products:masonry":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-4 items-start gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col gap-1" style={{ marginTop: i % 2 ? 12 : 0 }}>
                <span className="block aspect-[4/5] rounded-md" style={{ background: i % 2 ? C.photo2 : C.photo }} />
                {bar("80%")}
              </span>
            ))}
          </span>
        </span>
      );
    case "products:duo":
      return (
        <span className="flex w-full flex-col gap-2">
          {head()}
          <span className="grid grid-cols-2 gap-2.5">
            {[0, 1].map((i) => (
              <span key={i} className="flex flex-col gap-1">
                <span className="block aspect-[5/4] rounded-md" style={{ background: i ? C.photo2 : C.photo }} />
                {title("70%")}
              </span>
            ))}
          </span>
        </span>
      );
    case "introduction:overlap":
      return (
        <span className="relative block h-full w-full">
          <span className="absolute inset-y-1 left-0 w-[68%] rounded-md" style={{ background: C.photo2 }} />
          <span className="absolute top-1/2 right-0 flex w-[44%] -translate-y-1/2 flex-col gap-1.5 rounded-md p-2.5 shadow-md" style={{ background: C.panel }}>
            {bar("24px", C.accent, 3)}
            {title("80%")}
            {bar("100%")}
            {bar("75%")}
          </span>
        </span>
      );
    case "craftsmanship:zigzag":
      return (
        <span className="flex w-full flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`flex items-center gap-2 ${i % 2 ? "flex-row-reverse" : ""}`}>
              <span className="block aspect-[4/3] w-[42%] rounded" style={{ background: i % 2 ? C.photo2 : C.photo }} />
              <span className="flex flex-1 flex-col gap-1">
                <span className="font-serif text-[11px] leading-none" style={{ color: C.line }}>
                  0{i + 1}
                </span>
                {title("60%")}
                {bar("85%")}
              </span>
            </span>
          ))}
        </span>
      );
    case "highlights:marquee":
      return (
        <span className="relative flex h-full w-full items-center overflow-hidden rounded-md" style={{ background: C.dark }}>
          <span className="flex shrink-0 items-center gap-2 pl-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span className="block h-2.5 w-2.5 rounded-full border" style={{ borderColor: "#D9CDB8" }} />
                {bar("30px", "#FFFFFF", 4)}
                <span className="text-[8px]" style={{ color: C.accent }}>
                  ✦
                </span>
              </span>
            ))}
          </span>
          <span className="absolute right-1.5 bottom-1 text-[9px]" style={{ color: "#D9CDB8" }}>
            ⟵
          </span>
        </span>
      );
    case "highlights:numbered":
      return (
        <span className="grid w-full grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className="flex items-start gap-1">
              <span className="font-serif text-lg leading-none" style={{ color: C.accent }}>
                0{n}
              </span>
              <span className="flex flex-1 flex-col gap-1 border-l pl-1" style={{ borderColor: C.line }}>
                {bar("90%", C.ink, 3)}
                {bar("60%", C.line, 2)}
              </span>
            </span>
          ))}
        </span>
      );
    case "testimonials:marquee":
      return (
        <span className="flex w-full flex-col items-center gap-2 overflow-hidden">
          {title("40%")}
          <span className="flex gap-1.5 self-start">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex w-[30%] shrink-0 flex-col gap-1 rounded-md border p-1.5" style={{ borderColor: C.line, background: C.panel }}>
                <span className="text-[7px] tracking-widest" style={{ color: C.accent }}>
                  ★★★★★
                </span>
                {bar("100%")}
                {bar("70%")}
              </span>
            ))}
          </span>
          <span className="text-[9px]" style={{ color: C.accent }}>
            ⟵ ⟵
          </span>
        </span>
      );
    case "testimonials:masonry":
      return (
        <span className="flex w-full flex-col gap-2">
          {head("center")}
          <span className="grid grid-cols-3 items-start gap-1.5">
            {[2, 4, 3].map((lines, i) => (
              <span key={i} className="flex flex-col gap-1 rounded-md border p-1.5" style={{ borderColor: C.line, background: i === 1 ? C.dark : C.panel }}>
                {Array.from({ length: lines }, (_, j) => (
                  <span key={j}>{bar(j === lines - 1 ? "60%" : "100%", i === 1 ? "#FFFFFF" : C.line, 3)}</span>
                ))}
              </span>
            ))}
          </span>
        </span>
      );
    case "cta_banner:diagonal":
      return (
        <span className="relative flex h-full w-full items-center overflow-hidden rounded-md px-3" style={{ background: C.dark }}>
          <span className="absolute inset-y-0 right-0 w-[55%]" style={{ background: `linear-gradient(135deg, ${C.photo2}, #8D7A5E)`, clipPath: "polygon(20% 0,100% 0,100% 100%,0 100%)" }} />
          <span className="relative flex flex-col gap-1.5">
            {title("70px", "#FFFFFF")}
            {bar("50px", "#ffffff60")}
            {btn(C.bg)}
          </span>
        </span>
      );
    case "cta_banner:ribbon":
      return (
        <span className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-md" style={{ background: "#7A5C3B" }}>
          {bar("30px", "#ffffffaa", 3)}
          {title("60%", "#FFFFFF")}
          {btn("#FFFFFF")}
        </span>
      );
    case "custom_forging:split":
      return (
        <span className="grid h-full w-full grid-cols-2 overflow-hidden rounded-md">
          <span style={{ background: C.photo2 }} />
          <span className="flex flex-col justify-center gap-1.5 p-2" style={{ background: "#3A3C37" }}>
            {title("80%", "#FFFFFF")}
            {bar("90%", "#ffffff60")}
            {btn(C.bg)}
          </span>
        </span>
      );
    case "custom_forging:steps":
      return (
        <span className="flex w-full flex-col items-center gap-2">
          {title("45%")}
          <span className="grid w-full grid-cols-3 gap-1.5">
            {[1, 2, 3].map((n) => (
              <span key={n} className="flex flex-col gap-1 rounded-md border p-1.5" style={{ borderColor: C.line, background: C.panel }}>
                <span className="grid h-3.5 w-3.5 place-items-center rounded-full text-[7px] text-white" style={{ background: C.dark }}>
                  {n}
                </span>
                {bar("80%", C.ink, 3)}
                {bar("60%")}
              </span>
            ))}
          </span>
          {btn(C.ink)}
        </span>
      );
  }
  return null;
}

/** The drawing for one design, framed as a small browser-like panel. */
export function DesignSketch({ group, id }: { group: DesignGroupKey; id: string }) {
  return (
    <span className="flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl p-3" style={{ background: C.bg }} aria-hidden>
      <Sketch group={group} id={id} />
    </span>
  );
}
