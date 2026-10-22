"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { cameraErrorMessage } from "@/lib/utils/camera";

type FacingMode = "environment" | "user";
type CapturedPhoto = { blob: Blob; url: string };

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
  onUseDeviceCamera: () => void;
  onUpload: () => void;
}

export function CameraCaptureModal({
  isOpen,
  onClose,
  onCapture,
  onUseDeviceCamera,
  onUpload,
}: CameraCaptureModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [streamActive, setStreamActive] = useState(false);
  const [captured, setCaptured] = useState<CapturedPhoto | null>(null);
  const [facingMode, setFacingMode] = useState<FacingMode>("environment");
  const [videoDeviceCount, setVideoDeviceCount] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const capturedUrlRef = useRef<string | null>(null);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    requestRef.current += 1;
    stopStream();
    setStreamActive(false);
  }, [stopStream]);

  const clearCaptured = useCallback(() => {
    if (capturedUrlRef.current) {
      URL.revokeObjectURL(capturedUrlRef.current);
      capturedUrlRef.current = null;
    }
    setCaptured(null);
  }, []);

  const startCamera = useCallback(
    async (mode: FacingMode) => {
      const requestId = ++requestRef.current;
      stopStream();
      setError(null);
      setStarting(true);
      setStreamActive(false);
      setVideoDeviceCount(0);

      if (!navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setError(
          "Live camera is not available in this browser. Use your device camera or upload a photo instead."
        );
        return;
      }

      if (!window.isSecureContext) {
        setStarting(false);
        setError(
          "The live camera needs a secure HTTPS connection. Use your device camera or upload a photo instead."
        );
        return;
      }

      let media: MediaStream | null = null;
      try {
        media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false,
        });
      } catch (cause) {
        if (requestId !== requestRef.current) return;

        const name =
          typeof cause === "object" && cause !== null && "name" in cause
            ? String((cause as { name: unknown }).name)
            : "";

        if (name === "OverconstrainedError") {
          try {
            media = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          } catch (fallbackCause) {
            if (requestId === requestRef.current) {
              setError(cameraErrorMessage(fallbackCause));
              setStarting(false);
            }
            return;
          }
        } else {
          setError(cameraErrorMessage(cause));
          setStarting(false);
          return;
        }
      }

      if (!media) {
        setError("Could not start the camera. Use your device camera or upload a photo instead.");
        setStarting(false);
        return;
      }

      if (requestId !== requestRef.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }

      if (document.visibilityState === "hidden") {
        media.getTracks().forEach((track) => track.stop());
        setStarting(false);
        setError("The camera paused while the app was in the background. Tap Try again to resume.");
        return;
      }

      streamRef.current = media;
      setStreamActive(true);
      setStarting(false);

      media.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (requestId !== requestRef.current) return;
        stopCamera();
        setError("The camera stopped. Try again, or use your device camera instead.");
      });

      if (videoRef.current) {
        videoRef.current.srcObject = media;
        void videoRef.current.play().catch(() => undefined);
      }

      const devices =
        typeof navigator.mediaDevices.enumerateDevices === "function"
          ? await navigator.mediaDevices.enumerateDevices().catch(() => [])
          : [];
      if (requestId === requestRef.current) {
        setVideoDeviceCount(devices.filter((device) => device.kind === "videoinput").length);
      }
    },
    [stopCamera, stopStream]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      clearCaptured();
      setError(null);
      setStarting(false);
      setCapturing(false);
      setVideoDeviceCount(0);
      setFacingMode("environment");
      return;
    }

    clearCaptured();
    setError(null);
    setFacingMode("environment");
    void startCamera("environment");

    return () => {
      stopCamera();
    };
  }, [isOpen, clearCaptured, startCamera, stopCamera]);

  useEffect(() => {
    return () => {
      if (capturedUrlRef.current) {
        URL.revokeObjectURL(capturedUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "hidden" || !streamRef.current) return;
      stopCamera();
      setError("The camera paused while the app was in the background. Tap Try again to resume.");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [stopCamera]);

  const attachVideo = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node && streamRef.current) {
      node.srcObject = streamRef.current;
      void node.play().catch(() => undefined);
    }
  }, []);

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video || capturing || !streamActive) return;

    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) {
      stopCamera();
      setError("The camera is still starting. Wait a moment and try again.");
      return;
    }

    setCapturing(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        stopCamera();
        setError("Could not capture the photo. Use your device camera or upload a photo instead.");
        return;
      }

      context.drawImage(video, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });

      if (!blob) {
        stopCamera();
        setError("Could not capture the photo. Use your device camera or upload a photo instead.");
        return;
      }

      stopCamera();
      clearCaptured();
      const url = URL.createObjectURL(blob);
      capturedUrlRef.current = url;
      setCaptured({ blob, url });
    } catch {
      stopCamera();
      setError("Could not capture the photo. Use your device camera or upload a photo instead.");
    } finally {
      setCapturing(false);
    }
  };

  const retake = () => {
    clearCaptured();
    setError(null);
    void startCamera(facingMode);
  };

  const switchCamera = () => {
    const next: FacingMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    void startCamera(next);
  };

  const usePhoto = () => {
    if (!captured) return;
    onCapture(
      new File([captured.blob], `camera-${Date.now()}.jpg`, {
        type: "image/jpeg",
        lastModified: Date.now(),
      })
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Take photo">
      {error ? (
        <div className="space-y-4">
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            {error}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => void startCamera(facingMode)}>
              Try again
            </Button>
            <Button type="button" variant="secondary" onClick={onUseDeviceCamera}>
              Device camera
            </Button>
            <Button type="button" onClick={onUpload}>Upload photo</Button>
          </div>
        </div>
      ) : captured ? (
        <div className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black">
            <Image
              src={captured.url}
              alt="Captured photo preview"
              fill
              unoptimized
              className="object-contain"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={retake} disabled={capturing}>
              Retake
            </Button>
            <Button type="button" onClick={usePhoto} disabled={capturing}>
              Use photo
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black"
            aria-busy={starting}
          >
            <video
              ref={attachVideo}
              autoPlay
              muted
              playsInline
              aria-label="Camera preview"
              className={`h-full w-full object-contain ${
                facingMode === "user" ? "-scale-x-100" : ""
              }`}
            />
            {starting && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60">
                <LoadingSpinner size="lg" />
                <p className="mt-2 text-sm font-medium text-white" role="status">
                  Starting camera...
                </p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {videoDeviceCount > 1 && (
              <Button type="button" variant="secondary" onClick={switchCamera} disabled={starting}>
                Switch camera
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={onUseDeviceCamera}>
              Device camera
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={capturePhoto}
              loading={capturing}
              disabled={starting || !streamActive}
            >
              Capture
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
