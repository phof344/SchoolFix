import { describe, expect, it } from "vitest";
import { cameraErrorMessage, canUseLiveCamera } from "./camera";

describe("canUseLiveCamera", () => {
  it("requires getUserMedia and a secure context", () => {
    const mediaDevices = {
      getUserMedia: () => Promise.resolve({} as MediaStream),
    } as MediaDevices;

    expect(canUseLiveCamera(mediaDevices, true)).toBe(true);
    expect(canUseLiveCamera(mediaDevices, false)).toBe(false);
    expect(canUseLiveCamera(undefined, true)).toBe(false);
  });
});

describe("cameraErrorMessage", () => {
  it("explains permission and availability failures", () => {
    expect(cameraErrorMessage({ name: "NotAllowedError" })).toContain("permission was denied");
    expect(cameraErrorMessage({ name: "NotFoundError" })).toContain("No camera was found");
    expect(cameraErrorMessage({ name: "NotReadableError" })).toContain("already in use");
  });

  it("explains browser and connection failures", () => {
    expect(cameraErrorMessage({ name: "SecurityError" })).toContain("blocked camera access");
    expect(cameraErrorMessage({ name: "NotSupportedError" })).toContain("does not support");
    expect(cameraErrorMessage({ name: "AbortError" })).toContain("stopped unexpectedly");
  });

  it("falls back to a generic message for unknown failures", () => {
    expect(cameraErrorMessage(null)).toContain("Could not start the camera");
    expect(cameraErrorMessage({ name: "OverconstrainedError" })).toContain(
      "Could not start the camera"
    );
  });
});
