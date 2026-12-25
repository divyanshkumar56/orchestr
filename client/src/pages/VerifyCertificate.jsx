import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  Calendar,
  Clock,
  ShieldAlert,
  Award,
  Copy,
  Check,
  ArrowLeft,
} from "lucide-react";
import api, { errMsg } from "../api/client";
import Logo from "../components/Logo";
import { Spinner } from "../components/ui";
import { fmtDateTime, fmtRange } from "../utils/format";

export default function VerifyCertificate() {
  const { registrationId } = useParams();
  const [searchParams] = useSearchParams();
  const codeParam = searchParams.get("code") || "";

  const [loading, setLoading] = useState(true);
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get(`/certificates/verify/${registrationId}`, {
          params: codeParam ? { code: codeParam } : undefined,
        });
        if (active) setCertificate(res.data.certificate);
      } catch (err) {
        if (active) setError(errMsg(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [registrationId, codeParam]);

  function handleCopyLink() {
    const url = certificate
      ? `${window.location.origin}/verify/${certificate.registrationId}?code=${certificate.verificationCode}`
      : window.location.href;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-carbon-950 px-4 py-12">
      <div className="w-full max-w-xl">
        {/* Brand Header */}
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo size={32} />
            <div>
              <p className="font-display text-base font-bold leading-none text-zinc-100">
                Orchestr
              </p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                Certificate Verification
              </p>
            </div>
          </Link>

          <Link to="/login" className="btn btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" /> Portal
          </Link>
        </div>

        {/* Verification Card */}
        <div className="glass p-7 sm:p-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12">
              <Spinner className="h-6 w-6 text-amber-400" />
              <p className="text-xs text-zinc-400">Verifying cryptographic signature...</p>
            </div>
          ) : error || !certificate ? (
            <div className="flex flex-col items-center py-6 text-center">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <h1 className="text-xl font-bold text-zinc-100">Certificate Not Verified</h1>
              <p className="mt-2 max-w-md text-sm text-rose-300">
                {error || "This certificate could not be verified against campus attendance records."}
              </p>
              <p className="mt-4 break-all font-mono text-xs text-zinc-500">
                Ref: {registrationId}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Verified Banner */}
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Authentic Attendance Record
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    Verified against official Orchestr door QR check-in logs and HMAC-SHA256 signature.
                  </p>
                </div>
              </div>

              {/* Attendee & Event */}
              <div className="py-1 text-center">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-zinc-500">
                  Awarded To
                </p>
                <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-100">
                  {certificate.studentName}
                </h1>
                <p className="mt-1 text-xs font-medium text-amber-300">
                  {certificate.department} Department
                </p>

                <div className="mt-6 space-y-3 rounded-xl border border-zinc-800 bg-carbon-950/70 p-4 text-left text-xs">
                  <div className="flex items-start gap-2.5">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Event
                      </p>
                      <p className="text-sm font-semibold text-zinc-100">{certificate.eventTitle}</p>
                      <p className="text-zinc-400">Hosted by {certificate.clubName}</p>
                    </div>
                  </div>

                  <div className="grid gap-3 border-t border-zinc-800/80 pt-3 sm:grid-cols-2">
                    <div className="flex items-start gap-2">
                      <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Venue
                        </p>
                        <p className="font-medium text-zinc-200">
                          {certificate.venueName}
                          {certificate.venueBuilding ? ` (${certificate.venueBuilding})` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Schedule
                        </p>
                        <p className="font-medium text-zinc-200">
                          {fmtRange(certificate.eventStartTime, certificate.eventEndTime)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 sm:col-span-2">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Verified Door Check-In
                        </p>
                        <p className="font-medium text-emerald-300">
                          {fmtDateTime(certificate.checkedInAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cryptographic Verification Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-carbon-950/70 px-4 py-3">
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    HMAC-SHA256 Verification ID
                  </p>
                  <p className="font-mono text-sm font-semibold text-zinc-100">
                    {certificate.verificationCode}
                  </p>
                </div>
                <button type="button" onClick={handleCopyLink} className="btn btn-ghost btn-sm">
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Verify Link
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
