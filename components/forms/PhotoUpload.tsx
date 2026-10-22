"use client";

import { useEffect, useState, useRef } from "react";
import { Camera, Upload, X, Loader2 } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { CameraCaptureModal } from "@/components/forms/CameraCaptureModal";
import { canUseLiveCamera } from "@/lib/utils/camera";
import { compressImage, formatBytes } from "@/lib/utils/compressImage";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
// Originals can be large phone photos; they are shrunk before upload.
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export interface SelectedPhoto {
  blob: Blob;
  extension: string;
}

interface PhotoUploadProps {
  /**
   * Called with the optimized image, or null when it is removed. The parent
   * uploads it on submit, so an abandoned form never leaves orphaned files.
   */
  onPhotoReady: (photo: SelectedPhoto | null) => void;
  onProcessingChange?: (processing: boolean) => void;
  onRemove?: () => void;
}

export function PhotoUpload({ onPhotoReady, onProcessingChange, onRemove }: PhotoUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [savings, setSavings] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  // Each pick gets an id so a slow earlier compression can't overwrite a newer photo.
  const pickRef = useRef(0);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const showPreview = (blob: Blob) => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = URL.createObjectURL(blob);
    setPreview(objectUrlRef.current);
  };

  const validateFile = (file: File): boolean => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG, and WebP files are allowed");
      return false;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError(`Photo must be smaller than ${formatBytes(MAX_INPUT_BYTES)}`);
      return false;
    }
    setError(null);
    return true;
  };

  const fail = (message: string) => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    setPreview(null);
    setSavings(null);
    setProcessing(false);
    onProcessingChange?.(false);
    onPhotoReady(null);
    setError(message);
  };

  const handleFileChange = async (file: File) => {
    if (!validateFile(file)) {
      return;
    }
    const pick = ++pickRef.current;
    setSavings(null);
    setProcessing(true);
    onProcessingChange?.(true);

    let body: Blob = file;
    let extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    try {
      const compressed = await compressImage(file, { maxDimension: 1600, quality: 0.8 });
      // Always prefer the re-encoded copy, even if it is not smaller: it has no
      // metadata, so a phone's GPS location never reaches storage.
      body = compressed.blob;
      extension = compressed.extension;
      setSavings(`${formatBytes(file.size)} → ${formatBytes(compressed.blob.size)}`);
    } catch {
      // Compression unsupported or failed: fall back to the original file.
    }
    if (pick !== pickRef.current) return;

    if (body.size > MAX_UPLOAD_BYTES) {
      fail(`Photo is still larger than ${formatBytes(MAX_UPLOAD_BYTES)} after compressing. Try a different photo.`);
      return;
    }

    showPreview(body);
    setProcessing(false);
    onProcessingChange?.(false);
    onPhotoReady({ blob: body, extension: extension === "jpg" ? "jpeg" : extension });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (processing) return;
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileChange(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      handleFileChange(file);
    }
  };

  const openCamera = () => {
    if (processing) return;
    const mediaDevices = navigator.mediaDevices as MediaDevices | undefined;
    if (canUseLiveCamera(mediaDevices, window.isSecureContext)) {
      setCameraOpen(true);
      return;
    }
    cameraInputRef.current?.click();
  };

  const useDeviceCamera = () => {
    setCameraOpen(false);
    cameraInputRef.current?.click();
  };

  const onCameraCapture = (file: File) => {
    setCameraOpen(false);
    void handleFileChange(file);
  };

  const uploadFromCamera = () => {
    setCameraOpen(false);
    fileInputRef.current?.click();
  };

  const openUpload = () => {
    if (!processing) fileInputRef.current?.click();
  };

  const handleRemove = () => {
    pickRef.current++;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    setPreview(null);
    setSavings(null);
    if (processing) {
      setProcessing(false);
      onProcessingChange?.(false);
    }
    setError(null);
    onPhotoReady(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (cameraInputRef.current) {
      cameraInputRef.current.value = "";
    }
    onRemove?.();
  };

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        aria-label={preview ? "Change photo" : "Upload a photo"}
        className={`relative flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 transition hover:border-primary-500 focus-ring dark:border-gray-700 ${
          preview ? "border-solid" : ""
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={openUpload}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openUpload();
          }
        }}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleInputChange}
        />
        <input
          type="file"
          ref={cameraInputRef}
          className="hidden"
          accept="image/*"
          capture="environment"
          onChange={handleInputChange}
        />

        {preview ? (
          <>
            <div className="relative h-full w-full">
              <Image
                src={preview}
                alt="Preview"
                fill
                sizes="(max-width: 640px) 100vw, 640px"
                className="rounded-lg object-contain p-2"
              />
            </div>
            {processing && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-white/70 dark:bg-gray-900/70">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600 dark:text-primary-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-200" role="status">
                  Optimizing photo...
                </p>
              </div>
            )}
            <button
              type="button"
              aria-label="Remove photo"
              onClick={(e) => {
                e.stopPropagation();
                handleRemove();
              }}
              className="absolute right-2 top-2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-red-600 p-2 text-white transition hover:bg-red-700 active:scale-95 focus-ring dark:bg-red-500 dark:hover:bg-red-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center text-center">
            {processing ? (
              <>
                <Loader2 className="h-10 w-10 animate-spin text-primary-600 dark:text-primary-400" />
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400" role="status">
                  Optimizing photo...
                </p>
              </>
            ) : (
              <>
                <Upload className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Add a photo of the issue
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Drag and drop or click to upload. JPG, PNG, or WebP; large photos
                  are shrunk automatically.
                </p>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={preview ? "secondary" : "primary"}
          onClick={openCamera}
          disabled={processing}
        >
          <Camera className="mr-2 h-4 w-4" aria-hidden="true" />
          {preview ? "Retake photo" : "Take photo"}
        </Button>
        <Button type="button" variant="secondary" onClick={openUpload} disabled={processing}>
          <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
          {preview ? "Choose another" : "Upload photo"}
        </Button>
      </div>

      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={onCameraCapture}
        onUseDeviceCamera={useDeviceCamera}
        onUpload={uploadFromCamera}
      />

      {savings && !error && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Photo optimized: {savings}. Location data removed. Uploaded when you submit.
        </p>
      )}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
