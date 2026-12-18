"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { LuDownload, LuFileText, LuSend, LuShieldCheck, LuX } from "react-icons/lu";
import {
  generateSalarySheetPdf,
  generateProofOfIncomePdf,
} from "@/lib/salarySheetGenerator";
import { payslipService, PayslipRecord } from "@/services/payslip.service";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load payroll data.";
}

function formatAmount(value: number, currency: string) {
  return `${currency} ${value.toLocaleString()}`;
}

export default function EmployeePayslipView() {
  const { user } = useAuth();
  const [payslips, setPayslips] = useState<PayslipRecord[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [questionCategory, setQuestionCategory] = useState("Other");
  const [questionMessage, setQuestionMessage] = useState("");
  const [questionSubmitted, setQuestionSubmitted] = useState(false);
  const [questionSubmitting, setQuestionSubmitting] = useState(false);
  const [downloadingType, setDownloadingType] = useState<"full" | "redacted" | null>(null);

  const loadPayslips = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const response = await payslipService.getMyPayslips();
      const records = Array.isArray(response?.data) ? response.data : [];
      setPayslips(records);
      setSelectedPeriod((current) =>
        records.some((record) => record.periodKey === current)
          ? current
          : records[0]?.periodKey || ""
      );
    } catch (error) {
      setPayslips([]);
      setSelectedPeriod("");
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayslips();
  }, [loadPayslips]);

  const currentPay = payslips.find((payslip) => payslip.periodKey === selectedPeriod);
  const employeeFullName = user?.name || currentPay?.employeeName || "";

  const handleDownload = (type: "full" | "redacted") => {
    if (!currentPay) return;
    setActionError("");
    setDownloadingType(type);
    try {
      const pdfData = {
        employeeName: employeeFullName,
        employeeId: currentPay.employeeId,
        designation: currentPay.designation,
        department: currentPay.department,
        statementPeriod: currentPay.periodLabel,
        payDate: currentPay.payDate,
        currency: currentPay.currency,
        status: currentPay.status,
        netTakeHome: currentPay.netTakeHome.toLocaleString(),
        grossEarnings: currentPay.grossEarnings.toLocaleString(),
        totalDeductions: currentPay.totalDeductions.toLocaleString(),
        differenceVsPrev: currentPay.differenceVsPrev,
        percentageDiff: currentPay.percentageDiff,
        earnings: currentPay.earnings || [],
        deductions: (currentPay.deductions || []).map(({ name, amount }) => ({
          name,
          amount,
        })),
        bankAccount: currentPay.bankAccount,
      };

      if (type === "full") {
        generateSalarySheetPdf(pdfData);
      } else {
        generateProofOfIncomePdf(pdfData);
      }
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setDownloadingType(null);
    }
  };

  const handleSendQuestion = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!currentPay || !questionMessage.trim()) return;

    setQuestionSubmitting(true);
    setActionError("");
    try {
      await payslipService.submitInquiry({
        periodKey: currentPay.periodKey,
        category: questionCategory,
        message: questionMessage.trim(),
      });
      setQuestionSubmitted(true);
      setQuestionMessage("");
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setQuestionSubmitting(false);
    }
  };

  if (isLoading) {
    return <p className="py-12 text-center text-sm text-slate-500">Loading payslips...</p>;
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p>{loadError}</p>
        <button type="button" onClick={() => void loadPayslips()} className="mt-3 font-semibold underline">
          Try again
        </button>
      </div>
    );
  }

  if (!currentPay) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">Payslips</h1>
        <p className="mt-2 text-sm text-slate-500">No payslip records are available for your account.</p>
      </div>
    );
  }

  const currency = currentPay.currency || "";
  const identityDetails = [currentPay.designation, currentPay.department].filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payslips</h1>
          <p className="mt-1 text-sm text-slate-500">Payroll records available for your account.</p>
        </div>
        <label className="text-xs font-medium text-slate-500">
          Statement period
          <select
            value={currentPay.periodKey}
            onChange={(event) => setSelectedPeriod(event.target.value)}
            className="mt-1 block min-w-48 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
          >
            {payslips.map((payslip) => (
              <option key={payslip.periodKey} value={payslip.periodKey}>
                {payslip.periodLabel}
              </option>
            ))}
          </select>
        </label>
      </header>

      {actionError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row">
          <div>
            <p className="font-semibold text-slate-900">{employeeFullName}</p>
            {identityDetails.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">{identityDetails.join(" · ")}</p>
            )}
          </div>
          <span className="h-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {currentPay.status}
          </span>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Net take-home</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatAmount(currentPay.netTakeHome, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Gross earnings</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {formatAmount(currentPay.grossEarnings, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total deductions</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {formatAmount(currentPay.totalDeductions, currency)}
            </p>
          </div>
        </div>
        <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
          {currentPay.periodLabel}{currentPay.payDate ? ` · Paid ${currentPay.payDate}` : ""}
          {currency ? ` · ${currency}` : ""}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Earnings and deductions</h2>
        <div className="mt-4 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Earnings</h3>
            {(currentPay.earnings || []).length === 0 ? (
              <p className="text-sm text-slate-400">No earning details provided.</p>
            ) : currentPay.earnings.map((item, index) => (
              <div key={`${item.name}-${index}`} className="flex justify-between border-b border-slate-100 py-2 text-sm">
                <span className="text-slate-600">{item.name}</span>
                <span className="font-medium text-slate-900">{currency} {item.amount}</span>
              </div>
            ))}
          </div>
          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Deductions</h3>
            {(currentPay.deductions || []).length === 0 ? (
              <p className="text-sm text-slate-400">No deduction details provided.</p>
            ) : currentPay.deductions.map((item, index) => (
              <div key={`${item.name}-${index}`} className="border-b border-slate-100 py-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">{item.name}</span>
                  <span className="font-medium text-slate-900">{currency} {item.amount}</span>
                </div>
                {item.calcDetails?.map((detail, detailIndex) => (
                  <p key={detailIndex} className="mt-1 text-xs text-slate-500">{detail}</p>
                ))}
                {item.subnote && <p className="mt-1 text-xs text-slate-500">{item.subnote}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {(currentPay.whatChangedSummary || currentPay.changes?.length > 0) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Payroll changes</h2>
          {currentPay.whatChangedSummary && (
            <p className="mt-2 text-sm text-slate-600">{currentPay.whatChangedSummary}</p>
          )}
          {currentPay.changes?.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs text-slate-500">
                  <tr>
                    <th className="py-2">Pay item</th>
                    <th className="py-2 text-right">Previous</th>
                    <th className="py-2 text-right">{currentPay.periodLabel}</th>
                    <th className="py-2 text-right">Effect</th>
                  </tr>
                </thead>
                <tbody>
                  {currentPay.changes.map((change, index) => (
                    <tr key={`${change.item}-${index}`} className="border-b border-slate-100">
                      <td className="py-2 text-slate-700">{change.item}</td>
                      <td className="py-2 text-right text-slate-600">{change.prevAmount}</td>
                      <td className="py-2 text-right font-medium text-slate-900">{change.currAmount}</td>
                      <td className="py-2 text-right text-slate-600">{change.effectText}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {(currentPay.formulaNote1 || currentPay.formulaNote2) && (
            <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
              {currentPay.formulaNote1 && <p>{currentPay.formulaNote1}</p>}
              {currentPay.formulaNote2 && <p className="mt-1">{currentPay.formulaNote2}</p>}
            </div>
          )}
        </section>
      )}

      <section className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="w-full">
          <h2 className="text-lg font-bold text-slate-900">Export payslip</h2>
          <p className="mt-1 text-sm text-slate-500">Choose the payroll details to include in your PDF.</p>
        </div>
        <button
          type="button"
          onClick={() => handleDownload("full")}
          disabled={downloadingType !== null}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          <LuFileText /> {downloadingType === "full" ? "Preparing..." : "Download full payslip"}
        </button>
        <button
          type="button"
          onClick={() => handleDownload("redacted")}
          disabled={downloadingType !== null}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <LuShieldCheck /> {downloadingType === "redacted" ? "Preparing..." : "Download summary"}
        </button>
        <button
          type="button"
          onClick={() => {
            setActionError("");
            setQuestionSubmitted(false);
            setShowQuestionModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
        >
          <LuDownload /> Ask payroll a question
        </button>
      </section>

      {showQuestionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Ask payroll a question</h2>
              <button type="button" aria-label="Close" onClick={() => setShowQuestionModal(false)}>
                <LuX />
              </button>
            </div>
            {questionSubmitted ? (
              <div className="py-5 text-center">
                <p className="font-semibold text-emerald-700">Question submitted.</p>
                <button type="button" className="mt-4 text-sm font-semibold text-sky-700" onClick={() => setShowQuestionModal(false)}>
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendQuestion} className="space-y-4">
                <label className="block text-xs font-semibold text-slate-700">
                  Category
                  <select
                    value={questionCategory}
                    onChange={(event) => setQuestionCategory(event.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Tax Withholding">Tax withholding</option>
                    <option value="Overtime Calculation">Overtime calculation</option>
                    <option value="Retirement Contribution">Retirement contribution</option>
                    <option value="Bank Account">Payment account</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Message
                  <textarea
                    required
                    rows={4}
                    value={questionMessage}
                    onChange={(event) => setQuestionMessage(event.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  disabled={questionSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  <LuSend /> {questionSubmitting ? "Submitting..." : "Submit question"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
