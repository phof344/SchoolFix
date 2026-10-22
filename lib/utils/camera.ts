export function canUseLiveCamera(
  mediaDevices: Pick<MediaDevices, "getUserMedia"> | undefined,
  isSecureContext: boolean
): boolean {
  return typeof mediaDevices?.getUserMedia === "function" && isSecureContext;
}

export function cameraErrorMessage(error: unknown): string {
  const name =
    typeof error === "object" && error !== null && "name" in error
      ? String((error as { name: unknown }).name)
      : "";

  switch (name) {
    case "NotAllowedError":
      return "Camera permission was denied. Allow camera access in your browser settings, or use your device camera instead.";
    case "NotFoundError":
      return "No camera was found on this device. Use your device camera or upload a photo instead.";
    case "NotReadableError":
      return "The camera is already in use by another app. Close it and try again, or use your device camera instead.";
    case "SecurityError":
      return "The browser blocked camera access. Check your site permissions, or use your device camera instead.";
    case "NotSupportedError":
      return "This browser does not support the live camera. Use your device camera or upload a photo instead.";
    case "AbortError":
      return "The camera stopped unexpectedly. Try again, or use your device camera instead.";
    default:
      return "Could not start the camera. Use your device camera or upload a photo instead.";
  }
}
