"use client";

/* eslint-disable @next/next/no-img-element -- admin thumbnail */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, Loader2, RefreshCw, Send, Sparkles, Undo2 } from "lucide-react";
import { buildDesignsRequest, buildOneOffPrompt, chatgptOpenUrl, isGptUrl, parseChatgptAnswer, photoDesigns, type ChatgptAnswer, type ChatgptHelperSettings, type InstructionContext } from "@/lib/chatgpt-helper";
import { cloudinaryTransform, isCloudinaryPath, mediaUrl } from "@/lib/media";
import { Card } from "@/components/admin/ui";
import { thumbUrl } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";

type Img = { id: string; path: string; alt_text: string };

const MAX_SIDE = 2048;

/** The product photo as a PNG (the only image type browsers can put on the clipboard). */
async function photoAsPng(path: string): Promise<Blob> {
  const url = isCloudinaryPath(path) ? cloudinaryTransform(path, `c_limit,w_${MAX_SIDE},h_${MAX_SIDE},f_png`) : mediaUrl(path);
  const res = await fetch(url, { mode: "cors" });
  if (!res.ok) throw new Error(`Could not load the photo (${res.status})`);
  const blob = await res.blob();
  if (blob.type === "image/png") return blob;
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not convert the photo"))), "image/png"));
}

function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

const isEditable = (el: EventTarget | null) => el instanceof HTMLElement && Boolean(el.closest("input, textarea, select, [contenteditable='true']"));

/**
 * Product editor panel: send the main photo to the admin's ChatGPT project, then paste ChatGPT's
 * details (fills the form) and its new photo (uploads to the media library) anywhere on the page.
 */
