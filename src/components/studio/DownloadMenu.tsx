"use client";

import { useState } from "react";
import { CheckCircle2, Download, FileImage, Film, LockKeyhole, X } from "lucide-react";
import { initiateRazorpayPayment } from "@/utils/razorpayClient";
import type { Stationery } from "@/lib/invitations";
import type { Lettering } from "./lettering";
import { exportImage, exportVideo } from "./export";

const maxExports = 3;
type Receipt = { id: string; remaining: number };

export default function DownloadMenu({ design, layers }: { design: Stationery; layers: Lettering[] }) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<"card" | "upi">("upi");
  const [status, setStatus] = useState<"idle" | "checkout" | "export" | "done">("idle");
  const [receipts, setReceipts] = useState<Record<string, Receipt>>({});
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const video = design.type === "video";
  const receipt = receipts[design.type];
  const busy = status === "export" || status === "checkout";

  async function render(payment?: Receipt) {
    setStatus("export");
    setMessage("");
    setProgress(0);
    try {
      if (payment && video) await exportVideo(design, layers, setProgress);
      else await exportImage(design, layers, !payment);
      if (payment) setReceipts(prev => ({...prev, [design.type]: { ...payment, remaining: payment.remaining - 1 }}));
      setMessage(payment ? "Your HD invitation is ready." : "Your watermarked preview is ready.");
      setStatus("done");
    } catch {
      setMessage("The download failed. Please try again." + (payment ? " Your payment is still valid in this tab." : ""));
      setStatus("idle");
    }
  }

  function close() {
    if (busy) return;
    setOpen(false);
    setMessage("");
    setStatus("idle");
  }

  function checkout() {
    if (busy) return;
    if (receipt?.remaining) return render(receipt);
    setStatus("checkout");
    setMessage("");
    initiateRazorpayPayment({
      itemType: video ? "video" : "poster",
      itemTitle: "GetMyInvites – " + design.name,
      preferredMethod: method,
      onSuccess: ({paymentId}) => {
        const paid = { id: paymentId, remaining: maxExports };
        setReceipts(prev => ({...prev, [design.type]: paid}));
        void render(paid);
      },
      onDismiss: () => setStatus("idle"),
      onError: error => {
        setMessage(error.includes(".env") ? "Checkout is currently unavailable. Please try again later." : error);
        setStatus("idle");
      },
    });
  }

  return (
    <>
      <button className="button download-button" onClick={() => setOpen(true)}><Download size={17}/>Download</button>
      {/* Keep checkout below the Razorpay overlay, which is mounted on document.body. */}
      {open && <div className="checkout-backdrop" onClick={e => { if (e.target === e.currentTarget) close(); }}
        onKeyDown={e => { if (e.key === "Escape") close(); }}>
        <div className="checkout" role="dialog" aria-modal="true" aria-label="Download invitation">
          <button autoFocus className="icon-button modal-close" aria-label="Close" disabled={busy} onClick={close}><X size={20}/></button>
          {status === "done" ? <CheckCircle2 size={30}/> : video ? <Film size={30}/> : <FileImage size={30}/>}
          <h2>{status === "done" ? "Download started" : "Download invitation"}</h2>
          <p>{design.name} · {video ? "1080p MP4" : "1144 × 2048 PNG"}</p>
          {message && <p role="status" className="receipt-note">{message}</p>}
          {receipt && <p>Payment {receipt.id} · {receipt.remaining} of {maxExports} HD downloads left in this tab.</p>}
          {busy ? (
            <div role="status">
              <p>{status === "checkout" ? "Opening checkout…" : "Preparing your download…"}</p>
              {status === "export" && video && progress > 0 && <progress max={100} value={progress}/>}
            </div>
          ) : status === "done" ? (
            <button className="button" onClick={close}>Back to editor</button>
          ) : (
            <>
              <p>Get a watermark-free {video ? "video" : "card"} with up to three downloads in this session.</p>
              {!receipt?.remaining && <div className="method">
                <button aria-pressed={method === "upi"} onClick={() => setMethod("upi")}>UPI</button>
                <button aria-pressed={method === "card"} onClick={() => setMethod("card")}>Card</button>
              </div>}
              <button className="button" onClick={checkout}><LockKeyhole size={16}/>
                {receipt?.remaining ? "Download HD" : "Pay ₹" + design.price + " and download HD"}
              </button>
              <button className="button secondary" onClick={() => render()}>Free {video ? "poster" : "PNG"} with watermark</button>
            </>
          )}
        </div>
      </div>}
    </>
  );
}
