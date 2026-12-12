
"use client";

import { useState } from "react";
import {
  Mail,
  AlertCircle,
  CreditCard,
  ArrowUpRight,
  ShieldCheck,
  X,
} from "lucide-react";

interface BusinessEmailExpiredPopupProps {
  isOwner: boolean;
  paymentCompleted?: boolean;
}

export default function BusinessEmailExpiredPopup({
  isOwner,
  paymentCompleted = false,
}: BusinessEmailExpiredPopupProps) {
  const [isOpen, setIsOpen] = useState(true);

  if (!isOwner || paymentCompleted || !isOpen) {
    return null;
  }

  const handlePayment = () => {
    console.info(
      "BUSINESS EMAIL PAYMENT INSTRUCTIONS",
      "Outstanding amount: $11 USD",
      "Contact the developer to receive payment instructions."
    );

    alert(
      "Payment Instructions\n\nYour Business Email trial has expired.\n\nAmount Due: $11 USD\n\nPayment instructions have been provided in the Developer Console.\n\nPlease contact the developer to complete your payment."
    );
  };

  return (
    <div className="email-expired-backdrop">
      <div className="email-expired-modal">

        {/* Header */}
        <div className="email-modal-header">
          <div className="email-brand">
            <div className="email-brand-icon">
              <Mail size={20} />
            </div>
            <span>Business Email</span>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="email-close-button"
            aria-label="Close popup"
          >
            <X size={19} />
          </button>
        </div>

        {/* Content */}
        <div className="email-modal-content">

          <div className="email-expired-icon">
            <AlertCircle size={27} />
          </div>

          <div className="email-status">
            TRIAL EXPIRED
          </div>

          <h2>
            Your business email
            <br />
            trial has ended
          </h2>

          <p className="email-description">
            Your Business Email trial period has expired.
            Please clear the outstanding service charges
            to continue your email service.
          </p>

          {/* Billing Card */}
          <div className="email-billing-card">
            <div>
              <span className="billing-label">
                Outstanding payment
              </span>
              <p className="billing-description">
                Business Email Service
              </p>
            </div>

            <div className="billing-price">
              <span>$</span>11
              <small>USD</small>
            </div>
          </div>

          {/* Payment Button */}
          <button
            onClick={handlePayment}
            className="email-pay-button"
          >
            <CreditCard size={18} />
            Pay $11 Now
            <ArrowUpRight size={17} />
          </button>

          <div className="email-security-note">
            <ShieldCheck size={15} />
            Secure payment instructions provided by developer
          </div>

          <div className="email-support">
            Need assistance? Contact your developer for
            payment and renewal instructions.
          </div>
        </div>

        {/* Footer */}
        <div className="email-modal-footer">
          <span>KRUMBISTRY</span>
          <span>Business Email Billing</span>
        </div>
      </div>
    </div>
  );
}
