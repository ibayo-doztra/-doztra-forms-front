import { useMemo, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";

interface FormQRCodeProps {
  formId: string;
  formTitle?: string;
}

function slugify(s: string) {
  return (
    (s || "formulaire")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "formulaire"
  );
}

export function FormQRCode({ formId, formTitle }: FormQRCodeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  const url = useMemo(() => {
    if (typeof window === "undefined") return `/f/${formId}`;
    return `${window.location.origin}/f/${formId}`;
  }, [formId]);

  function copyLink() {
    navigator.clipboard.writeText(url);
    toast.success("Lien copié");
  }

  function downloadPng() {
    const svg = wrapRef.current?.querySelector("svg");
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const svg64 = btoa(unescape(encodeURIComponent(serialized)));
    const img = new Image();
    img.onload = () => {
      const size = 1024;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      const link = document.createElement("a");
      link.download = `${slugify(formTitle ?? "formulaire")}-qrcode.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = `data:image/svg+xml;base64,${svg64}`;
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div ref={wrapRef} className="bg-white p-5 rounded-xl border border-border shadow-sm">
        <QRCodeSVG value={url} size={220} level="M" includeMargin={false} />
      </div>
      <p className="text-xs font-mono text-foreground/60 break-all text-center max-w-xs">{url}</p>
      <div className="flex gap-2 w-full">
        <Button variant="outline" size="sm" onClick={copyLink} className="flex-1">
          <Copy className="size-4" /> Copier le lien
        </Button>
        <Button
          size="sm"
          onClick={downloadPng}
          className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground"
        >
          <Download className="size-4" /> Télécharger PNG
        </Button>
      </div>
    </div>
  );
}
