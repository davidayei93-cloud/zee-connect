import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ShieldCheck, XCircle, Search, Download, Award } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { Button, Card, StatusTag } from '../components/ui/Primitives';
import { getCertificateById } from '../firebase/services';
import { DEMO_CERTIFICATES } from '../data/demoData';
import { downloadCertificatePdf } from '../utils/certificatePdf';

export default function VerifyCertificatePage() {
  const { certificateId: routeCertId } = useParams();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(routeCertId || '');
  const [certificate, setCertificate] = useState(null);
  const [searchedId, setSearchedId] = useState(routeCertId || '');
  const [loading, setLoading] = useState(Boolean(routeCertId));

  const performLookup = async (code) => {
    const clean = String(code || '').trim();
    if (!clean) return;
    setLoading(true);
    setSearchedId(clean);
    try {
      let found = await getCertificateById(clean);
      if (!found) {
        found = DEMO_CERTIFICATES.find((c) => c.certificateId.toUpperCase() === clean.toUpperCase()) || null;
      }
      setCertificate(found);
    } catch {
      const demo = DEMO_CERTIFICATES.find((c) => c.certificateId.toUpperCase() === clean.toUpperCase()) || null;
      setCertificate(demo);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCertId) {
      setInputCode(routeCertId);
      performLookup(routeCertId);
    }
  }, [routeCertId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = inputCode.trim();
    if (!clean) return;
    navigate(`/verify/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#172B45] tracking-tight">
            Certificate Verification
          </h1>
          <p className="text-sm text-[#687386] mt-1.5">
            Enter a Zee Connect Certificate ID to verify its authenticity, issuing organisation or mentor, and completion status.
          </p>
        </div>

        <Card className="mb-6">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#687386] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="Enter Certificate ID (e.g. ZC-2026-DEMO-1042)"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono border border-[#E5EAF1] rounded-md focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <Button type="submit">Verify Credential</Button>
          </form>
          <p className="text-xs text-[#687386] mt-3">
            Sample demonstration credential:{' '}
            <button
              type="button"
              onClick={() => navigate('/verify/ZC-2026-DEMO-1042')}
              className="font-mono text-[#2563EB] hover:underline"
            >
              ZC-2026-DEMO-1042
            </button>
          </p>
        </Card>

        {loading && (
          <Card>
            <p className="text-sm text-[#687386]">Checking credential registry...</p>
          </Card>
        )}

        {!loading && searchedId && !certificate && (
          <Card>
            <div className="flex items-start gap-3">
              <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-semibold text-[#172033]">Certificate Not Found</h2>
                <p className="text-sm text-[#687386] mt-1">
                  No verified certificate matches ID <span className="font-mono text-[#172033]">{searchedId}</span>. Confirm the ID or contact the issuing organisation.
                </p>
              </div>
            </div>
          </Card>
        )}

        {!loading && certificate && (
          <Card className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5EAF1]">
              <div className="flex items-center gap-3">
                {certificate.status === 'revoked' ? (
                  <XCircle className="w-7 h-7 text-red-600 shrink-0" />
                ) : (
                  <ShieldCheck className="w-7 h-7 text-[#16A36A] shrink-0" />
                )}
                <div>
                  <h2 className="text-xl font-bold text-[#172B45]">
                    {certificate.status === 'revoked' ? 'Certificate Revoked' : 'Valid Verified Certificate'}
                  </h2>
                  <p className="text-xs font-mono text-[#687386] mt-0.5">
                    ID: {certificate.certificateId}
                    {certificate.isDemo ? ' · Demo Credential' : ''}
                  </p>
                </div>
              </div>
              <StatusTag status={certificate.status} label={certificate.status === 'revoked' ? 'Revoked' : 'Valid'} />
            </div>

            {certificate.status === 'revoked' && certificate.revokedReason && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                Revocation Note: {certificate.revokedReason}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <p className="text-xs text-[#687386]">Recipient</p>
                <p className="font-semibold text-[#172033] mt-0.5">{certificate.participantName}</p>
              </div>
              <div>
                <p className="text-xs text-[#687386]">Issued By</p>
                <p className="font-semibold text-[#172033] mt-0.5">
                  {certificate.issuerName} ({certificate.issuerType === 'mentor' ? 'Verified Mentor' : 'Verified Organisation'})
                </p>
              </div>
              <div>
                <p className="text-xs text-[#687386]">Programme</p>
                <p className="font-semibold text-[#172033] mt-0.5">{certificate.programmeTitle}</p>
              </div>
              <div>
                <p className="text-xs text-[#687386]">Category</p>
                <p className="font-semibold text-[#172033] mt-0.5">{certificate.programmeCategory}</p>
              </div>
              <div>
                <p className="text-xs text-[#687386]">Programme Dates</p>
                <p className="font-medium text-[#172033] mt-0.5 tabular-nums">
                  {certificate.startDate} to {certificate.completionDate}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#687386]">Date of Issuance</p>
                <p className="font-medium text-[#172033] mt-0.5 tabular-nums">{certificate.issuedAt}</p>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E5EAF1] flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs text-[#687386]">
                <Award className="w-4 h-4 text-[#2563EB]" />
                <span>Authenticated via Zee Connect Verification Registry</span>
              </div>
              <Button variant="navy" size="sm" onClick={() => downloadCertificatePdf(certificate)}>
                <Download className="w-4 h-4" />
                Download PDF
              </Button>
            </div>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
