"use client";

import React from "react";
import { Printer, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { formatIDR } from "@/lib/currency";
import { Booking, PaymentRecord } from "@/lib/types";

export function ReceiptModal({
  open,
  onClose,
  payment,
  booking,
}: {
  open: boolean;
  onClose: () => void;
  payment: PaymentRecord;
  booking?: Booking | null;
}) {
  const { bi, lang } = useLanguage();
  if (!open) return null;

  const ppn = Math.round((payment.totalOrderAmount * 11) / 111);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-[calc(100vw-24px)] max-w-lg max-h-[90dvh] overflow-y-auto bg-[#141414] border border-white/15 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4 no-print">
          <h3 className="font-display font-bold text-lg text-white">
            {lang === "id" ? "Resi Pembayaran Resmi (IDR)" : "Official IDR Receipt"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#1B1B1B] flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-white text-[#0B0B0B] p-5 space-y-4">
          <div className="flex items-start justify-between border-b border-gray-200 pb-3">
            <div>
              <p className="font-display font-black text-xl text-[#ED187A]">SportLab Arena</p>
              <p className="text-[11px] text-gray-600">
                Jl. Wijaya I, Kebayoran Baru, Jakarta Selatan
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-extrabold">{payment.invoiceNumber}</p>
              <p className="text-[11px] text-gray-500">
                {(payment.paidAt || payment.createdAt).slice(0, 10)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <p className="text-gray-500">{lang === "id" ? "Pemain" : "Player"}</p>
              <p className="font-bold">{payment.playerName}</p>
              <p className="text-gray-600">{payment.playerEmail}</p>
              {(payment.companyName || booking?.companyName) && (
                <p className="font-bold text-[#9C1B6D] mt-1">
                  {lang === "id" ? "Perusahaan:" : "Company:"}{" "}
                  {payment.companyName || booking?.companyName}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-gray-500">{lang === "id" ? "Metode" : "Method"}</p>
              <p className="font-bold">{payment.channelLabel}</p>
              <p className="inline-block mt-1 rounded-full bg-green-100 text-green-800 px-2 py-0.5 text-[10px] font-bold">
                {payment.status}
              </p>
            </div>
          </div>

          {booking && (
            <div className="rounded-xl bg-gray-100 p-3 text-xs space-y-1">
              <p className="font-bold">
                {bi(booking.courtName)} · {booking.bookingCode}
              </p>
              <p className="text-gray-700">
                {booking.date} · {booking.startTime} to {booking.endTime} ({booking.durationMinutes} min)
              </p>
              {booking.coachName && (
                <p className="text-gray-700">Coach: {booking.coachName}</p>
              )}
            </div>
          )}

          <div className="space-y-1.5 text-xs border-t border-gray-200 pt-3 tabular-nums">
            <div className="flex justify-between">
              <span className="text-gray-600">
                {lang === "id" ? "Total Pesanan" : "Order Total"}
              </span>
              <span className="font-bold">{formatIDR(payment.totalOrderAmount)}</span>
            </div>
            {payment.promoDiscount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Promo ({payment.promoCode})</span>
                <span>{formatIDR(-payment.promoDiscount)}</span>
              </div>
            )}
            {payment.walletUsed > 0 && (
              <div className="flex justify-between text-purple-700">
                <span>SportLab Wallet</span>
                <span>{formatIDR(-payment.walletUsed)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold border-t border-gray-200 pt-2">
              <span>{lang === "id" ? "Dibayar" : "Amount Paid"}</span>
              <span>{formatIDR(payment.amount)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>{lang === "id" ? "Termasuk PPN 11%" : "Includes 11% PPN"}</span>
              <span>{formatIDR(ppn)}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary flex-1 inline-flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{lang === "id" ? "Cetak / Simpan PDF" : "Print / Save PDF"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost-dark px-5 text-sm cursor-pointer"
          >
            {lang === "id" ? "Tutup" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}

