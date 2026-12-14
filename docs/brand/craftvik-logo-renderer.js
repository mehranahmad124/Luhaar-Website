// Craftvik logo renderer (runs in the site page so it can use the site's Cinzel font).
window.__logo = async function () {
  const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-cinzel").trim();
  await document.fonts.load(`600 40px ${fam}`, "CRAFTVIK");

  const ANVIL = "M12 36 C8 35 4 32 2 27 C6 29.5 9 30 12 30 H54 V35 C50 35.5 46 36.5 41 37.5 L38 46 H45 V51 H19 V46 H26 L23 37.5 C19 37 15 36.6 12 36 Z";
  const SPARK = (x, y, r) => `M${x} ${y - r} L${x + r * 0.32} ${y - r * 0.32} L${x + r} ${y} L${x + r * 0.32} ${y + r * 0.32} L${x} ${y + r} L${x - r * 0.32} ${y + r * 0.32} L${x - r} ${y} L${x - r * 0.32} ${y - r * 0.32} Z`;

  function mark(ctx, color, accent) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(ANVIL));
    // Hammer: head + handle, raised over the anvil face.
    ctx.save();
    ctx.translate(31, 17);
    ctx.rotate((-28 * Math.PI) / 180);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-9, -4, 18, 8, 1.2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-1.6, -21, 3.2, 18, 1.4);
    ctx.fill();
    ctx.restore();
    // Sparks where the hammer meets the iron.
    ctx.fillStyle = accent;
    ctx.fill(new Path2D(SPARK(44, 22, 3.2)));
    ctx.fill(new Path2D(SPARK(50, 15, 2.2)));
    ctx.fill(new Path2D(SPARK(19, 22, 2.4)));
  }

  function lockup(markColor, sparkColor, textColor, scale) {
    const c = document.createElement("canvas");
    const ctx0 = c.getContext("2d");
    ctx0.font = `600 40px ${fam}`;
    ctx0.letterSpacing = "6px";
    const tw = ctx0.measureText("CRAFTVIK").width;
    const W = 64 + 18 + tw + 4, H = 64;
    c.width = Math.ceil(W * scale);
    c.height = Math.ceil(H * scale);
    const ctx = c.getContext("2d");
    ctx.scale(scale, scale);
    mark(ctx, markColor, sparkColor);
    ctx.font = `600 40px ${fam}`;
    ctx.letterSpacing = "6px";
    ctx.fillStyle = textColor;
    ctx.textBaseline = "alphabetic";
    ctx.fillText("CRAFTVIK", 82, 47);
    return c;
  }

  function icon(size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    const s = size / 64;
    ctx.scale(s, s);
    ctx.fillStyle = "#20221f";
    ctx.beginPath();
    ctx.roundRect(0, 0, 64, 64, 12);
    ctx.fill();
    ctx.translate(6, 4);
    ctx.scale(52 / 64, 52 / 64);
    ctx.translate(0, 6);
    mark(ctx, "#ddd3c1", "#c79a5e");
    return c;
  }

  return {
    dark: lockup("#94734d", "#b98a52", "#20221f", 4),
    light: lockup("#ddd3c1", "#c79a5e", "#fcfaf6", 4),
    icon: icon(512),
  };
};
