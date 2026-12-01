"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Container } from "@/components/public/Container";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  if (!token) {
    return (
      <div className="bg-white border border-[#16231F]/15 rounded-[12px] p-6 sm:p-8 shadow-sm space-y-4">
        <h1 className="text-2xl font-heading font-extrabold text-[#16231F]">
          Invalid reset link
        </h1>
        <p className="text-xs text-[#16231F]/75 leading-relaxed">
          This password reset link is missing its token. Please request a new link from the
          forgot password page.
        </p>
        <Link
          href="/forgot-password"
          className="inline-block rounded-[6px] bg-[#1D5B4A] text-white px-4 py-2 font-semibold text-xs"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setStatus("error");
      setMessage("New password must be at least 8 characters with a letter and a number.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus("error");
      setMessage("New passwords do not match.");
      return;
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Password reset failed. Please request a new link.");
      }

      setStatus("success");
      setMessage(data.message || "Password has been successfully reset.");
    } catch (err) {
      setStatus("error");
      setMessage((err instanceof Error ? err.message : undefined) || "An unexpected error occurred.");
    }
  };

  if (status === "success") {
    return (
      <div className="bg-white border border-[#16231F]/15 rounded-[12px] p-6 sm:p-8 shadow-sm space-y-4">
        <h1 className="text-2xl font-heading font-extrabold text-[#16231F]">
          Password reset
        </h1>
        <div className="p-3 rounded-[6px] border border-[#1D5B4A]/30 bg-[#C2E4CE]/40 text-xs text-[#16231F] font-medium">
          {message}
        </div>
        <Link
          href="/login"
          className="inline-block rounded-[6px] bg-[#1D5B4A] text-white px-4 py-2 font-semibold text-xs"
        >
          Proceed to login
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#16231F]/15 rounded-[12px] p-6 sm:p-8 shadow-sm">
      <div className="mb-6">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#16231F]/60">
          Account Recovery
        </span>
        <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-[#16231F] mt-1">
          Choose a new password
        </h1>
      </div>

      {status === "error" && (
        <div
          role="alert"
          className="mb-5 p-3 rounded-[6px] border border-[#D9381E]/40 bg-[#F2C4C4]/40 text-xs text-[#D9381E] font-medium"
        >
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="newPassword"
            className="block text-xs font-semibold uppercase tracking-wider text-[#16231F]/75 mb-1.5"
          >
            New Password
          </label>
          <input
            id="newPassword"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full h-10 rounded-[8px] border border-[#16231F]/20 bg-white px-3 text-sm text-[#16231F] focus:outline-none focus:ring-2 focus:ring-[#1D5B4A]"
          />
          <p className="text-[10px] text-[#16231F]/50 mt-1">
            Minimum 8 characters with at least one letter and one number
          </p>
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-semibold uppercase tracking-wider text-[#16231F]/75 mb-1.5"
          >
            Confirm New Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full h-10 rounded-[8px] border border-[#16231F]/20 bg-white px-3 text-sm text-[#16231F] focus:outline-none focus:ring-2 focus:ring-[#1D5B4A]"
          />
        </div>

        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full h-11 rounded-[8px] bg-[#1D5B4A] hover:bg-[#164639] text-[#F4F6F3] font-semibold text-sm transition disabled:opacity-50 cursor-pointer mt-2"
        >
          {status === "loading" ? "Resetting..." : "Reset password"}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#16231F]/10 text-xs text-[#16231F]/70 text-center">
        <Link href="/login" className="text-[#1D5B4A] font-semibold hover:underline">
          Back to login
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 md:py-20 bg-[#F4F6F3] text-[#16231F]">
      <Container>
        <div className="max-w-md mx-auto text-left">
          <Suspense
            fallback={
              <div className="bg-white border border-[#16231F]/15 rounded-[12px] p-6 text-center text-xs text-[#16231F]/60">
                Loading...
              </div>
            }
          >
            <ResetPasswordContent />
          </Suspense>
        </div>
      </Container>
    </div>
  );
}
