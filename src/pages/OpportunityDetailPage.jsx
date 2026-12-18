import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Flag, CheckCircle2, Upload } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import {
  Button,
  Card,
  Modal,
  Textarea,
  Input,
  Select,
  VerifiedBadge,
  DemoIndicator,
  LoadingRows,
} from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import {
  getOpportunityById,
  getOrganisationById,
  getSavedOpportunities,
  toggleSaveOpportunity,
  submitApplication,
  submitReport,
  uploadProtectedFile,
} from '../firebase/services';
import { DEMO_OPPORTUNITIES, DEMO_ORGANISATIONS } from '../data/demoData';

export default function OpportunityDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { firebaseUser, userDoc, talentProfile } = useAuth();

  const [opportunity, setOpportunity] = useState(null);
  const [organisation, setOrganisation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [cvFileName, setCvFileName] = useState('');
  const [supportingDocUrl, setSupportingDocUrl] = useState('');
  const [supportingDocName, setSupportingDocName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading information');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSuccess, setReportSuccess] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        let opp = await getOpportunityById(id);
        if (!opp) {
          opp = DEMO_OPPORTUNITIES.find((d) => d.id === id) || null;
        }
        if (!active) return;
        setOpportunity(opp);

        if (opp?.organisationId) {
          let org = await getOrganisationById(opp.organisationId);
          if (!org) {
            org = DEMO_ORGANISATIONS.find((o) => o.id === opp.organisationId) || null;
          }
          if (active) setOrganisation(org);
        }

        if (firebaseUser && opp) {
          const savedList = await getSavedOpportunities(firebaseUser.uid);
          if (active) setSaved(savedList.some((s) => s.opportunityId === opp.id));
        }
      } catch {
        const fallback = DEMO_OPPORTUNITIES.find((d) => d.id === id) || null;
        if (active) setOpportunity(fallback);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, firebaseUser]);

  useEffect(() => {
    if (talentProfile?.cvUrl && !cvUrl) {
      setCvUrl(talentProfile.cvUrl);
      setCvFileName(talentProfile.cvFileName || 'Profile CV');
    }
  }, [talentProfile, cvUrl]);

  const handleCvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploading(true);
    setApplyError('');
    try {
      const uploaded = await uploadProtectedFile('users', firebaseUser.uid, file);
      setCvUrl(uploaded.url);
      setCvFileName(uploaded.name);
    } catch (err) {
      setApplyError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSupportUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploading(true);
    setApplyError('');
    try {
      const uploaded = await uploadProtectedFile('users', firebaseUser.uid, file);
      setSupportingDocUrl(uploaded.url);
      setSupportingDocName(uploaded.name);
    } catch (err) {
      setApplyError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleOpenApply = () => {
    if (!firebaseUser) {
      navigate('/login');
      return;
    }
    if (!firebaseUser.emailVerified) {
      navigate('/verify-email');
      return;
    }
    setApplyError('');
    setApplyOpen(true);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!opportunity || !firebaseUser) return;
    if (message.trim().length < 10) {
      setApplyError('Please write a brief application message (at least 10 characters).');
      return;
    }

    if (opportunity.isDemo && String(opportunity.id).startsWith('demo-')) {
      // Check if seeded in Firestore vs static showcase
      const liveCheck = await getOpportunityById(opportunity.id);
      if (!liveCheck) {
        setApplyError(
          'This is a static Demonstration Showcase listing. Sign in as Admin to seed demo records into Firestore, or apply to any live verified organisation listing.'
        );
        return;
      }
    }

    setSubmitting(true);
    setApplyError('');
    try {
      await submitApplication({
        opportunityId: opportunity.id,
        opportunityTitle: opportunity.title,
        opportunityCategory: opportunity.category,
        organisationId: opportunity.organisationId || '',
        organisationName: opportunity.organisationName,
        publisherId: opportunity.publisherId,
        applicantId: firebaseUser.uid,
        applicantName: talentProfile?.fullName || userDoc?.displayName || firebaseUser.displayName || 'Talent Applicant',
        applicantEmail: firebaseUser.email || '',
        message,
        cvUrl,
        cvFileName,
        supportingDocUrl,
        supportingDocName,
      });
      setApplyOpen(false);
      setApplySuccess('Your application has been submitted and is now visible in your Talent Dashboard.');
    } catch (err) {
      setApplyError(err.message || 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!firebaseUser) {
      navigate('/login');
      return;
    }
    await submitReport({
      reporterId: firebaseUser.uid,
      targetType: 'opportunity',
      targetId: opportunity.id,
      targetTitle: opportunity.title,
      reason: reportReason,
      details: reportDetails,
    });
    setReportOpen(false);
    setReportSuccess('Thank you. Your report has been logged for administrator review.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#687386] hover:text-[#172033] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Opportunities
        </Link>

        {loading ? (
          <LoadingRows count={3} />
        ) : !opportunity ? (
          <Card>
            <h1 className="text-xl font-semibold text-[#172033]">Opportunity Not Found</h1>
            <p className="text-sm text-[#687386] mt-2">
              This listing may have closed or been removed.
            </p>
          </Card>
        ) : (
          <>
            {applySuccess && (
              <div className="mb-6 p-4 bg-[#16A36A]/10 border border-[#16A36A]/30 rounded-lg flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-sm text-[#172033]">
                  <CheckCircle2 className="w-5 h-5 text-[#16A36A] shrink-0" />
                  <span>{applySuccess}</span>
                </div>
                <Link to="/dashboard/talent" className="text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap">
                  View My Applications
                </Link>
              </div>
            )}

            {reportSuccess && (
              <div className="mb-6 p-4 bg-white border border-[#E5EAF1] rounded-lg text-sm text-[#172033]">
                {reportSuccess}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-6">
                <Card>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#687386]">
                    <span className="font-semibold text-[#2563EB]">{opportunity.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opportunity.industry}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opportunity.workArrangement}</span>
                    <span aria-hidden="true">·</span>
                    <DemoIndicator isDemo={opportunity.isDemo} />
                  </div>

                  <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
                    {opportunity.title}
                  </h1>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[#172033] font-medium">
                    <span>{opportunity.organisationName}</span>
                    <VerifiedBadge verified={Boolean(opportunity.organisationVerified)} />
                  </div>

                  <div className="mt-6 pt-5 border-t border-[#E5EAF1] grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-[#687386]">Location</p>
                      <p className="font-medium text-[#172033] mt-0.5">{opportunity.location}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#687386]">Compensation</p>
                      <p className="font-medium text-[#172033] mt-0.5 tabular-nums">{opportunity.compensation}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#687386]">Duration</p>
                      <p className="font-medium text-[#172033] mt-0.5">{opportunity.duration || 'Flexible'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#687386]">Application Deadline</p>
                      <p className="font-medium text-[#172033] mt-0.5 tabular-nums">{opportunity.deadline}</p>
                    </div>
                  </div>
                </Card>

                <Card className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-[#172B45]">Role Overview</h2>
                    <p className="mt-2 text-sm text-[#172033] leading-relaxed whitespace-pre-line">
                      {opportunity.fullDescription}
                    </p>
                  </div>

                  {opportunity.responsibilities?.length > 0 && (
                    <div className="pt-5 border-t border-[#E5EAF1]">
                      <h3 className="text-base font-semibold text-[#172B45]">Key Responsibilities</h3>
                      <ul className="mt-3 space-y-2 text-sm text-[#172033] list-disc pl-5">
                        {opportunity.responsibilities.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {opportunity.requirements?.length > 0 && (
                    <div className="pt-5 border-t border-[#E5EAF1]">
                      <h3 className="text-base font-semibold text-[#172B45]">Requirements</h3>
                      <ul className="mt-3 space-y-2 text-sm text-[#172033] list-disc pl-5">
                        {opportunity.requirements.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {opportunity.requiredSkills?.length > 0 && (
                    <div className="pt-5 border-t border-[#E5EAF1]">
                      <h3 className="text-base font-semibold text-[#172B45]">Required Skills</h3>
                      <p className="mt-2 text-sm text-[#687386]">
                        {opportunity.requiredSkills.join('  ·  ')}
                      </p>
                    </div>
                  )}

                  {opportunity.benefits?.length > 0 && (
                    <div className="pt-5 border-t border-[#E5EAF1]">
                      <h3 className="text-base font-semibold text-[#172B45]">Benefits & Learning Outcomes</h3>
                      <ul className="mt-3 space-y-2 text-sm text-[#172033] list-disc pl-5">
                        {opportunity.benefits.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              </div>

              {/* Action Sidebar */}
              <div className="lg:col-span-4 space-y-5">
                <Card className="space-y-4">
                  <Button onClick={handleOpenApply} className="w-full" size="lg">
                    Apply for Opportunity
                  </Button>

                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={async () => {
                      if (!firebaseUser) return navigate('/login');
                      const res = await toggleSaveOpportunity(firebaseUser.uid, opportunity, saved);
                      setSaved(res);
                    }}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-current text-[#2563EB]' : ''}`} />
                    {saved ? 'Saved to Dashboard' : 'Save Opportunity'}
                  </Button>

                  <div className="pt-4 border-t border-[#E5EAF1] space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#687386]">Experience Level</span>
                      <span className="font-medium text-[#172033]">{opportunity.experienceLevel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#687386]">Working Hours</span>
                      <span className="font-medium text-[#172033]">{opportunity.workingHours || 'Standard'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#687386]">Country</span>
                      <span className="font-medium text-[#172033]">{opportunity.country}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="pt-3 border-t border-[#E5EAF1] w-full flex items-center justify-center gap-1.5 text-xs font-medium text-[#687386] hover:text-red-600"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report this opportunity
                  </button>
                </Card>

                {organisation && (
                  <Card>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-[#172B45]">{organisation.name}</h3>
                      <VerifiedBadge verified={organisation.verificationStatus === 'approved'} />
                    </div>
                    <p className="text-xs text-[#687386] mt-1">
                      {organisation.orgType} · {organisation.industry}
                    </p>
                    <p className="text-sm text-[#687386] mt-3 leading-relaxed">
                      {organisation.description}
                    </p>
                  </Card>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Application Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply: ${opportunity?.title || ''}`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          {applyError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
              {applyError}
            </div>
          )}

          <Textarea
            label="Application Message / Cover Note"
            required
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Explain your interest, relevant coursework or projects, and availability..."
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#172033]">
              CV / Resume
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#172033] bg-[#F4F6FA] border border-[#E5EAF1] rounded-md cursor-pointer hover:bg-[#E5EAF1]/50 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload PDF/DOC'}</span>
                <input type="file" accept=".pdf,.doc,.docx" onChange={handleCvUpload} className="hidden" />
              </label>
              <Input
                placeholder="Or paste CV / portfolio document URL (https://...)"
                value={cvUrl}
                onChange={(e) => {
                  setCvUrl(e.target.value);
                  setCvFileName('Attached CV Link');
                }}
                className="flex-1"
              />
            </div>
            {cvFileName && <p className="text-xs text-[#16A36A]">Attached: {cvFileName}</p>}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#172033]">
              Supporting Document (Optional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#172033] bg-[#F4F6FA] border border-[#E5EAF1] rounded-md cursor-pointer hover:bg-[#E5EAF1]/50 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
                <input type="file" accept=".pdf,.doc,.docx,.png,.jpg" onChange={handleSupportUpload} className="hidden" />
              </label>
              <Input
                placeholder="Or portfolio / transcript URL"
                value={supportingDocUrl}
                onChange={(e) => {
                  setSupportingDocUrl(e.target.value);
                  setSupportingDocName('Supporting Link');
                }}
                className="flex-1"
              />
            </div>
            {supportingDocName && <p className="text-xs text-[#16A36A]">Attached: {supportingDocName}</p>}
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || uploading}>
              {submitting ? 'Submitting...' : 'Submit Application'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report Opportunity">
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <Select
            label="Reason"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          >
            <option value="Misleading information">Misleading information</option>
            <option value="Suspected scam or unpaid fee request">Suspected scam or fee request</option>
            <option value="Inappropriate or discriminatory content">Inappropriate content</option>
            <option value="Duplicate or expired listing">Duplicate or expired listing</option>
          </Select>
          <Textarea
            label="Additional Details"
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Provide context for our moderation team..."
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
