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
        <title>Receipt - KRUMBISTRY</title>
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
            font-family: Arial, Helvetica, sans-serif;
            font-size: 11px;
            line-height: 1.35;
            margin: 0 auto;
            padding: 2mm 1.5mm 4mm 1.5mm;
          }
          .receipt-header {
            text-align: center;
            padding-bottom: 8px;
          }
          .receipt-brand {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 17px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            margin-bottom: 2px;
          }
          .receipt-tagline {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            margin-bottom: 4px;
          }
          .receipt-subinfo {
            font-size: 9.5px;
            color: #000000;
            line-height: 1.35;
          }
          .receipt-divider {
            border-bottom: 1px dashed #444;
          }
          .receipt-section {
            padding: 6px 0;
          }
          .receipt-row {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            gap: 8px;
            margin-bottom: 2px;
          }
          .receipt-row:last-child {
            margin-bottom: 0;
          }
          .receipt-meta {
            font-size: 10px;
          }
          .items-table {
            width: 100%;
            border-collapse: collapse;
          }
          .items-table th {
            border-bottom: 1px solid #222;
            font-weight: 700;
            font-size: 10px;
            padding: 0 0 4px 0;
            text-align: left;
          }
          .items-table td {
            padding: 4px 0 2px 0;
            font-size: 10.5px;
            vertical-align: top;
          }
          .item-name {
            padding-right: 4px;
            word-break: break-word;
          }
          .item-note {
            font-size: 9px;
            font-style: italic;
            color: #333;
            padding-top: 1px;
          }
          .receipt-totals {
            font-size: 11px;
          }
          .receipt-grand-total {
            font-size: 13px;
            font-weight: 700;
            padding-top: 5px;
            margin-top: 4px;
            border-top: 1px solid #222;
          }
          .receipt-payment {
            font-size: 10px;
          }
          .receipt-footer {
            padding-top: 8px;
            text-align: center;
            font-size: 9.5px;
            line-height: 1.4;
          }
          .receipt-thanks {
            font-family: Arial, Helvetica, sans-serif;
            font-weight: 700;
            font-size: 11px;
            margin-bottom: 2px;
          }
          .font-bold { font-weight: 700; }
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
        <div className="overflow-y-auto p-5 sm:p-6 text-black bg-stone-100/80 flex justify-center">
          <div
            ref={receiptContainerRef}
            style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
            className="w-full max-w-[320px] bg-white px-5 py-5 text-[12px] leading-snug text-black shadow-md border border-stone-200 rounded-md"
          >
            {/* Bakery Brand Header */}
            <div className="receipt-header receipt-divider text-center pb-3 border-b border-dashed border-stone-400">
              <h2 className="receipt-brand text-xl font-bold tracking-wider uppercase text-black">
                KRUMBISTRY
              </h2>
              <p className="receipt-tagline text-[10px] font-sans font-semibold tracking-widest text-stone-700 uppercase mt-0.5">
                Bake Shop · Luxury in Every Bite
              </p>
              <p className="receipt-subinfo text-[10px] text-stone-600 mt-1.5">
                {receipt.branch || "Prime Tower's, Warsak Rd, Peshawar"}
              </p>
              <p className="receipt-subinfo text-[10px] text-stone-600">
                Tel: +92 304 9491501 · hello@krumbistry.com
              </p>
            </div>

            {/* Receipt Meta */}
            <div className="receipt-section receipt-meta receipt-divider py-2.5 text-[11px] border-b border-dashed border-stone-400 space-y-1">
              <div className="receipt-row flex items-baseline justify-between gap-2">
                <span>
                  Receipt: <strong className="font-bold">{receipt.receiptNumber}</strong>
                </span>
                <span className="shrink-0">{receipt.deviceCode}</span>
              </div>
              <div className="receipt-row flex items-baseline justify-between gap-2">
                <span>Date: {formattedDate}</span>
              </div>
              <div className="receipt-row flex items-baseline justify-between gap-2">
                <span>Cashier: {receipt.cashierName}</span>
                {receipt.isOffline && (
                  <span className="font-bold shrink-0">[OFFLINE]</span>
                )}
              </div>
              {receipt.customerName && receipt.customerName !== "Walk-in Customer" && (
                <div className="receipt-row flex items-baseline justify-between gap-2">
                  <span>Customer: {receipt.customerName}</span>
                </div>
              )}
            </div>

            {/* Itemized Table */}
            <div className="receipt-section receipt-divider py-2.5 border-b border-dashed border-stone-400">
              <table className="items-table w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-stone-800 text-[10px] font-bold uppercase">
                    <th className="pb-1.5 pr-1 font-bold" style={{ width: "46%" }}>
                      Item
                    </th>
                    <th className="pb-1.5 text-center font-bold" style={{ width: "14%" }}>
                      Qty
                    </th>
                    <th className="pb-1.5 text-right font-bold" style={{ width: "20%" }}>
                      Price
                    </th>
                    <th className="pb-1.5 text-right font-bold" style={{ width: "20%" }}>
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {receipt.items.map((item, idx) => (
                    <tr key={idx} className="text-[11px] align-top">
                      <td className="item-name py-1.5 pr-1.5 font-medium break-words">
                        <div>{item.name}</div>
                        {item.notes && (
                          <div className="item-note text-[9.5px] italic text-stone-500 mt-0.5">
                            * {item.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-1.5 text-center whitespace-nowrap">
                        {item.quantity}
                      </td>
                      <td className="py-1.5 text-right whitespace-nowrap">
                        {item.unitPrice.toLocaleString()}
                      </td>
                      <td className="py-1.5 text-right font-bold whitespace-nowrap">
                        {item.totalPrice.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Totals */}
            <div className="receipt-section receipt-totals receipt-divider py-2.5 border-b border-dashed border-stone-400 space-y-1 text-[11.5px]">
              <div className="receipt-row flex items-baseline justify-between gap-2">
                <span>Subtotal:</span>
                <span className="whitespace-nowrap">
                  Rs. {receipt.subtotal.toLocaleString()}
                </span>
              </div>

              {receipt.discount > 0 && (
                <div className="receipt-row flex items-baseline justify-between gap-2 text-red-700">
                  <span>
                    Discount{receipt.discountReason ? ` (${receipt.discountReason})` : ""}:
                  </span>
                  <span className="whitespace-nowrap">
                    - Rs. {receipt.discount.toLocaleString()}
                  </span>
                </div>
              )}

              {receipt.tax > 0 && (
                <div className="receipt-row flex items-baseline justify-between gap-2">
                  <span>Tax:</span>
                  <span className="whitespace-nowrap">
                    Rs. {receipt.tax.toLocaleString()}
                  </span>
                </div>
              )}

              <div className="receipt-row receipt-grand-total flex items-baseline justify-between gap-2 text-[13.5px] font-bold pt-1.5 mt-1.5 border-t border-stone-800">
                <span>GRAND TOTAL:</span>
                <span className="whitespace-nowrap">
                  Rs. {receipt.total.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Payment Details */}
            <div className="receipt-section receipt-payment receipt-divider py-2.5 border-b border-dashed border-stone-400 space-y-1 text-[11px]">
              <div className="receipt-row flex items-baseline justify-between gap-2">
                <span>Payment Method:</span>
                <span className="font-bold whitespace-nowrap">
                  {receipt.paymentMethod.replace(/_/g, " ")}
                </span>
              </div>

              {receipt.paymentMethod === "CASH" &&
                receipt.amountReceived !== undefined && (
                  <>
                    <div className="receipt-row flex items-baseline justify-between gap-2">
                      <span>Cash Tendered:</span>
                      <span className="whitespace-nowrap">
                        Rs. {receipt.amountReceived.toLocaleString()}
                      </span>
                    </div>
                    <div className="receipt-row flex items-baseline justify-between gap-2 font-bold">
                      <span>Change Returned:</span>
                      <span className="whitespace-nowrap">
                        Rs. {(receipt.change ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </>
                )}
            </div>

            {/* Footer Message */}
            <div className="receipt-footer pt-3 text-center text-[10px] text-black space-y-1">
              <p className="receipt-thanks font-bold text-[11.5px] text-black">
                Thank you for visiting KRUMBISTRY!
              </p>
              <p>Handcrafted Artisanal Perfection</p>
              <p className="text-[9.5px] text-stone-700">
                Returns accepted within 2 hours with this receipt.
              </p>
              <p className="text-[9.5px] text-stone-600 pt-0.5">
                www.krumbistry.com
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
