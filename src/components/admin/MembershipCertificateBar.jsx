import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  FileCheck,
  Printer,
  Download,
  Mail,
  X,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  fetchCertificatePdfBlobApi,
  downloadCertificatePdfApi,
  getCertificatePdfUrl,
} from '../../services/applicationService';

/**
 * Reusable Admin action bar + Print/Preview modal for an approved member's Membership Certificate.
 * Supports Print (inline preview + native print dialog), Download PDF, and Resend Email.
 */
export function MembershipCertificateBar({
  targetId,
  memberId,
  email,
  onResend,
}) {
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const iframeRef = useRef(null);

  const certificateNo = memberId ? `MC-${memberId}` : '';
  const fileName = certificateNo
    ? `Membership_Certificate_${certificateNo}.pdf`
    : 'Membership_Certificate.pdf';
  const hasEmail = Boolean((email || '').trim());

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev.text === text ? { type: '', text: '' } : prev));
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!targetId || !memberId) return null;

  const openPrintPreview = async () => {
    try {
      setIsLoadingPreview(true);
      setFeedback({ type: '', text: '' });

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      const blob = await fetchCertificatePdfBlobApi(targetId, { download: false });
      const blobUrl = URL.createObjectURL(blob);
      setPreviewUrl(blobUrl);
      setIsModalOpen(true);
    } catch (err) {
      showFeedback('error', err.message || 'Failed to load membership certificate');
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
    }
  };

  const triggerIframePrint = () => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    } else {
      window.open(getCertificatePdfUrl(targetId, { download: false }), '_blank', 'noopener,noreferrer');
    }
  };

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      setFeedback({ type: '', text: '' });
      await downloadCertificatePdfApi(targetId, fileName);
      showFeedback('success', `Downloaded ${fileName}`);
    } catch (err) {
      showFeedback('error', err.message || 'Failed to download membership certificate');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleResend = async () => {
    if (!onResend || !hasEmail) return;
    try {
      setIsResending(true);
      setFeedback({ type: '', text: '' });
      const res = await onResend(targetId);
      showFeedback('success', res?.message || `Membership certificate email sent to ${email}`);
    } catch (err) {
      showFeedback('error', err.message || 'Failed to resend membership certificate email');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 sm:px-5 py-3.5 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <FileCheck className="w-4 h-4 text-amber-700" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                Membership Certificate
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 font-mono mt-0.5">
                <span className="whitespace-nowrap">
                  Cert No.: <strong className="text-slate-800">{certificateNo}</strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">•</span>
                <span className="whitespace-nowrap">
                  Folio No.: <strong className="text-slate-800">{memberId}</strong>
                </span>
                {!hasEmail && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">•</span>
                    <span className="text-amber-700 font-sans font-semibold whitespace-nowrap">
                      No email on file — use Print / Download
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isLoadingPreview}
              onClick={openPrintPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isLoadingPreview ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Printer className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isLoadingPreview ? 'Loading...' : 'Print Certificate'}</span>
            </button>

            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold transition-colors border border-blue-200 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Download className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              )}
              <span>{isDownloading ? 'Downloading...' : 'Download PDF'}</span>
            </button>

            {onResend && (
              <button
                type="button"
                disabled={isResending || !hasEmail}
                title={hasEmail ? `Resend certificate email to ${email}` : 'Member has no registered email address'}
                onClick={handleResend}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-colors border border-amber-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                {isResending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Mail className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                )}
                <span>{isResending ? 'Sending...' : 'Resend Email'}</span>
              </button>
            )}
          </div>
        </div>

        {feedback.text && (
          <div
            className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 border ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {isModalOpen &&
        previewUrl &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
              <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileCheck className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="text-sm font-black text-slate-900 truncate">
                    Membership Certificate ({certificateNo})
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getCertificatePdfUrl(targetId, { download: false })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-300 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Tab</span>
                  </a>

                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold border border-blue-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-700" />
                    <span>Download</span>
                  </button>

                  <button
                    type="button"
                    onClick={triggerIframePrint}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    onClick={closeModal}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors cursor-pointer"
                    title="Close Preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 bg-slate-200/70">
                <iframe
                  ref={iframeRef}
                  src={previewUrl}
                  title={`Membership Certificate ${certificateNo}`}
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
