"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  Loader2,
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ImagePlaceholder from "@/components/ui/ImagePlaceholder";
import { useCart } from "@/context/CartContext";
import { siteSettings } from "@/config/site";
import { getBagOrderWhatsAppUrl } from "@/lib/whatsapp";

type PaymentMethodOption = "CASH_ON_DELIVERY";

interface CompletedOrderSummary {
  orderNumber: string;
  total: number;
  subtotal: number;
  deliveryFee: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  paymentMethod: PaymentMethodOption;
  itemsCount: number;
}

export default function CheckoutPage() {
  const {
    items,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    deliveryFee,
    total,
    totalItems,
    freeDeliveryThreshold,
  } = useCart();

  // Contact Details
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Structured Delivery Address
  const [streetAddress, setStreetAddress] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Peshawar");
  const [landmark, setLandmark] = useState("");

  // Delivery Timing & Notes
  const [deliverySlot, setDeliverySlot] = useState<"ASAP" | "SCHEDULED">("ASAP");
  const [preferredTime, setPreferredTime] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  // Payment Method (Cash on Delivery only)
  const paymentMethod: PaymentMethodOption = "CASH_ON_DELIVERY";

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] =
    useState<CompletedOrderSummary | null>(null);
  const [copied, setCopied] = useState(false);

  const freeDeliveryDiff = Math.max(0, freeDeliveryThreshold - subtotal);
  const freeDeliveryProgress = Math.min(
    100,
    freeDeliveryThreshold > 0 ? Math.round((subtotal / freeDeliveryThreshold) * 100) : 100
  );

  const composedAddress = [
    streetAddress.trim(),
    area.trim(),
    city.trim(),
    landmark.trim() ? `Near ${landmark.trim()}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const composedNotes = [
    deliverySlot === "SCHEDULED" && preferredTime.trim()
      ? `Preferred Delivery Time: ${preferredTime.trim()}`
      : "",
    customerNotes.trim(),
  ]
    .filter(Boolean)
    .join(" | ");

  const handleWhatsAppOrder = () => {
    const bagItems = items.map((item) => ({
      name: item.product.name,
      quantity: item.quantity,
      price: item.product.salePrice ?? item.product.price,
    }));
    const url = getBagOrderWhatsAppUrl(
      bagItems,
      subtotal,
      deliveryFee,
      customerName.trim() || undefined,
      composedAddress || undefined
    );
    window.open(url, "_blank");
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError(null);

    if (items.length === 0) {
      setOrderError("Your bag is empty. Please add items before checking out.");
      return;
    }

    if (
      !customerName.trim() ||
      !customerEmail.trim() ||
      !customerPhone.trim() ||
      !streetAddress.trim() ||
      !city.trim()
    ) {
      setOrderError(
        "Please fill in your name, email, phone number, street address, and city."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const orderPayload = {
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: composedAddress,
        customerNotes: composedNotes || undefined,
        paymentMethod,
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          variantId: item.selectedVariant?.id,
          variantLabel: item.selectedVariant?.label,
          notes: item.notes,
        })),
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.error || "Failed to place your order. Please try again."
        );
      }

      setCompletedOrder({
        orderNumber: data.data.orderNumber,
        total: Number(data.data.total),
        subtotal: Number(data.data.subtotal ?? subtotal),
        deliveryFee: Number(data.data.deliveryFee ?? deliveryFee),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: composedAddress,
        paymentMethod,
        itemsCount: totalItems,
      });

      clearCart();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Order processing failed.";
      setOrderError(msg);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyOrderNumber = () => {
    if (!completedOrder?.orderNumber) return;
    navigator.clipboard.writeText(completedOrder.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const paymentMethodLabel = () => "Cash on Delivery";

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F8F3E9] text-[#32190D] pb-20">
        {/* Top Checkout Header & Step Bar */}
        <section className="border-b border-[#32190D]/10 bg-[#FAF6EE]">
          <div className="site-container py-8 md:py-10">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6219] hover:text-[#32190D] transition-colors mb-3"
                >
                  <ArrowLeft size={14} />
                  <span>Continue Browsing Menu</span>
                </Link>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border border-[#D6A64B] bg-white grid place-items-center text-[#B88632] shadow-2xs">
                    <ShoppingBag size={18} />
                  </div>
                  <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#32190D]">
                      {completedOrder ? "Order Confirmed" : "Checkout & Delivery Details"}
                    </h1>
                    <p className="text-xs text-[#806E5D] mt-0.5">
                      {completedOrder
                        ? "Thank you for choosing KRUMBISTRY Bake Shop"
                        : `${totalItems} ${totalItems === 1 ? "creation" : "creations"} selected · Freshly prepared to order`}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3-Step Visual Indicator */}
              <div className="flex items-center gap-2 sm:gap-3 text-xs">
                <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 border border-emerald-300 grid place-items-center">
                    <Check size={12} />
                  </span>
                  <span className="hidden sm:inline">Your Bag</span>
                </div>
                <div className="w-6 sm:w-10 h-px bg-[#D6A64B]/50" />
                <div
                  className={`flex items-center gap-1.5 font-semibold ${
                    completedOrder ? "text-emerald-700" : "text-[#32190D]"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold ${
                      completedOrder
                        ? "bg-emerald-100 border border-emerald-300 text-emerald-700"
                        : "bg-[#32190D] text-[#F8F3E9]"
                    }`}
                  >
                    {completedOrder ? <Check size={12} /> : "2"}
                  </span>
                  <span>Delivery Details</span>
                </div>
                <div className="w-6 sm:w-10 h-px bg-[#32190D]/15" />
                <div
                  className={`flex items-center gap-1.5 font-semibold ${
                    completedOrder ? "text-emerald-700" : "text-[#806E5D]"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold ${
                      completedOrder
                        ? "bg-emerald-600 text-white"
                        : "bg-white border border-[#32190D]/15 text-[#806E5D]"
                    }`}
                  >
                    {completedOrder ? <Check size={12} /> : "3"}
                  </span>
                  <span className="hidden sm:inline">Confirmation</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="site-container pt-8 md:pt-10">
          {/* STATE 1: ORDER CONFIRMED */}
          {completedOrder ? (
            <div className="max-w-2xl mx-auto">
              <div className="rounded-3xl border border-[#D6A64B]/30 bg-white p-8 sm:p-10 shadow-sm text-center space-y-6">
                <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center mx-auto ring-8 ring-emerald-50">
                  <CheckCircle2 size={40} />
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF6EE] border border-[#D6A64B]/30 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8C6219]">
                    <Sparkles size={12} />
                    Baking Soon
                  </span>
                  <h2 className="font-serif text-3xl font-bold text-[#32190D] mt-3">
                    Luxury In Every Bite
                  </h2>
                  <p className="text-sm text-[#806E5D] mt-2 max-w-md mx-auto leading-relaxed">
                    Thank you, <strong className="text-[#32190D]">{completedOrder.customerName}</strong>. Your order has been received and our pastry chefs are preparing your creations.
                  </p>
                </div>

                {/* Order Reference Card */}
                <div className="rounded-2xl border border-[#D6A64B]/40 bg-[#FAF6EE] p-5 text-left space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#32190D]/10">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#806E5D] block">
                        Order Reference Number
                      </span>
                      <span className="font-mono text-xl font-bold text-[#32190D]">
                        {completedOrder.orderNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={copyOrderNumber}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#32190D]/15 text-xs font-semibold text-[#32190D] hover:border-[#D6A64B] transition-colors cursor-pointer"
                    >
                      <Copy size={13} className="text-[#B88632]" />
                      <span>{copied ? "Copied!" : "Copy Reference #"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[#806E5D] block text-[11px]">Delivering To</span>
                      <p className="font-semibold text-[#32190D] mt-0.5">
                        {completedOrder.deliveryAddress}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#806E5D] block text-[11px]">Contact & Payment</span>
                      <p className="font-semibold text-[#32190D] mt-0.5">
                        {completedOrder.customerPhone} · {paymentMethodLabel()}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#32190D]/10 flex items-center justify-between">
                    <span className="text-xs text-[#806E5D]">
                      Total ({completedOrder.itemsCount}{" "}
                      {completedOrder.itemsCount === 1 ? "creation" : "creations"})
                    </span>
                    <span className="font-mono text-lg font-bold text-[#8C6219]">
                      {siteSettings.currencySymbol} {completedOrder.total.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Next Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <a
                    href={`https://wa.me/${siteSettings.whatsappNumber}?text=${encodeURIComponent(
                      `Hello KRUMBISTRY, I just placed order #${completedOrder.orderNumber} for Rs. ${completedOrder.total.toLocaleString()}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3.5 px-5 text-xs font-bold text-white hover:bg-[#20ba5a] transition-colors shadow-sm"
                  >
                    <MessageCircle size={16} />
                    <span>Track Order on WhatsApp</span>
                  </a>

                  <Link
                    href="/menu"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#32190D]/20 bg-white py-3.5 px-5 text-xs font-bold text-[#32190D] hover:bg-[#FAF6EE] transition-colors"
                  >
                    <span>Explore More Creations</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ) : items.length === 0 ? (
            /* STATE 2: EMPTY BAG */
            <div className="max-w-lg mx-auto rounded-3xl border border-[#32190D]/10 bg-white p-10 text-center shadow-sm space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FAF6EE] border border-[#D6A64B]/30 grid place-items-center mx-auto text-[#B88632]">
                <ShoppingBag size={26} />
              </div>
              <h2 className="font-serif text-2xl font-bold text-[#32190D]">
                Your Bag is Empty
              </h2>
              <p className="text-xs text-[#806E5D] max-w-xs mx-auto leading-relaxed">
                Select handcrafted cakes, croissants, brownies, or cupcakes from our bakery menu before proceeding to checkout.
              </p>
              <div className="pt-2">
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#32190D] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#F8F3E9] hover:bg-[#D6A64B] hover:text-[#32190D] transition-all shadow-sm"
                >
                  <span>Browse Bakery Menu</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ) : (
            /* STATE 3: MAIN TWO-COLUMN CHECKOUT */
            <form
              onSubmit={handleSubmitOrder}
              className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 items-start"
            >
              {/* LEFT COLUMN: BUYER DETAILS FORM */}
              <div className="space-y-6">
                {orderError && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex items-start gap-3 shadow-2xs">
                    <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-red-900">Unable to place order</p>
                      <p className="mt-0.5">{orderError}</p>
                    </div>
                  </div>
                )}

                {/* SECTION 01: CONTACT INFORMATION */}
                <section className="rounded-3xl border border-[#32190D]/10 bg-white p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center gap-3 pb-4 border-b border-[#32190D]/10">
                    <span className="w-8 h-8 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/40 text-[#8C6219] font-mono text-xs font-bold grid place-items-center">
                      01
                    </span>
                    <div>
                      <h2 className="font-serif text-lg font-bold text-[#32190D]">
                        Contact Information
                      </h2>
                      <p className="text-xs text-[#806E5D]">
                        We&apos;ll send your order confirmation and delivery updates here.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#32190D] mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#806E5D]"
                        />
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Ayesha Khan"
                          className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 pl-10 pr-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#32190D] mb-1.5">
                        Email Address (For Receipt) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#806E5D]"
                        />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          placeholder="ayesha@example.com"
                          className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 pl-10 pr-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#32190D] mb-1.5">
                        Phone / WhatsApp Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#806E5D]"
                        />
                        <input
                          type="tel"
                          required
                          autoComplete="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+92 300 1234567"
                          className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 pl-10 pr-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* SECTION 02: DELIVERY DETAILS */}
                <section className="rounded-3xl border border-[#32190D]/10 bg-white p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center gap-3 pb-4 border-b border-[#32190D]/10">
                    <span className="w-8 h-8 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/40 text-[#8C6219] font-mono text-xs font-bold grid place-items-center">
                      02
                    </span>
                    <div>
                      <h2 className="font-serif text-lg font-bold text-[#32190D]">
                        Delivery Details
                      </h2>
                      <p className="text-xs text-[#806E5D]">
                        Provide clear address details so our rider reaches you smoothly.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#32190D] mb-1.5">
                        House / Apartment & Street Address <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin
                          size={15}
                          className="absolute left-3.5 top-3.5 text-[#806E5D]"
                        />
                        <input
                          type="text"
                          required
                          autoComplete="street-address"
                          value={streetAddress}
                          onChange={(e) => setStreetAddress(e.target.value)}
                          placeholder="e.g. House 14-B, Street 4, Sector K-2"
                          className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 pl-10 pr-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#32190D] mb-1.5">
                        Area / Neighborhood <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        placeholder="e.g. Hayatabad, University Town, DHA"
                        className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 px-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#32190D] mb-1.5">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="address-level2"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Peshawar"
                        className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 px-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#32190D] mb-1.5">
                        Nearby Landmark / Floor (Optional)
                      </label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="e.g. Opposite Prime Tower, 2nd Floor"
                        className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 px-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                      />
                    </div>
                  </div>

                  {/* Delivery Timing Selector */}
                  <div className="pt-2 space-y-3">
                    <label className="block text-xs font-semibold text-[#32190D]">
                      Delivery Timing Preference
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDeliverySlot("ASAP")}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          deliverySlot === "ASAP"
                            ? "border-[#32190D] bg-[#FAF6EE] shadow-2xs"
                            : "border-[#32190D]/15 bg-white hover:border-[#D6A64B]"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl grid place-items-center shrink-0 ${
                            deliverySlot === "ASAP"
                              ? "bg-[#32190D] text-[#D6A64B]"
                              : "bg-[#FAF6EE] text-[#806E5D]"
                          }`}
                        >
                          <Truck size={15} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#32190D]">
                            Standard Same-Day
                          </p>
                          <p className="text-[11px] text-[#806E5D] mt-0.5">
                            Freshly packed & dispatched as soon as ready
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeliverySlot("SCHEDULED")}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          deliverySlot === "SCHEDULED"
                            ? "border-[#32190D] bg-[#FAF6EE] shadow-2xs"
                            : "border-[#32190D]/15 bg-white hover:border-[#D6A64B]"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl grid place-items-center shrink-0 ${
                            deliverySlot === "SCHEDULED"
                              ? "bg-[#32190D] text-[#D6A64B]"
                              : "bg-[#FAF6EE] text-[#806E5D]"
                          }`}
                        >
                          <Clock size={15} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#32190D]">
                            Preferred Time Slot
                          </p>
                          <p className="text-[11px] text-[#806E5D] mt-0.5">
                            Specify an evening, party, or gift delivery time
                          </p>
                        </div>
                      </button>
                    </div>

                    {deliverySlot === "SCHEDULED" && (
                      <input
                        type="text"
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        placeholder="e.g. Today between 6:00 PM – 7:30 PM"
                        className="w-full rounded-xl border border-[#D6A64B]/50 bg-[#FAF6EE]/50 px-4 py-2.5 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none"
                      />
                    )}
                  </div>

                  {/* Gift Note & Special Instructions */}
                  <div className="pt-1">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#32190D] mb-1.5">
                      <Gift size={14} className="text-[#B88632]" />
                      <span>Special Instructions / Gift Card Message (Optional)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      placeholder="Cake inscription, complimentary gift note, dietary preferences, or gate instructions..."
                      className="w-full rounded-xl border border-[#32190D]/15 bg-[#FAF6EE]/40 px-4 py-3 text-sm text-[#32190D] placeholder:text-[#806E5D]/60 focus:border-[#D6A64B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D6A64B]/20 transition-all"
                    />
                  </div>
                </section>

                {/* SECTION 03: PAYMENT METHOD */}
                <section className="rounded-3xl border border-[#32190D]/10 bg-white p-6 sm:p-7 shadow-xs space-y-4">
                  <div className="flex items-center gap-3 pb-4 border-b border-[#32190D]/10">
                    <span className="w-8 h-8 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/40 text-[#8C6219] font-mono text-xs font-bold grid place-items-center">
                      03
                    </span>
                    <div>
                      <h2 className="font-serif text-lg font-bold text-[#32190D]">
                        Payment Method
                      </h2>
                      <p className="text-xs text-[#806E5D]">
                        Simple &amp; secure payment upon delivery.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-[#32190D] bg-[#FAF6EE] ring-1 ring-[#32190D]/20">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-[#32190D] text-[#D6A64B] grid place-items-center shrink-0">
                        <Banknote size={19} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#32190D]">
                          Cash on Delivery
                        </p>
                        <p className="text-xs text-[#806E5D] mt-0.5">
                          Pay in cash at your doorstep when your freshly baked order arrives.
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold shrink-0">
                      <Check size={12} />
                      <span>Selected</span>
                    </span>
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN: STICKY ORDER SUMMARY */}
              <aside className="lg:sticky lg:top-24 space-y-4">
                <div className="rounded-3xl border border-[#32190D]/10 bg-white shadow-sm overflow-hidden">
                  {/* Summary Header */}
                  <div className="px-6 py-5 bg-[#FAF6EE] border-b border-[#32190D]/10 flex items-center justify-between">
                    <div>
                      <h2 className="font-serif text-lg font-bold text-[#32190D]">
                        Order Summary
                      </h2>
                      <p className="text-xs text-[#806E5D] mt-0.5">
                        {totalItems}{" "}
                        {totalItems === 1 ? "creation" : "creations"} selected
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#D6A64B]/40 text-[11px] font-mono font-bold text-[#8C6219]">
                      {siteSettings.currencySymbol} {total.toLocaleString()}
                    </span>
                  </div>

                  {/* Free Delivery Progress */}
                  <div className="px-6 py-3.5 bg-[#FAF6EE]/50 border-b border-[#32190D]/10">
                    {freeDeliveryDiff === 0 ? (
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                        <Sparkles size={14} className="shrink-0" />
                        <span>Complimentary luxury delivery unlocked!</span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-[#32190D]/80">
                          <span>
                            Add{" "}
                            <strong className="text-[#8C6219] font-mono">
                              {siteSettings.currencySymbol}{" "}
                              {freeDeliveryDiff.toLocaleString()}
                            </strong>{" "}
                            for free delivery
                          </span>
                          <span className="font-mono text-[10px] text-[#806E5D]">
                            {freeDeliveryProgress}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#32190D]/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#D6A64B] transition-all duration-300"
                            style={{ width: `${freeDeliveryProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Selected Creations List */}
                  <div className="px-6 py-4 max-h-[340px] overflow-y-auto divide-y divide-[#32190D]/10">
                    {items.map((item) => {
                      const variantId = item.selectedVariant?.id;
                      const unitPrice = item.selectedVariant
                        ? item.selectedVariant.salePrice ?? item.selectedVariant.price
                        : item.product.salePrice ?? item.product.price;
                      return (
                        <div
                          key={`${item.product.id}-${variantId || "default"}`}
                          className="py-3.5 first:pt-1 last:pb-1 flex gap-3.5"
                        >
                          <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#32190D]/10 bg-[#FAF6EE] shrink-0">
                            <ImagePlaceholder
                              src={item.product.mainImage}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/menu/${item.product.slug}`}
                                className="text-xs font-bold text-[#32190D] hover:text-[#8C6219] transition-colors line-clamp-1"
                              >
                                {item.product.name}
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.product.id, variantId)}
                                aria-label={`Remove ${item.product.name}`}
                                className="text-[#806E5D] hover:text-red-600 transition-colors p-0.5 cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>

                            {item.selectedVariant && (
                              <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-[#FAF6EE] border border-[#D6A64B]/30 text-[10px] font-semibold text-[#8C6219]">
                                Option: {item.selectedVariant.label}
                              </span>
                            )}

                            <p className="text-[11px] text-[#806E5D] mt-0.5">
                              {siteSettings.currencySymbol}{" "}
                              {unitPrice.toLocaleString()} each
                            </p>

                            <div className="flex items-center justify-between mt-2.5">
                              <div className="inline-flex items-center rounded-lg border border-[#32190D]/15 bg-[#FAF6EE]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(item.product.id, item.quantity - 1, variantId)
                                  }
                                  aria-label="Decrease quantity"
                                  className="w-6 h-6 grid place-items-center text-[#32190D] hover:bg-white rounded-l-lg transition-colors cursor-pointer"
                                >
                                  <Minus size={11} />
                                </button>
                                <span className="w-7 text-center text-xs font-mono font-bold text-[#32190D]">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(item.product.id, item.quantity + 1, variantId)
                                  }
                                  aria-label="Increase quantity"
                                  className="w-6 h-6 grid place-items-center text-[#32190D] hover:bg-white rounded-r-lg transition-colors cursor-pointer"
                                >
                                  <Plus size={11} />
                                </button>
                              </div>

                              <span className="text-xs font-mono font-bold text-[#32190D]">
                                {siteSettings.currencySymbol}{" "}
                                {(unitPrice * item.quantity).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Totals & Submit */}
                  <div className="px-6 py-5 bg-[#FAF6EE] border-t border-[#32190D]/10 space-y-4">
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between text-[#806E5D]">
                        <span>Subtotal</span>
                        <span className="font-mono font-medium text-[#32190D]">
                          {siteSettings.currencySymbol} {subtotal.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#806E5D]">
                        <span>Delivery Fee</span>
                        <span className="font-mono font-medium">
                          {deliveryFee === 0 ? (
                            <span className="text-emerald-700 font-bold">FREE</span>
                          ) : (
                            `${siteSettings.currencySymbol} ${deliveryFee.toLocaleString()}`
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline pt-3 border-t border-[#32190D]/10">
                        <span className="font-serif text-base font-bold text-[#32190D]">
                          Total Payable
                        </span>
                        <span className="font-mono text-xl font-bold text-[#8C6219]">
                          {siteSettings.currencySymbol} {total.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#32190D] py-4 px-5 text-xs font-bold uppercase tracking-wider text-[#F8F3E9] hover:bg-[#D6A64B] hover:text-[#32190D] transition-all shadow-md disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Confirming Your Order...</span>
                        </>
                      ) : (
                        <>
                          <Lock size={14} />
                          <span>
                            Place Order · {siteSettings.currencySymbol}{" "}
                            {total.toLocaleString()}
                          </span>
                          <ArrowRight size={14} />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppOrder}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#25D366]/40 bg-white py-3 px-4 text-xs font-semibold text-[#128C7E] hover:bg-[#25D366]/10 transition-colors cursor-pointer"
                    >
                      <MessageCircle size={15} />
                      <span>Or Order via WhatsApp Concierge</span>
                    </button>

                    <div className="flex items-center justify-center gap-2 text-[11px] text-[#806E5D] pt-1">
                      <ShieldCheck size={14} className="text-[#B88632] shrink-0" />
                      <span>Freshly baked to order · Signature luxury packaging</span>
                    </div>
                  </div>
                </div>
              </aside>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
