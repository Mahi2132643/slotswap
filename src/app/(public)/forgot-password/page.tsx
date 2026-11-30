"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Container } from "@/components/public/Container";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Request failed. Please try again.");
      }

      setStatus("success");
      setMessage(
        data.message ||
          "If an active account exists for that email, a password reset link has been sent."
      );
    } catch (err) {
      setStatus("error");
      setMessage((err instanceof Error ? err.message : undefined) || "An unexpected error occurred.");
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 md:py-20 bg-[#F4F6F3] text-[#16231F]">
      <Container>
        <div className="max-w-md mx-auto text-left">
          <div className="bg-white border border-[#16231F]/15 rounded-[12px] p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#16231F]/60">
                Account Recovery
              </span>
              <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-[#16231F] mt-1">
                Forgot your password?
              </h1>
              <p className="text-xs sm:text-sm text-[#16231F]/75 mt-1.5 leading-relaxed">
                Enter your university email and we will send you a link to reset your password.
              </p>
            </div>

            {status === "success" ? (
              <div className="space-y-4">
                <div className="p-3 rounded-[6px] border border-[#1D5B4A]/30 bg-[#C2E4CE]/40 text-xs text-[#16231F] font-medium">
                  {message}
                </div>
                <Link
                  href="/login"
                  className="inline-block rounded-[6px] bg-[#1D5B4A] text-white px-4 py-2 font-semibold text-xs"
                >
                  Back to login
                </Link>
              </div>
            ) : (
              <>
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
                      htmlFor="email"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#16231F]/75 mb-1.5"
                    >
                      University Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@university.edu"
                      className="w-full h-10 rounded-[8px] border border-[#16231F]/20 bg-white px-3 text-sm text-[#16231F] focus:outline-none focus:ring-2 focus:ring-[#1D5B4A]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="w-full h-11 rounded-[8px] bg-[#1D5B4A] hover:bg-[#164639] text-[#F4F6F3] font-semibold text-sm transition disabled:opacity-50 cursor-pointer mt-2"
                  >
                    {status === "loading" ? "Sending link..." : "Send reset link"}
                  </button>
                </form>

                <div className="mt-6 pt-5 border-t border-[#16231F]/10 text-xs text-[#16231F]/70 text-center">
                  Remembered it?{" "}
                  <Link href="/login" className="text-[#1D5B4A] font-semibold hover:underline">
                    Back to login
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}
