"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { ImagePlus, X } from "lucide-react";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { shrinkImage } from "@/src/lib/shrink-image";
import { submitReport, uploadReportScreenshot } from "@/src/lib/api";
import { Modal } from "@/src/components/ui/Modal";
import { Button } from "@/src/components/ui/Button";
import { Textarea } from "@/src/components/ui/Field";
import { fieldLabel } from "@/src/components/ui/Input";

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
}

const priorities = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
] as const;

export function ReportModal({ open, onClose }: ReportModalProps) {
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setError("");
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const handleSubmit = async () => {
    if (!message.trim()) {
      setError("Tell us what went wrong");
      return;
    }
    setLoading(true);
    setError("");
    try {
      let screenshotUrl: string | null = null;
      if (file) {
        screenshotUrl = await uploadReportScreenshot(await shrinkImage(file));
      }
      await submitReport({
        message: message.trim(),
        screenshot_url: screenshotUrl,
        page_url: window.location.href,
        priority,
      });
      setSuccess(true);
      setTimeout(() => onClose(), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your report was not sent. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Report a problem"
      description={
        success ? undefined : "Tell us what went wrong and we will look into it."
      }
      footer={
        success ? undefined : (
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={handleSubmit}
              disabled={loading || !message.trim()}
              loading={loading}
            >
              {loading ? "Sending" : "Send report"}
            </Button>
          </div>
        )
      }
    >
      {success ? (
        <div role="status" className="flex flex-col items-center py-8 text-center">
          <span className="pop flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success"><DrawnCheck className="h-8 w-8" /></span>
          <p className="enter mt-4 font-serif text-2xl font-semibold text-fg">Thank you</p>
          <p className="enter mt-1 text-[15px] text-muted">We review every report.</p>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <Textarea
              label="Describe the problem"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What happened? What did you expect?"
              rows={4}
              maxLength={2000}
            />
            {message.length > 1500 && <p className="tabular mt-1.5 text-right text-[13px] text-muted">{message.length} of 2000</p>}
          </div>

          <fieldset>
            <legend className={fieldLabel}>How serious is it?</legend>
            <div className="flex flex-wrap gap-2">
              {priorities.map((p) => {
                const selected = priority === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPriority(p.value)}
                    className={`h-10 rounded-full px-4 text-sm font-semibold transition duration-200 active:scale-95 ${selected ? "bg-picked text-picked-fg" : "bg-surface-3 text-muted hover:text-fg"}`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="report-screenshot" className={fieldLabel}>
              Screenshot (optional)
            </label>
            {preview ? (
              <div className="pop relative overflow-hidden rounded-xl bg-surface-3">
                <img
                  src={preview}
                  alt="Screenshot preview"
                  className="w-full h-40 object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove screenshot"
                  onClick={() => {
                    if (preview) URL.revokeObjectURL(preview);
                    setFile(null);
                    setPreview(null);
                  }}
                  className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-fg shadow-md transition-colors hover:bg-danger hover:text-danger-fg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full rounded-xl border-2 border-dashed p-6 text-center transition-colors duration-300 ${
                  dragOver
                    ? "border-accent bg-accent-soft"
                    : "border-line-strong hover:border-accent hover:bg-accent-soft"
                }`}
              >
                <ImagePlus aria-hidden="true" className={`mx-auto mb-2 h-6 w-6 text-muted transition-transform duration-300 ease-swing ${dragOver ? "scale-125" : ""}`} />
                <span className="text-sm text-muted">Drop a picture or <span className="font-semibold text-link">choose one</span></span>
              </button>
            )}
            <input
              ref={fileInputRef}
              id="report-screenshot"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="enter rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            >
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
