"use client";

import React from "react";
import { Printer, X } from "lucide-react";

export interface ReceiptData {
  orderNumber?: string;
  receiptNumber: string;
  createdAt: string;
  cashierName: string;
  deviceCode: string;
  branch?: string;
  customerName?: string;
  customerPhone?: string;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    notes?: string;
  }>;
  subtotal: number;
  discount: number;
  discountReason?: string;
  tax: number;
  total: number;
  paymentMethod: string;
  amountReceived?: number;
  change?: number;
  isOffline?: boolean;
}

interface ThermalReceiptProps {
  receipt: ReceiptData;
  onClose?: () => void;
  autoPrint?: boolean;
}

function printThermalReceiptInIframe(receiptHtml: string) {
  if (typeof window === "undefined") return;

  const existingFrame = document.getElementById("thermal-print-iframe") as HTMLIFrameElement | null;
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "thermal-print-iframe";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "none";
  iframe.style.visibility = "hidden";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Receipt</title>
        <style>
          @page {
            size: 80mm auto;
            margin: 0;
          }
          *, *:before, *:after {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          html, body {
            width: 76mm;
            max-width: 76mm;
            background: #ffffff;
            color: #000000;
            font-family: 'Courier New', Courier, monospace;
            font-size: 11px;
            line-height: 1.25;
            margin: 0 auto;
            padding: 2mm 1mm 4mm 1mm;
          }
          .receipt-box {
            width: 100%;
          }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .font-bold { font-weight: bold; }
          .font-serif { font-family: serif; }
          .uppercase { text-transform: uppercase; }
          .border-dashed { border-bottom: 1px dashed #555; }
          .py-1 { padding-top: 4px; padding-bottom: 4px; }
          .py-2 { padding-top: 6px; padding-bottom: 6px; }
          .flex-between { display: flex; justify-content: space-between; align-items: baseline; }
          .items-table { width: 100%; border-collapse: collapse; margin-top: 4px; }
          .items-table th { border-bottom: 1px solid #333; font-weight: bold; font-size: 10px; padding: 3px 0; text-align: left; }
          .items-table td { padding: 3px 0; font-size: 11px; vertical-align: top; }
          .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 38mm; }
        </style>
      </head>
      <body>
        ${receiptHtml}
      </body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (e) {
      console.warn("Iframe print error:", e);
    }
  }, 250);
}

