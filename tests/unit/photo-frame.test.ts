import { describe, expect, it } from "vitest";
import { edgeColour, frameLayout } from "@/lib/photo-frame";

describe("photo frame", () => {
  it("pads a square photo on top and bottom into 4:5", () => {
    expect(frameLayout(1024, 1024)).toEqual({ width: 1024, height: 1280, x: 0, y: 128, drawWidth: 1024, drawHeight: 1024 });
  });
  it("pads a tall photo on the sides", () => {
    const l = frameLayout(800, 1600);
    expect(l.width / l.height).toBeCloseTo(0.8);
    expect(l.y).toBe(0);
    expect(l.x).toBe(240);
  });
  it("leaves a 4:5 photo alone and scales big photos down", () => {
    expect(frameLayout(1024, 1280)).toMatchObject({ width: 1024, height: 1280, x: 0, y: 0 });
    const big = frameLayout(4000, 4000);
    expect(big.height).toBe(2000);
    expect(big.width).toBe(1600);
    expect(big.drawWidth).toBe(1600);
  });
  it("finds the background colour from the edges", () => {
    const data = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    expect(edgeColour(data, 4, 4)).toBe("#ffffff");
  });
});
