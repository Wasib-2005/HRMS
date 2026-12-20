"use client";

import { LuCheck } from "react-icons/lu";
import { getPasswordRequirements } from "@/lib/passwordPolicy";

interface PasswordStrengthIndicatorProps {
  password: string;
  t: (text: string) => string;
}

export default function PasswordStrengthIndicator({
  password,
  t,
}: PasswordStrengthIndicatorProps) {
  const requirements = getPasswordRequirements(password);
  const metCount = requirements.filter((requirement) => requirement.met).length;
  const strengthLabel =
    password.length === 0
      ? "Not entered"
      : metCount <= 2
        ? "Weak"
        : metCount <= 4
          ? "Fair"
          : metCount === requirements.length
            ? "Strong"
            : "Good";
  const strengthColor =
    password.length === 0
      ? "bg-slate-200"
      : metCount <= 2
        ? "bg-rose-500"
        : metCount <= 4
          ? "bg-amber-500"
          : metCount === requirements.length
            ? "bg-emerald-500"
            : "bg-sky-500";
  const strengthTextColor =
    password.length === 0
      ? "text-slate-400"
      : metCount <= 2
        ? "text-rose-600"
        : metCount <= 4
          ? "text-amber-600"
          : metCount === requirements.length
            ? "text-emerald-600"
            : "text-sky-600";

  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-500">{t("Password strength")}</span>
        <span className={`font-semibold ${strengthTextColor}`}>{t(strengthLabel)}</span>
      </div>
      <div
        role="progressbar"
        aria-label={t("Password strength")}
        aria-valuemin={0}
        aria-valuemax={requirements.length}
        aria-valuenow={metCount}
        aria-valuetext={t(strengthLabel)}
        className="h-1.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full transition-all ${strengthColor}`}
          style={{ width: `${(metCount / requirements.length) * 100}%` }}
        />
      </div>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
        {requirements.map(({ label, met }) => (
          <li
            key={label}
            className={`flex items-center gap-1.5 text-[11px] ${
              met ? "text-emerald-700" : "text-slate-500"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                met
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-slate-300 bg-white"
              }`}
            >
              {met && <LuCheck className="text-[10px]" />}
            </span>
            <span>{t(label)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
