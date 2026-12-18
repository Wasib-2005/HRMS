import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payslip | EuITSols HRMS",
};

export default function PayslipPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Payslip</h2>
        <p className="text-xs text-slate-500">
          View and download your monthly payslips
        </p>
      </div>
      <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center text-slate-600 text-base font-medium">
        Coming soon
      </div>
    </div>
  );
}