export function ChatgptHelperPanel({
  mainImage,
  settings,
  context,
  canEditSettings,
  onAnswer,
  onImage,
  onUndo,
  canUndo,
}: {
  mainImage: Img | null;
  settings: ChatgptHelperSettings;
  context: InstructionContext;
  canEditSettings: boolean;
  onAnswer: (answer: ChatgptAnswer) => void;
  onImage: (file: File) => Promise<void>;
  onUndo: () => void;
  canUndo: boolean;
}) {
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [step, setStep] = useState(0);
  const hasGpt = isGptUrl(settings.gpt_url);
  const designCount = photoDesigns(settings).length;

  // Keep the latest callbacks for the page-wide paste listener without re-binding it.
  const handlers = useRef({ onAnswer, onImage });
  handlers.current = { onAnswer, onImage };

  const takeImage = async (file: File) => {
    setUploading(true);
    try {
      await handlers.current.onImage(file);
      setStep((s) => Math.max(s, 3));
    } finally {
      setUploading(false);
    }
  };
  const takeText = (text: string, quiet: boolean): boolean => {
    const r = parseChatgptAnswer(text);
    if (!r.ok) {
      if (!quiet) toast.error(r.error);
      return false;
    }
    handlers.current.onAnswer(r.answer);
    setStep((s) => Math.max(s, 2));
    return true;
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const data = e.clipboardData;
      if (!data) return;
      const file = Array.from(data.files).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        void takeImage(file);
        return;
      }
      const text = data.getData("text/plain");
      // In a text field, only intercept a genuine ChatGPT answer; ordinary pastes are left alone.
      const editable = isEditable(e.target);
      if (!text.includes("{") && editable) return;
      if (takeText(text, editable)) e.preventDefault();
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);

  const send = () => {
    if (!mainImage) {
      toast.error("Upload a product photo first.");
      return;
    }
    setSending(true);
    const png = photoAsPng(mainImage.path);
    // Both calls must start inside the click: browsers only allow clipboard writes and new tabs from a user action.
    const copied =
      typeof ClipboardItem !== "undefined" && navigator.clipboard?.write
        ? navigator.clipboard.write([new ClipboardItem({ "image/png": png })])
        : Promise.reject(new Error("unsupported"));
    window.open(chatgptOpenUrl(settings), "craftvik-chatgpt");
    copied
      .then(() => {
        setStep(1);
        toast.success(hasGpt ? "Photo copied. In ChatGPT press Ctrl+V, then Enter." : "Photo copied. In ChatGPT press Ctrl+V, then come back for the instructions.");
      })
      .catch(async () => {
        // Clipboard images are not supported here (e.g. Firefox): download the photo to drag into ChatGPT instead.
        try {
          downloadBlob(await png, `${mainImage.alt_text || "product"}.png`.replace(/[^\w.-]+/g, "-"));
          setStep(1);
          toast.info("Your browser cannot copy images, so the photo was downloaded. Drag it into ChatGPT and press Enter.");
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not prepare the photo");
        }
      })
      .finally(() => setSending(false));
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildOneOffPrompt(settings, context));
      toast.success("Instructions copied. Paste them into ChatGPT with the photo and press Enter.");
    } catch {
      toast.error("Could not copy the instructions.");
    }
  };

  const copyDesignsRequest = async () => {
    try {
      await navigator.clipboard.writeText(buildDesignsRequest(settings));
      toast.success("Copied. In the same ChatGPT chat press Ctrl+V, then Enter.");
    } catch {
      toast.error("Could not copy the message.");
    }
  };

  const pasteButton = async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type) {
          const blob = await item.getType(type);
          await takeImage(new File([blob], "chatgpt.png", { type }));
          return;
        }
      }
      for (const item of items) {
        if (item.types.includes("text/plain")) {
          takeText(await (await item.getType("text/plain")).text(), false);
          return;
        }
      }
      toast.error("Nothing to paste. Copy the details or the photo in ChatGPT first.");
    } catch {
      toast.error("The browser blocked reading the clipboard. Press Ctrl+V on this page instead.");
    }
  };

  const steps = [
    { title: "Send the photo", text: "Copies the main photo and opens ChatGPT." },
    { title: "In ChatGPT", text: hasGpt ? "Press Ctrl+V, then Enter." : "Press Ctrl+V, add the instructions, press Enter." },
    { title: "Paste the details", text: "Click Copy code on ChatGPT's details box, come back, press Ctrl+V." },
    designCount > 1
      ? { title: "Pick a photo", text: `ChatGPT makes ${designCount} designs. Click Copy image on the one you like, come back, press Ctrl+V.` }
      : { title: "Paste the photo", text: "Click Copy image on ChatGPT's photo, come back, press Ctrl+V." },
  ];

  return (
    <Card
      title="ChatGPT helper"
      description="Make a professional photo and fill in the details with your ChatGPT account. Check everything before saving."
      actions={<Sparkles className="h-5 w-5 text-admin-brand" aria-hidden />}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {mainImage ? (
          <img src={thumbUrl(mainImage)} alt="" className="h-20 w-20 shrink-0 rounded object-cover" />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded border border-dashed border-admin-border text-center text-[11px] text-admin-muted">No photo yet</div>
        )}
        <div className="min-w-0 flex-1 space-y-3">
          <ol className="grid gap-2 sm:grid-cols-2">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-2 text-sm">
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${i < step ? "bg-admin-brand text-white" : "bg-admin-hover text-admin-muted"}`}>{i < step ? "✓" : i + 1}</span>
                <span>
                  <strong className="font-medium">{s.title}.</strong> <span className="text-admin-muted">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="admin-btn-primary" onClick={send} disabled={sending || !mainImage}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />} Send to ChatGPT
            </button>
            {!hasGpt && (
              <button type="button" className="admin-btn-secondary" onClick={() => void copyPrompt()}>
                Copy instructions
              </button>
            )}
            <button type="button" className="admin-btn-secondary" onClick={() => void pasteButton()} disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ClipboardPaste className="h-4 w-4" aria-hidden />} {uploading ? "Adding photo…" : "Paste from ChatGPT"}
            </button>
            <button
              type="button"
              className="admin-btn-ghost"
              onClick={() => void copyDesignsRequest()}
              title="If ChatGPT's photos are wrong (one collage, people, or other styles), paste this into the same chat"
            >
              <RefreshCw className="h-4 w-4" aria-hidden /> {designCount > 1 ? "Ask for designs again" : "Ask for photo again"}
            </button>
            {canUndo && (
              <button type="button" className="admin-btn-ghost" onClick={onUndo}>
                <Undo2 className="h-4 w-4" aria-hidden /> Undo fill
              </button>
            )}
          </div>
          <p className="admin-help">
            Photos not right (one collage, people, wrong styles)? Click <strong>{designCount > 1 ? "Ask for designs again" : "Ask for photo again"}</strong>, paste it in the same ChatGPT chat and press Enter.
          </p>
          {!hasGpt && (
            <p className="admin-help">
              Tip: set up a ChatGPT project once and you will only need Ctrl+V and Enter in ChatGPT.{" "}
              {canEditSettings ? (
                <Link href="/admin/settings#chatgpt" className="underline">
                  Set it up
                </Link>
              ) : (
                "Ask an administrator to set it up in Website settings → ChatGPT helper."
              )}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
