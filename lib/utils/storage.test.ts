import { describe, expect, it } from "vitest";
import { storagePathFromPublicUrl } from "./storage";

describe("storagePathFromPublicUrl", () => {
  it("extracts the object path from a public ticket photo URL", () => {
    expect(
      storagePathFromPublicUrl(
        "https://example.supabase.co/storage/v1/object/public/ticket-photos/user-1/photo.jpg"
      )
    ).toBe("user-1/photo.jpg");
  });

  it("decodes escaped path segments", () => {
    expect(
      storagePathFromPublicUrl(
        "https://example.supabase.co/storage/v1/object/public/ticket-photos/user%201/photo%20one.jpg"
      )
    ).toBe("user 1/photo one.jpg");
  });

  it("returns null for empty, invalid or unrelated URLs", () => {
    expect(storagePathFromPublicUrl(null)).toBeNull();
    expect(storagePathFromPublicUrl("not a url")).toBeNull();
    expect(
      storagePathFromPublicUrl(
        "https://example.supabase.co/storage/v1/object/public/other-bucket/photo.jpg"
      )
    ).toBeNull();
  });
});