export default function ThermalReceipt({
  receipt,
  onClose,
  autoPrint = false,
}: ThermalReceiptProps) {
  const receiptContainerRef = React.useRef<HTMLDivElement>(null);
  const hasAutoPrintedRef = React.useRef(false);

  const formattedDate = new Date(receipt.createdAt).toLocaleString("en-PK", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const handlePrint = React.useCallback(() => {
    if (!receiptContainerRef.current) return;
    printThermalReceiptInIframe(receiptContainerRef.current.innerHTML);
  }, []);

  React.useEffect(() => {
    if (autoPrint && !hasAutoPrintedRef.current) {
      hasAutoPrintedRef.current = true;
      const timer = setTimeout(() => {
        handlePrint();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [autoPrint, handlePrint]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Action Header */}
        <div className="flex items-center justify-between border-b border-gray-100 bg-[#32190D] px-6 py-4 text-[#F8F3E9]">
          <div className="flex items-center gap-2">
            <Printer size={18} className="text-[#D6A64B]" />
            <span className="font-serif text-lg font-medium">Thermal Receipt</span>
            {receipt.isOffline && (
              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 uppercase">
                Offline
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-lg bg-[#D6A64B] px-3.5 py-1.5 text-xs font-semibold text-[#32190D] hover:bg-[#c4953c] transition-colors cursor-pointer"
            >
              <Printer size={14} /> Print (80mm)
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Preview Area on Screen */}
        <div className="overflow-y-auto p-6 text-black bg-stone-100/60 flex justify-center">
          <div
            ref={receiptContainerRef}
            className="receipt-box font-mono text-[12px] leading-tight text-black w-[74mm] bg-white p-4 shadow-sm border border-stone-200 rounded-sm"
          >
            {/* Bakery Brand Header */}
            <div className="text-center pb-3 border-dashed">
              <h2 className="text-lg font-bold tracking-wider font-serif uppercase">
                KRUMBISTRY
              </h2>
              <p className="text-[10px] font-sans font-semibold tracking-widest text-gray-700 uppercase">
                Bake Shop · Luxury in Every Bite
              </p>
              <p className="text-[10px] text-gray-600 mt-1">
                {receipt.branch || "Prime Tower's, Warsak Rd, Peshawar"}
              </p>
              <p className="text-[10px] text-gray-600">
                Tel: +92 304 9491501 · hello@krumbistry.com
              </p>
            </div>

            {/* Receipt Meta */}
            <div className="py-2 text-[10px] border-dashed space-y-1">
              <div className="flex-between">
                <span>Receipt: <strong>{receipt.receiptNumber}</strong></span>
                <span>{receipt.deviceCode}</span>
              </div>
              <div className="flex-between">
                <span>Date: {formattedDate}</span>
              </div>
              <div className="flex-between">
                <span>Cashier: {receipt.cashierName}</span>
                {receipt.isOffline && <span className="font-bold">[OFFLINE]</span>}
              </div>
              {receipt.customerName && receipt.customerName !== "Walk-in Customer" && (
                <div className="flex-between">
                  <span>Customer: {receipt.customerName}</span>
                </div>
              )}
            </div>

            {/* Itemized Table */}
            <div className="py-2 border-dashed">
              <table className="items-table">
                <thead>
                  <tr>
                    <th style={{ width: "45%" }}>Item</th>
                    <th style={{ width: "15%", textAlign: "center" }}>Qty</th>
                    <th style={{ width: "20%", textAlign: "right" }}>Price</th>
                    <th style={{ width: "20%", textAlign: "right" }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="truncate">{item.name}</td>
                      <td style={{ textAlign: "center" }}>{item.quantity}</td>
                      <td style={{ textAlign: "right" }}>{item.unitPrice.toLocaleString()}</td>
                      <td style={{ textAlign: "right", fontWeight: "bold" }}>{item.totalPrice.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Totals */}
            <div className="py-2 border-dashed space-y-1 text-[11px]">
              <div className="flex-between">
                <span>Subtotal:</span>
                <span>Rs. {receipt.subtotal.toLocaleString()}</span>
              </div>

              {receipt.discount > 0 && (
                <div className="flex-between text-red-700">
                  <span>Discount {receipt.discountReason ? `(${receipt.discountReason})` : ""}:</span>
                  <span>- Rs. {receipt.discount.toLocaleString()}</span>
                </div>
              )}

              {receipt.tax > 0 && (
                <div className="flex-between">
                  <span>Tax:</span>
                  <span>Rs. {receipt.tax.toLocaleString()}</span>
                </div>
              )}

              <div className="flex-between text-[13px] font-bold pt-1" style={{ borderTop: "1px solid #333" }}>
                <span>GRAND TOTAL:</span>
                <span>Rs. {receipt.total.toLocaleString()}</span>
              </div>
            </div>

            {/* Payment Details */}
            <div className="py-2 border-dashed space-y-1 text-[10px]">
              <div className="flex-between">
                <span>Payment Method:</span>
                <span className="font-bold">{receipt.paymentMethod.replace(/_/g, " ")}</span>
              </div>

              {receipt.paymentMethod === "CASH" && receipt.amountReceived !== undefined && (
                <>
                  <div className="flex-between">
                    <span>Cash Tendered:</span>
                    <span>Rs. {receipt.amountReceived.toLocaleString()}</span>
                  </div>
                  <div className="flex-between font-bold">
                    <span>Change Returned:</span>
                    <span>Rs. {(receipt.change ?? 0).toLocaleString()}</span>
                  </div>
                </>
              )}
            </div>

            {/* Footer Message */}
            <div className="pt-3 text-center text-[10px] text-gray-700 space-y-1">
              <p className="font-serif italic">
                Thank you for visiting KRUMBISTRY!
              </p>
              <p>Handcrafted Artisanal Perfection</p>
              <p className="text-[9px] text-gray-500">
                Returns accepted within 2 hours with this receipt.
              </p>
              <p className="font-mono text-[9px] text-gray-400 pt-0.5">
                www.krumbistry.com
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
