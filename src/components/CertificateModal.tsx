import React from 'react';
import { Award, Download, Printer, ShieldCheck, X } from 'lucide-react';

interface CertificateModalProps {
  open: boolean;
  onClose: () => void;
  fullName: string;
  score: number;
  completionDate: string;
  verificationId: string;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  open,
  onClose,
  fullName,
  score,
  completionDate,
  verificationId,
}) => {
  if (!open) return null;

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1130;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer & inner borders
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 68, canvas.width - 136, canvas.height - 136);

    // Header brand
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CYBERGUARD NG', canvas.width / 2, 160);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "DM Sans", sans-serif';
    ctx.fillText('NIGERIAN & AFRICAN CYBERSECURITY AWARENESS INITIATIVE', canvas.width / 2, 205);

    // Main title
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 60px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Certificate of Cyber Hygiene', canvas.width / 2, 320);

    // Divider line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(480, 360);
    ctx.lineTo(1120, 360);
    ctx.stroke();

    // Recipient intro
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '400 26px "DM Sans", sans-serif';
    ctx.fillText('This credential is proudly awarded to', canvas.width / 2, 435);

    // Recipient Full Name
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 64px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(fullName, canvas.width / 2, 530);

    // Description
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '400 24px "DM Sans", sans-serif';
    ctx.fillText(
      'for completing all four core defense modules (Password Hygiene & 2FA, BVN/SIM Swap Protection,',
      canvas.width / 2,
      620
    );
    ctx.fillText(
      'WhatsApp & Social Engineering Defense, and Public Wi-Fi Security) and achieving Cyber Resilient standing.',
      canvas.width / 2,
      660
    );

    // Metrics boxes
    const boxY = 755;
    const boxH = 140;
    const drawStatBox = (x: number, w: number, label: string, val: string, valColor: string) => {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x, boxY, w, boxH);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, boxY, w, boxH);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 20px "DM Sans", sans-serif';
      ctx.fillText(label, x + w / 2, boxY + 48);

      ctx.fillStyle = valColor;
      ctx.font = 'bold 34px "JetBrains Mono", monospace';
      ctx.fillText(val, x + w / 2, boxY + 100);
    };

    drawStatBox(140, 400, 'CYBER RESILIENCE SCORE', `${score} / 100`, '#10B981');
    drawStatBox(600, 400, 'COMPLETION DATE', completionDate, '#F8FAFC');
    drawStatBox(1060, 400, 'VERIFICATION ID', verificationId, '#38BDF8');

    // Footer
    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 20px "DM Sans", sans-serif';
    ctx.fillText('Issued by CyberGuard NG · Verified Digital Defense Credential', canvas.width / 2, 995);

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    const safeSlug = fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'learner';
    link.download = `CyberGuard-NG-Certificate-${safeSlug}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-title"
    >
      <div className="w-full max-w-4xl rounded-xl bg-[#1E293B] border border-[#334155] p-5 sm:p-6 shadow-2xl space-y-5">
        {/* Modal Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#10B981]" />
            <h2 id="certificate-title" className="text-base font-semibold text-slate-50">
              Cyber Hygiene Certificate of Completion
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F172A] border border-[#334155] text-slate-100 text-xs font-medium hover:border-[#38BDF8] transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#38BDF8]" />
              <span>Download Image (PNG)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate preview"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Surface */}
        <div
          id="certificate-print-area"
          className="rounded-xl bg-[#0F172A] border-2 border-[#334155] p-6 sm:p-10 relative"
        >
          <div className="border border-[#38BDF8]/50 rounded-lg p-6 sm:p-10 text-center space-y-6">
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-xl bg-[#1E293B] border border-[#38BDF8]/40 flex items-center justify-center">
                <ShieldCheck className="w-7 h-7 text-[#38BDF8]" />
              </div>
              <div className="text-sm font-bold tracking-widest text-[#38BDF8] font-display">
                CYBERGUARD NG
              </div>
              <div className="text-xs text-slate-400">
                Cybersecurity Awareness & Phishing Defense Credential
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl sm:text-4xl font-bold text-slate-50 font-display tracking-tight">
                Certificate of Cyber Hygiene
              </h3>
              <p className="text-xs sm:text-sm text-slate-400">
                This certifies that
              </p>
            </div>

            <div className="py-2 border-y border-[#334155]/80 max-w-xl mx-auto">
              <div className="text-2xl sm:text-4xl font-bold text-[#38BDF8] font-display tracking-tight">
                {fullName}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
              has successfully completed all 4 core defense modules—Password Hygiene & 2FA, Mobile Banking & BVN/SIM Swap Protection, WhatsApp & Social Engineering Defense, and Safe Public Wi-Fi—and demonstrated Cyber Resilient judgment across simulated threat assessments.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-left">
              <div className="rounded-lg bg-[#1E293B] border border-[#334155] p-4">
                <div className="text-xs text-slate-400">Cyber Resilience Score</div>
                <div className="font-mono-code text-xl font-bold text-[#10B981] mt-1 tabular-nums">
                  {score} / 100
                </div>
              </div>
              <div className="rounded-lg bg-[#1E293B] border border-[#334155] p-4">
                <div className="text-xs text-slate-400">Completion Date</div>
                <div className="font-mono-code text-base font-semibold text-slate-100 mt-1 tabular-nums">
                  {completionDate}
                </div>
              </div>
              <div className="rounded-lg bg-[#1E293B] border border-[#334155] p-4">
                <div className="text-xs text-slate-400">Verification ID</div>
                <div className="font-mono-code text-base font-semibold text-[#38BDF8] mt-1 tabular-nums">
                  {verificationId}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
