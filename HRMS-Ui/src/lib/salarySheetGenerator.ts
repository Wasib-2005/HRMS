import { jsPDF } from "jspdf";

export interface SalarySheetData {
  employeeName: string;
  employeeId?: string;
  designation?: string;
  department?: string;
  statementPeriod: string;
  payDate?: string;
  currency?: string;
  status?: "PAID" | "PENDING";
  netTakeHome: string;
  grossEarnings: string;
  totalDeductions: string;
  earnings: { name: string; amount: string }[];
  deductions: { name: string; amount: string }[];
  bankAccount?: string;
}

function createDocument(title: string, data: SalarySheetData) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const margin = 18;
  const pageWidth = 210;
  const contentWidth = pageWidth - margin * 2;
  const currency = data.currency ? ` (${data.currency})` : "";

  doc.setFillColor(0, 132, 244);
  doc.rect(margin, 15, contentWidth, 2, "F");
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(title, margin, 28);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Pay period: ${data.statementPeriod}`, margin, 36);
  if (data.payDate) doc.text(`Pay date: ${data.payDate}`, margin, 42);
  if (data.status) doc.text(`Status: ${data.status}`, pageWidth - margin, 36, { align: "right" });

  let y = 53;
  const addField = (label: string, value?: string) => {
    if (!value) return;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(71, 85, 105);
    doc.text(`${label}:`, margin, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(value, margin + 36, y);
    y += 7;
  };

  addField("Employee", data.employeeName);
  addField("Employee ID", data.employeeId);
  addField("Designation", data.designation);
  addField("Department", data.department);
  addField("Payment account", data.bankAccount);
  y += 5;

  const addSection = (sectionTitle: string, items: { name: string; amount: string }[]) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y - 5, contentWidth, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(sectionTitle, margin + 3, y);
    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    for (const item of items) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setTextColor(71, 85, 105);
      doc.text(doc.splitTextToSize(item.name, contentWidth - 45), margin + 3, y);
      doc.setTextColor(15, 23, 42);
      doc.text(`${item.amount}${currency}`, pageWidth - margin - 3, y, { align: "right" });
      y += 7;
    }
    y += 4;
  };

  addSection("Earnings", data.earnings);
  addSection("Deductions", data.deductions);

  if (y > 258) {
    doc.addPage();
    y = 20;
  }
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Gross earnings${currency}: ${data.grossEarnings}`, margin, y);
  y += 7;
  doc.text(`Total deductions${currency}: ${data.totalDeductions}`, margin, y);
  y += 9;
  doc.setFontSize(13);
  doc.text(`Net take-home${currency}: ${data.netTakeHome}`, margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Generated from the payroll record available in HRMS.", margin, 282);
  return doc;
}

function saveDocument(doc: jsPDF, prefix: string, data: SalarySheetData) {
  const safeName = data.employeeName.trim().replace(/[^a-zA-Z0-9_-]+/g, "_");
  const safePeriod = data.statementPeriod.trim().replace(/[^a-zA-Z0-9_-]+/g, "_");
  doc.save(`${prefix}_${safeName}_${safePeriod}.pdf`);
}

export function generateSalarySheetPdf(data: SalarySheetData) {
  saveDocument(createDocument("Payslip", data), "Payslip", data);
}

export function generateProofOfIncomePdf(data: SalarySheetData) {
  const doc = createDocument("Payroll Summary", data);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "This summary reflects the payroll record available in HRMS and is not an independent employment verification.",
    18,
    273,
    { maxWidth: 174 }
  );
  saveDocument(doc, "Payroll_Summary", data);
}
