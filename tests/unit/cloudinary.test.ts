import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseCloudinaryUrl, signParams, verifyUploadSignature } from "@/lib/server/cloudinary";
import { cloudinaryTransform, isCloudinaryPath, mediaThumbUrl, mediaUrl } from "@/lib/media";

describe("Cloudinary config", () => {
  it("parses CLOUDINARY_URL", () => {
    expect(parseCloudinaryUrl("cloudinary://123456:abc-DEF_9@my-cloud")).toEqual({ apiKey: "123456", apiSecret: "abc-DEF_9", cloudName: "my-cloud" });
    expect(parseCloudinaryUrl("")).toBeNull();
    expect(parseCloudinaryUrl("https://example.com")).toBeNull();
  });
});

describe("Cloudinary signing", () => {
  it("matches Cloudinary's documented algorithm (sorted params + secret, SHA-1)", () => {
    // Example from Cloudinary's "Generating authentication signatures" guide.
    const expected = createHash("sha1").update("eager=w_400,h_300,c_pad|w_260,h_200,c_crop&public_id=sample_image&timestamp=1315060510abcd").digest("hex");
    expect(signParams({ timestamp: 1315060510, public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, "abcd")).toBe(expected);
  });

  it("ignores empty values", () => {
    expect(signParams({ a: "1", b: "", c: undefined }, "s")).toBe(signParams({ a: "1" }, "s"));
  });

  it("verifies upload response signatures", () => {
    const sig = signParams({ public_id: "forged-lore/abc", version: 17 }, "secret");
    expect(verifyUploadSignature("forged-lore/abc", 17, sig, "secret")).toBe(true);
    expect(verifyUploadSignature("forged-lore/other", 17, sig, "secret")).toBe(false);
  });
});

describe("media URLs", () => {
  const url = "https://res.cloudinary.com/my-cloud/image/upload/v17/forged-lore/abc.jpg";
  it("passes Cloudinary URLs through and builds thumbnails", () => {
    expect(isCloudinaryPath(url)).toBe(true);
    expect(mediaUrl(url)).toBe(url);
    expect(mediaThumbUrl(url)).toBe("https://res.cloudinary.com/my-cloud/image/upload/c_limit,w_480,f_auto,q_auto/v17/forged-lore/abc.jpg");
    expect(cloudinaryTransform(url, "fl_attachment")).toContain("/image/upload/fl_attachment/v17/");
  });
  it("keeps Supabase paths working", () => {
    expect(isCloudinaryPath("2026-12/x.webp")).toBe(false);
    expect(mediaThumbUrl("2026-12/x.webp")).toMatch(/\/storage\/v1\/object\/public\/media\/2026-12\/x-thumb\.webp$/);
    expect(isCloudinaryPath("https://evil.example/image/upload/x.jpg")).toBe(false);
  });
});

describe("Cloudinary URL as pasted", () => {
  it("accepts the dashboard line with prefix and quotes", () => {
    const want = { apiKey: "123", apiSecret: "s3cr3t", cloudName: "demo" };
    expect(parseCloudinaryUrl("CLOUDINARY_URL=cloudinary://123:s3cr3t@demo")).toEqual(want);
    expect(parseCloudinaryUrl(' "cloudinary://123:s3cr3t@demo" ')).toEqual(want);
    expect(parseCloudinaryUrl("cloudinary://<your_api_key>:<your_api_secret>@demo")).toBeNull();
  });
});
