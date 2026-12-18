
"use client";

import { useState } from "react";
import {
  Mail,
  AlertCircle,
  CreditCard,
  ArrowUpRight,
  ShieldCheck,
  X,
  Lock,
  CalendarClock,
  Ban,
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
      "==========================================",
      "\nKRUMBISTRY - OUTSTANDING SERVICE PAYMENT",
      "\n==========================================",
      "\nOutstanding Amount: $16 USD",
      "\nService: Business Email Renewal",
      "\nPayment Deadline: 19 December 2026",
      "\n\nSERVICE RESTRICTION NOTICE:",
      "\n- All business services will be postponed.",
      "\n- Custom Orders section will be restricted.",
      "\n- Orders section will be restricted.",
      "\n- Business emails will no longer be received.",
      "\n\nContact the developer for payment instructions.",
      "\n=========================================="
    );

    alert(
      "Payment Instructions\n\n" +
      "Your Business Email trial has expired.\n\n" +
      "Outstanding Amount: $16 USD\n\n" +
      "Payment Deadline: 19 December 2026\n\n" +
      "Please check the Developer Console (F12) for payment instructions.\n\n" +
      "Contact your developer to complete the payment and avoid service restrictions."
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
            Your Business Email trial has expired.
            An outstanding service renewal payment is
            required to maintain uninterrupted business operations.
          </p>

          {/* Billing Card */}
          <div className="email-billing-card">
            <div>
              <span className="billing-label">
                Outstanding payment
              </span>
              <p className="billing-description">
                Business Email & Service Renewal
              </p>
            </div>

            <div className="billing-price">
              <span>$</span>16
              <small>USD</small>
            </div>
          </div>

          {/* Restriction Warning */}
          <div className="email-restriction-notice">
            <div className="restriction-heading">
              <Lock size={17} />
              <strong>Important Service Notice</strong>
            </div>

            <p>
              If payment is not cleared by
              <strong> 19 December 2026</strong>,
              the following restrictions will take effect:
            </p>

            <ul>
              <li>
                <Ban size={15} />
                All business services will be postponed.
              </li>
              <li>
                <Lock size={15} />
                Custom Orders section will be restricted.
              </li>
              <li>
                <Lock size={15} />
                Orders section will be restricted.
              </li>
              <li>
                <Mail size={15} />
                No new business emails will be received.
              </li>
            </ul>

            <div className="restriction-deadline">
              <CalendarClock size={16} />
              Deadline: 19 December 2026
            </div>
          </div>

          {/* Payment Button */}
          <button
            onClick={handlePayment}
            className="email-pay-button"
          >
            <CreditCard size={18} />
            Pay $16 Now
            <ArrowUpRight size={17} />
          </button>

          <div className="email-security-note">
            <ShieldCheck size={15} />
            Contact your developer for payment instructions
          </div>

          <div className="email-support">
            Need assistance? Contact your developer
            for payment and service renewal instructions.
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
