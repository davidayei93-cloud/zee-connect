import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  ShieldCheck,
  Briefcase,
  PlusCircle,
  Users,
  UserCheck,
  FolderKanban,
  ClipboardList,
  CheckSquare,
  Award,
  UserPlus,
  MessageSquare,
  Bell,
  Settings,
  Upload,
  ExternalLink,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Button,
  Card,
  Input,
  Textarea,
  Select,
  Modal,
  StatusTag,
  VerifiedBadge,
  EmptyState,
  LoadingRows,
} from '../../components/ui/Primitives';
import { MessagesPanel, NotificationsPanel } from '../../components/dashboards/SharedDashboardModules';
import { useAuth } from '../../context/AuthContext';
import {
  saveOrganisationProfile,
  submitVerificationRequest,
  getPublisherOpportunities,
  createOpportunity,
  updateOpportunityStatus,
  getApplicationsForPublisher,
  updateApplicationStatus,
  getTalentProfile,
  getInternshipProgrammes,
  createInternshipProgramme,
  enrollInternParticipant,
  getProgrammeParticipants,
  getInternshipTasks,
  createInternshipTask,
  reviewTaskAsSupervisor,
  recalculateParticipantProgress,
  getTaskSubmissions,
  submitEvaluationAndIssueCertificate,
  getOrgMembers,
  inviteOrgMember,
  removeOrgMember,
  startOrGetConversation,
  uploadProtectedFile,
} from '../../firebase/services';
import {
  ORG_TYPES,
  OPPORTUNITY_CATEGORIES,
  INDUSTRIES,
  EXPERIENCE_LEVELS,
  WORK_ARRANGEMENTS,
} from '../../firebase/blueprintConstraints';

export default function OrganisationDashboard() {
  const {
    firebaseUser,
    userDoc,
    organisationProfile,
    notifications,
    refreshProfile,
    refreshNotifications,
  } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [members, setMembers] = useState([]);
  const [notice, setNotice] = useState('');

  // Organisation profile & verification forms
  const [orgForm, setOrgForm] = useState({
    name: '',
    orgType: 'Startup',
    industry: '',
    website: '',
    officialEmail: '',
    country: '',
    location: '',
    description: '',
  });
  const [verRegNum, setVerRegNum] = useState('');
  const [verDocUrl, setVerDocUrl] = useState('');
  const [verDocName, setVerDocName] = useState('');
  const [verNotes, setVerNotes] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Create opportunity form
  const [oppForm, setOppForm] = useState({
    title: '',
    category: 'Internship',
    industry: INDUSTRIES[0],
    country: '',
    location: '',
    workArrangement: 'Remote',
    isPaid: true,
    compensation: '',
    experienceLevel: 'Student / Entry',
    duration: '12 weeks',
    workingHours: '25 hrs / week',
    deadline: '2027-04-30',
    shortDescription: '',
    fullDescription: '',
    responsibilitiesText: '',
    requirementsText: '',
    skillsText: '',
    benefitsText: '',
  });

  // Applicant inspection modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [applicantProfile, setApplicantProfile] = useState(null);
  const [appNotes, setAppNotes] = useState('');
  const [enrollModalApp, setEnrollModalApp] = useState(null);
  const [enrollProgId, setEnrollProgId] = useState('');

  // Create programme & task & evaluation forms
  const [progForm, setProgForm] = useState({
    title: '',
    supervisorName: '',
    category: 'Internship',
    startDate: new Date().toISOString().slice(0, 10),
    expectedEndDate: '2027-05-30',
    description: '',
  });
  const [taskForm, setTaskForm] = useState({
    participantId: '',
    title: '',
    deadline: '2027-03-15',
    description: '',
  });
  const [evalForm, setEvalForm] = useState({
    participantId: '',
    rating: 5,
    competenciesText: 'Delivery, Communication, Problem Solving',
    summary: '',
    approvedCompletion: true,
  });
  const [inviteForm, setInviteForm] = useState({ fullName: '', email: '', memberRole: 'supervisor' });

  const isVerified = organisationProfile?.verificationStatus === 'approved';

  const loadAll = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [opps, apps, progs, parts, allTasks, subs, mems] = await Promise.all([
        getPublisherOpportunities(firebaseUser.uid),
        getApplicationsForPublisher(firebaseUser.uid),
        getInternshipProgrammes(firebaseUser.uid),
        getProgrammeParticipants(firebaseUser.uid, 'organisation'),
        getInternshipTasks(firebaseUser.uid, 'organisation'),
        getTaskSubmissions(firebaseUser.uid, 'organisation'),
        getOrgMembers(firebaseUser.uid),
      ]);
      setOpportunities(opps);
      setApplications(apps);
      setProgrammes(progs);
      setParticipants(parts);
      setTasks(allTasks);
      setSubmissions(subs);
      setMembers(mems);
      if (progs.length > 0 && !enrollProgId) setEnrollProgId(progs[0].id);
      if (parts.length > 0 && !taskForm.participantId) {
        setTaskForm((f) => ({ ...f, participantId: parts[0].id }));
        setEvalForm((f) => ({ ...f, participantId: parts[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (organisationProfile) {
      setOrgForm({
        name: organisationProfile.name || '',
        orgType: organisationProfile.orgType || 'Startup',
        industry: organisationProfile.industry || '',
        website: organisationProfile.website || '',
        officialEmail: organisationProfile.officialEmail || '',
        country: organisationProfile.country || '',
        location: organisationProfile.location || '',
        description: organisationProfile.description || '',
      });
    }
  }, [organisationProfile]);

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    await saveOrganisationProfile(
      firebaseUser.uid,
      organisationProfile?.id || `org_${firebaseUser.uid}`,
      orgForm,
      Boolean(organisationProfile)
    );
    await refreshProfile();
    setNotice('Organisation profile updated.');
  };

  const handleVerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploadingDoc(true);
    try {
      const up = await uploadProtectedFile('verifications', firebaseUser.uid, file);
      setVerDocUrl(up.url);
      setVerDocName(up.name);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    if (!organisationProfile) return;
    await submitVerificationRequest({
      targetType: 'organisation',
      targetId: organisationProfile.id,
      submittedBy: firebaseUser.uid,
      targetName: organisationProfile.name,
      registrationNumber: verRegNum,
      documentUrl: verDocUrl,
      documentName: verDocName,
      notes: verNotes,
    });
    await refreshProfile();
    setNotice('Verification credentials submitted for administrator review.');
  };

  const handleCreateOpp = async (e) => {
    e.preventDefault();
    if (!isVerified) {
      setNotice('Your organisation must be verified by an administrator before publishing opportunities.');
      return;
    }
    await createOpportunity({
      publisherType: 'organisation',
      organisationId: organisationProfile.id,
      organisationName: organisationProfile.name,
      publisherId: firebaseUser.uid,
      ...oppForm,
      responsibilities: oppForm.responsibilitiesText.split('\n').map((s) => s.trim()).filter(Boolean),
      requirements: oppForm.requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
      requiredSkills: oppForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      benefits: oppForm.benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
    });
    setNotice('Opportunity published to the Zee Connect marketplace.');
    setOppForm((f) => ({ ...f, title: '', shortDescription: '', fullDescription: '' }));
    await loadAll();
    setActiveTab('opportunities');
  };

  const openApplicantModal = async (app) => {
    setSelectedApp(app);
    setAppNotes(app.privateNotes || '');
    setApplicantProfile(null);
    try {
      const tp = await getTalentProfile(app.applicantId);
      setApplicantProfile(tp);
    } catch {
      setApplicantProfile(null);
    }
  };

  const handleEnrollIntern = async (e) => {
    e.preventDefault();
    if (!enrollModalApp || !enrollProgId) return;
    const prog = programmes.find((p) => p.id === enrollProgId);
    if (!prog) return;
    await enrollInternParticipant({
      programmeId: prog.id,
      programmeTitle: prog.title,
      organisationId: organisationProfile.id,
      organisationName: organisationProfile.name,
      ownerId: firebaseUser.uid,
      supervisorId: prog.supervisorId || firebaseUser.uid,
      supervisorName: prog.supervisorName,
      talentId: enrollModalApp.applicantId,
      talentName: enrollModalApp.applicantName,
      applicationId: enrollModalApp.id,
      startDate: prog.startDate,
      expectedEndDate: prog.expectedEndDate,
    });
    setEnrollModalApp(null);
    setNotice(`${enrollModalApp.applicantName} enrolled in "${prog.title}".`);
    await loadAll();
    setActiveTab('interns');
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Organisation Profile', icon: Building2 },
    { id: 'verification', label: 'Verification Status', icon: ShieldCheck },
    { id: 'opportunities', label: 'Opportunities', icon: Briefcase, count: opportunities.length },
    { id: 'create-opp', label: 'Create Opportunity', icon: PlusCircle },
    { id: 'applications', label: 'Applications', icon: Users, count: applications.length },
    { id: 'shortlisted', label: 'Shortlisted Candidates', icon: UserCheck, count: applications.filter((a) => a.status === 'shortlisted').length },
    { id: 'programmes', label: 'Active Programmes', icon: FolderKanban, count: programmes.length },
    { id: 'interns', label: 'Intern Management', icon: ClipboardList, count: participants.length },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, count: tasks.length },
    { id: 'evaluations', label: 'Evaluations & Certificates', icon: Award },
    { id: 'team', label: 'Team Management', icon: UserPlus, count: members.length },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'notifications', label: 'Notifications', icon: Bell, count: notifications.filter((n) => !n.read).length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const currentNav = navItems.find((n) => n.id === activeTab);

  return (
    <DashboardLayout
      title={currentNav?.label || 'Overview'}
      roleLabel={organisationProfile?.name || 'Organisation Workspace'}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        isVerified ? (
          <Button size="sm" onClick={() => setActiveTab('create-opp')}>
            Post Opportunity
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setActiveTab('verification')}>
            Complete Verification
          </Button>
        )
      }
    >
      {notice && (
        <div className="mb-5 p-3.5 bg-white border border-[#2563EB]/30 rounded-md text-sm text-[#172033] flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs font-medium text-[#2563EB]">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <LoadingRows count={4} />
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-[#172B45]">{organisationProfile?.name}</h2>
                    <VerifiedBadge verified={isVerified} />
                  </div>
                  <p className="text-sm text-[#687386] mt-0.5">
                    {organisationProfile?.orgType} · {organisationProfile?.industry}
                  </p>
                </div>
                <StatusTag status={organisationProfile?.verificationStatus || 'not_submitted'} />
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Published Opportunities</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{opportunities.length}</p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Total Applications</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{applications.length}</p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Shortlisted</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">
                    {applications.filter((a) => a.status === 'shortlisted').length}
                  </p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Active Interns</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">
                    {participants.filter((p) => p.status === 'active').length}
                  </p>
                </Card>
              </div>
            </div>
          )}

          {/* ORGANISATION PROFILE */}
          {activeTab === 'profile' && (
            <Card>
              <form onSubmit={handleSaveOrg} className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
                  <h2 className="text-lg font-semibold text-[#172B45]">Organisation Profile</h2>
                  <Button type="submit">Save Changes</Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Organisation Name" required value={orgForm.name} onChange={(e) => setOrgForm((f) => ({ ...f, name: e.target.value }))} />
                  <Select label="Type" value={orgForm.orgType} onChange={(e) => setOrgForm((f) => ({ ...f, orgType: e.target.value }))}>
                    {ORG_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                  <Input label="Industry" required value={orgForm.industry} onChange={(e) => setOrgForm((f) => ({ ...f, industry: e.target.value }))} />
                  <Input label="Official Email" type="email" required value={orgForm.officialEmail} onChange={(e) => setOrgForm((f) => ({ ...f, officialEmail: e.target.value }))} />
                  <Input label="Website" value={orgForm.website} onChange={(e) => setOrgForm((f) => ({ ...f, website: e.target.value }))} />
                  <Input label="Country" required value={orgForm.country} onChange={(e) => setOrgForm((f) => ({ ...f, country: e.target.value }))} />
                </div>
                <Textarea label="Description" required rows={4} value={orgForm.description} onChange={(e) => setOrgForm((f) => ({ ...f, description: e.target.value }))} />
              </form>
            </Card>
          )}

          {/* VERIFICATION STATUS */}
          {activeTab === 'verification' && (
            <Card className="space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#E5EAF1]">
                <div>
                  <h2 className="text-lg font-semibold text-[#172B45]">Organisation Verification</h2>
                  <p className="text-xs text-[#687386] mt-0.5">
                    Publishing opportunities is locked until administrators approve your verification submission.
                  </p>
                </div>
                <StatusTag status={organisationProfile?.verificationStatus || 'not_submitted'} />
              </div>

              {organisationProfile?.verificationNote && (
                <div className="p-3.5 bg-[#F4F6FA] border border-[#E5EAF1] rounded-md text-xs text-[#172033]">
                  Administrator Note: {organisationProfile.verificationNote}
                </div>
              )}

              {!isVerified && (
                <form onSubmit={handleSubmitVerification} className="space-y-4">
                  <Input
                    label="Registration / Incorporation / Charity Number"
                    required
                    value={verRegNum}
                    onChange={(e) => setVerRegNum(e.target.value)}
                    placeholder="e.g. Company Reg #1428910"
                  />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#172033]">Supporting Document</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#F4F6FA] border border-[#E5EAF1] rounded-md cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingDoc ? 'Uploading...' : 'Upload Registration PDF'}</span>
                        <input type="file" accept=".pdf,.png,.jpg" onChange={handleVerUpload} className="hidden" />
                      </label>
                      <Input
                        placeholder="Or paste verification document URL"
                        value={verDocUrl}
                        onChange={(e) => setVerDocUrl(e.target.value)}
                        className="flex-1"
                      />
                    </div>
                    {verDocName && <p className="text-xs text-[#16A36A]">Attached: {verDocName}</p>}
                  </div>
                  <Textarea
                    label="Verification Notes"
                    rows={3}
                    value={verNotes}
                    onChange={(e) => setVerNotes(e.target.value)}
                    placeholder="Provide official website domain or signatory details for our verification team..."
                  />
                  <Button type="submit" disabled={uploadingDoc}>
                    Submit Verification for Review
                  </Button>
                </form>
              )}
            </Card>
          )}

          {/* OPPORTUNITIES LIST */}
          {activeTab === 'opportunities' && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#172B45]">Organisation Opportunities</h2>
                <Button size="sm" onClick={() => setActiveTab('create-opp')} disabled={!isVerified}>
                  New Listing
                </Button>
              </div>
              {opportunities.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No opportunities published"
                  description={
                    isVerified
                      ? 'Create your first opportunity listing to attract emerging talent.'
                      : 'Complete organisation verification before publishing opportunities.'
                  }
                />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {opportunities.map((opp) => (
                    <div key={opp.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <Link to={`/opportunities/${opp.id}`} className="text-sm font-semibold text-[#172033] hover:text-[#2563EB]">
                          {opp.title}
                        </Link>
                        <p className="text-xs text-[#687386] mt-0.5 tabular-nums">
                          {opp.category} · {opp.workArrangement} · Deadline {opp.deadline}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <StatusTag status={opp.status} />
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={async () => {
                            await updateOpportunityStatus(opp.id, opp.status === 'published' ? 'closed' : 'published');
                            await loadAll();
                          }}
                        >
                          {opp.status === 'published' ? 'Close' : 'Reopen'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* CREATE OPPORTUNITY */}
          {activeTab === 'create-opp' && (
            <Card>
              {!isVerified ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="Verification Required to Publish"
                  description="For applicant safety, organisations must be approved by a platform administrator before publishing opportunities."
                  action={<Button onClick={() => setActiveTab('verification')}>Go to Verification</Button>}
                />
              ) : (
                <form onSubmit={handleCreateOpp} className="space-y-4">
                  <h2 className="text-lg font-semibold text-[#172B45]">Publish New Opportunity</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Opportunity Title" required value={oppForm.title} onChange={(e) => setOppForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Remote Frontend Developer Internship" />
                    <Select label="Category" value={oppForm.category} onChange={(e) => setOppForm((f) => ({ ...f, category: e.target.value }))}>
                      {OPPORTUNITY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </Select>
                    <Select label="Industry" value={oppForm.industry} onChange={(e) => setOppForm((f) => ({ ...f, industry: e.target.value }))}>
                      {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                    </Select>
                    <Select label="Work Arrangement" value={oppForm.workArrangement} onChange={(e) => setOppForm((f) => ({ ...f, workArrangement: e.target.value }))}>
                      {WORK_ARRANGEMENTS.map((w) => <option key={w} value={w}>{w}</option>)}
                    </Select>
                    <Input label="Country" required value={oppForm.country} onChange={(e) => setOppForm((f) => ({ ...f, country: e.target.value }))} />
                    <Input label="Location / City" required value={oppForm.location} onChange={(e) => setOppForm((f) => ({ ...f, location: e.target.value }))} />
                    <Select label="Paid Status" value={oppForm.isPaid ? 'paid' : 'unpaid'} onChange={(e) => setOppForm((f) => ({ ...f, isPaid: e.target.value === 'paid' }))}>
                      <option value="paid">Paid / Stipend</option>
                      <option value="unpaid">Unpaid / Volunteer</option>
                    </Select>
                    <Input label="Compensation Info" required value={oppForm.compensation} onChange={(e) => setOppForm((f) => ({ ...f, compensation: e.target.value }))} placeholder="$1,200 / month stipend" />
                    <Select label="Experience Level" value={oppForm.experienceLevel} onChange={(e) => setOppForm((f) => ({ ...f, experienceLevel: e.target.value }))}>
                      {EXPERIENCE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </Select>
                    <Input label="Application Deadline" type="date" required value={oppForm.deadline} onChange={(e) => setOppForm((f) => ({ ...f, deadline: e.target.value }))} />
                    <Input label="Duration" value={oppForm.duration} onChange={(e) => setOppForm((f) => ({ ...f, duration: e.target.value }))} />
                    <Input label="Working Hours" value={oppForm.workingHours} onChange={(e) => setOppForm((f) => ({ ...f, workingHours: e.target.value }))} />
                  </div>
                  <Textarea label="Short Summary (max 320 chars)" required rows={2} value={oppForm.shortDescription} onChange={(e) => setOppForm((f) => ({ ...f, shortDescription: e.target.value }))} />
                  <Textarea label="Full Description" required rows={4} value={oppForm.fullDescription} onChange={(e) => setOppForm((f) => ({ ...f, fullDescription: e.target.value }))} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Textarea label="Responsibilities (one per line)" rows={3} value={oppForm.responsibilitiesText} onChange={(e) => setOppForm((f) => ({ ...f, responsibilitiesText: e.target.value }))} />
                    <Textarea label="Requirements (one per line)" rows={3} value={oppForm.requirementsText} onChange={(e) => setOppForm((f) => ({ ...f, requirementsText: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Required Skills (comma-separated)" value={oppForm.skillsText} onChange={(e) => setOppForm((f) => ({ ...f, skillsText: e.target.value }))} />
                    <Input label="Benefits (one per line)" value={oppForm.benefitsText} onChange={(e) => setOppForm((f) => ({ ...f, benefitsText: e.target.value }))} />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit">Publish Opportunity</Button>
                  </div>
                </form>
              )}
            </Card>
          )}

          {/* APPLICATIONS & SHORTLISTED */}
          {(activeTab === 'applications' || activeTab === 'shortlisted') && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">
                {activeTab === 'shortlisted' ? 'Shortlisted Candidates' : 'Incoming Applications'}
              </h2>
              {(() => {
                const rows =
                  activeTab === 'shortlisted'
                    ? applications.filter((a) => a.status === 'shortlisted')
                    : applications;
                if (rows.length === 0) {
                  return (
                    <EmptyState
                      icon={Users}
                      title="No applicants to display"
                      description="Applications submitted by talents for your opportunities will appear here."
                    />
                  );
                }
                return (
                  <div className="divide-y divide-[#E5EAF1]">
                    {rows.map((app) => (
                      <div key={app.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#172033]">{app.applicantName}</p>
                          <p className="text-xs text-[#687386] mt-0.5">
                            Applied for <strong className="text-[#172033]">{app.opportunityTitle}</strong>
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <StatusTag status={app.status} />
                          <Button size="sm" variant="secondary" onClick={() => openApplicantModal(app)}>
                            Review Candidate
                          </Button>
                          {app.status === 'accepted' && (
                            <Button
                              size="sm"
                              variant="navy"
                              onClick={() => setEnrollModalApp(app)}
                            >
                              Enroll as Intern
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </Card>
          )}

          {/* ACTIVE PROGRAMMES */}
          {activeTab === 'programmes' && (
            <div className="space-y-6">
              <Card>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!isVerified) return setNotice('Verify your organisation first.');
                    await createInternshipProgramme({
                      organisationId: organisationProfile.id,
                      organisationName: organisationProfile.name,
                      ownerId: firebaseUser.uid,
                      supervisorId: firebaseUser.uid,
                      ...progForm,
                    });
                    setProgForm((f) => ({ ...f, title: '', description: '' }));
                    setNotice('Internship programme created.');
                    await loadAll();
                  }}
                  className="space-y-4"
                >
                  <h2 className="text-base font-semibold text-[#172B45]">Create Structured Internship Programme</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Programme Title" required value={progForm.title} onChange={(e) => setProgForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Frontend Engineering Cohort" />
                    <Input label="Assigned Supervisor Name" required value={progForm.supervisorName} onChange={(e) => setProgForm((f) => ({ ...f, supervisorName: e.target.value }))} placeholder="e.g. Sarah Jenkins" />
                    <Input label="Start Date" type="date" required value={progForm.startDate} onChange={(e) => setProgForm((f) => ({ ...f, startDate: e.target.value }))} />
                    <Input label="Expected Completion Date" type="date" required value={progForm.expectedEndDate} onChange={(e) => setProgForm((f) => ({ ...f, expectedEndDate: e.target.value }))} />
                  </div>
                  <Textarea label="Programme Overview" rows={2} value={progForm.description} onChange={(e) => setProgForm((f) => ({ ...f, description: e.target.value }))} />
                  <Button type="submit" disabled={!isVerified}>Create Programme</Button>
                </form>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-[#172B45] mb-4">Your Internship Programmes</h2>
                {programmes.length === 0 ? (
                  <p className="text-sm text-[#687386]">No programmes created yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5EAF1]">
                    {programmes.map((p) => (
                      <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#172033]">{p.title}</p>
                          <p className="text-xs text-[#687386] tabular-nums">
                            Supervisor: {p.supervisorName} · {p.startDate} to {p.expectedEndDate}
                          </p>
                        </div>
                        <StatusTag status={p.status} />
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* INTERN MANAGEMENT */}
          {activeTab === 'interns' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Enrolled Interns</h2>
              {participants.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No active interns enrolled"
                  description="Accept an applicant in Applications and enroll them into an internship programme to unlock their workspace."
                />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {participants.map((p) => (
                    <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">{p.talentName}</p>
                        <p className="text-xs text-[#687386] mt-0.5 tabular-nums">
                          {p.programmeTitle} · Progress: {p.progressPercent || 0}%
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusTag status={p.status} />
                        <Link
                          to={`/workspace/${p.id}`}
                          className="px-3.5 py-2 text-xs font-medium text-white bg-[#172B45] rounded-md"
                        >
                          Manage Workspace
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-6">
              <Card>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const part = participants.find((p) => p.id === taskForm.participantId);
                    if (!part) return setNotice('Select an enrolled intern first.');
                    await createInternshipTask({
                      programmeId: part.programmeId,
                      participantId: part.id,
                      organisationId: part.organisationId,
                      ownerId: firebaseUser.uid,
                      talentId: part.talentId,
                      title: taskForm.title,
                      deadline: taskForm.deadline,
                      description: taskForm.description,
                    });
                    setTaskForm((f) => ({ ...f, title: '', description: '' }));
                    setNotice('Task assigned to intern.');
                    await loadAll();
                  }}
                  className="space-y-4"
                >
                  <h2 className="text-base font-semibold text-[#172B45]">Assign Internship Task</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Select label="Intern" value={taskForm.participantId} onChange={(e) => setTaskForm((f) => ({ ...f, participantId: e.target.value }))}>
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>{p.talentName} ({p.programmeTitle})</option>
                      ))}
                    </Select>
                    <Input label="Task Title" required value={taskForm.title} onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))} />
                    <Input label="Deadline" type="date" required value={taskForm.deadline} onChange={(e) => setTaskForm((f) => ({ ...f, deadline: e.target.value }))} />
                  </div>
                  <Textarea label="Instructions" rows={2} value={taskForm.description} onChange={(e) => setTaskForm((f) => ({ ...f, description: e.target.value }))} />
                  <Button type="submit" disabled={participants.length === 0}>Assign Task</Button>
                </form>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-[#172B45] mb-4">Assigned Tasks & Submissions</h2>
                {tasks.length === 0 ? (
                  <p className="text-sm text-[#687386]">No tasks assigned yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5EAF1]">
                    {tasks.map((t) => {
                      const taskSubs = submissions.filter((s) => s.taskId === t.id);
                      return (
                        <div key={t.id} className="py-4 space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#172033]">{t.title}</p>
                              <p className="text-xs text-[#687386] tabular-nums">Deadline: {t.deadline}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusTag status={t.status} />
                              {t.status !== 'completed' && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={async () => {
                                      await reviewTaskAsSupervisor(t, 'revision_requested', 'Please refine and resubmit.');
                                      await recalculateParticipantProgress(t.participantId, firebaseUser.uid);
                                      await loadAll();
                                    }}
                                  >
                                    Request Revision
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="success"
                                    onClick={async () => {
                                      await reviewTaskAsSupervisor(t, 'completed', 'Approved by supervisor.');
                                      await recalculateParticipantProgress(t.participantId, firebaseUser.uid);
                                      await loadAll();
                                    }}
                                  >
                                    Approve Complete
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                          {taskSubs.map((sub) => (
                            <div key={sub.id} className="p-3 bg-[#F4F6FA] rounded-md text-xs text-[#172033]">
                              <p><strong>Submission:</strong> {sub.summary}</p>
                              {sub.workUrl && (
                                <a href={sub.workUrl} target="_blank" rel="noreferrer" className="text-[#2563EB] hover:underline inline-flex items-center gap-1 mt-1">
                                  Open submitted work <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* EVALUATIONS & CERTIFICATES */}
          {activeTab === 'evaluations' && (
            <Card>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const part = participants.find((p) => p.id === evalForm.participantId);
                  if (!part) return setNotice('Select an enrolled intern first.');
                  const res = await submitEvaluationAndIssueCertificate({
                    targetType: 'internship',
                    programmeId: part.programmeId,
                    participantRecordId: part.id,
                    evaluatorId: firebaseUser.uid,
                    evaluatorName: part.supervisorName || organisationProfile.name,
                    issuerName: organisationProfile.name,
                    talentId: part.talentId,
                    talentName: part.talentName,
                    programmeTitle: part.programmeTitle,
                    programmeCategory: 'Internship',
                    startDate: part.startDate,
                    rating: evalForm.rating,
                    competencies: evalForm.competenciesText.split(',').map((s) => s.trim()).filter(Boolean),
                    summary: evalForm.summary,
                    approvedCompletion: evalForm.approvedCompletion,
                  });
                  setEvalForm((f) => ({ ...f, summary: '' }));
                  setNotice(
                    res.certificateId
                      ? `Evaluation recorded and Certificate ${res.certificateId} issued.`
                      : 'Evaluation recorded.'
                  );
                  await loadAll();
                }}
                className="space-y-4"
              >
                <h2 className="text-lg font-semibold text-[#172B45]">Final Evaluation & Certificate Issuance</h2>
                <p className="text-xs text-[#687386]">
                  Approving completion validates the participant record, generates a unique Certificate ID, and publishes a verifiable credential.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select label="Intern Participant" value={evalForm.participantId} onChange={(e) => setEvalForm((f) => ({ ...f, participantId: e.target.value }))}>
                    {participants.map((p) => (
                      <option key={p.id} value={p.id}>{p.talentName} — {p.programmeTitle}</option>
                    ))}
                  </Select>
                  <Select label="Performance Rating" value={evalForm.rating} onChange={(e) => setEvalForm((f) => ({ ...f, rating: Number(e.target.value) }))}>
                    <option value={5}>5 — Outstanding</option>
                    <option value={4}>4 — Exceeds Expectations</option>
                    <option value={3}>3 — Meets Expectations</option>
                    <option value={2}>2 — Needs Improvement</option>
                    <option value={1}>1 — Unsatisfactory</option>
                  </Select>
                </div>
                <Input label="Demonstrated Competencies (comma-separated)" value={evalForm.competenciesText} onChange={(e) => setEvalForm((f) => ({ ...f, competenciesText: e.target.value }))} />
                <Textarea label="Final Evaluation Summary" required rows={4} value={evalForm.summary} onChange={(e) => setEvalForm((f) => ({ ...f, summary: e.target.value }))} placeholder="Summarize technical delivery, collaboration, and growth..." />
                <label className="flex items-center gap-2 text-sm text-[#172033]">
                  <input
                    type="checkbox"
                    checked={evalForm.approvedCompletion}
                    onChange={(e) => setEvalForm((f) => ({ ...f, approvedCompletion: e.target.checked }))}
                  />
                  <span>Confirm programme completion and issue verified Certificate</span>
                </label>
                <Button type="submit" disabled={participants.length === 0}>
                  Submit Evaluation & Issue Certificate
                </Button>
              </form>
            </Card>
          )}

          {/* TEAM MANAGEMENT */}
          {activeTab === 'team' && (
            <div className="space-y-6">
              <Card>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await inviteOrgMember({
                      organisationId: organisationProfile.id,
                      ownerId: firebaseUser.uid,
                      ...inviteForm,
                    });
                    setInviteForm({ fullName: '', email: '', memberRole: 'supervisor' });
                    setNotice('Team member invitation recorded.');
                    await loadAll();
                  }}
                  className="space-y-4"
                >
                  <h2 className="text-base font-semibold text-[#172B45]">Invite Team Member</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input label="Full Name" required value={inviteForm.fullName} onChange={(e) => setInviteForm((f) => ({ ...f, fullName: e.target.value }))} />
                    <Input label="Work Email" type="email" required value={inviteForm.email} onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))} />
                    <Select label="Role" value={inviteForm.memberRole} onChange={(e) => setInviteForm((f) => ({ ...f, memberRole: e.target.value }))}>
                      <option value="supervisor">Supervisor</option>
                      <option value="recruiter">Recruiter</option>
                    </Select>
                  </div>
                  <Button type="submit">Send Invite</Button>
                </form>
              </Card>
              <Card>
                <h2 className="text-base font-semibold text-[#172B45] mb-3">Team Members</h2>
                {members.length === 0 ? (
                  <p className="text-sm text-[#687386]">No additional members invited yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5EAF1]">
                    {members.map((m) => (
                      <div key={m.id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-[#172033]">{m.fullName || m.email}</p>
                          <p className="text-xs text-[#687386]">{m.email} · {m.memberRole}</p>
                        </div>
                        <Button size="sm" variant="secondary" onClick={async () => { await removeOrgMember(m.id); await loadAll(); }}>
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {activeTab === 'messages' && (
            <MessagesPanel currentUser={firebaseUser} displayName={organisationProfile?.name || userDoc?.displayName} />
          )}

          {activeTab === 'notifications' && (
            <NotificationsPanel notifications={notifications} onRefresh={refreshNotifications} />
          )}

          {activeTab === 'settings' && (
            <Card className="space-y-3">
              <h2 className="text-lg font-semibold text-[#172B45]">Organisation Account Settings</h2>
              <p className="text-sm text-[#687386]">Signed in as {firebaseUser?.email}</p>
              <p className="text-sm text-[#687386]">Organisation ID: <span className="font-mono text-[#172033]">{organisationProfile?.id}</span></p>
            </Card>
          )}
        </>
      )}

      {/* Candidate Review Modal */}
      <Modal
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={`Applicant: ${selectedApp?.applicantName || ''}`}
      >
        {selectedApp && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#687386]">Role: <strong>{selectedApp.opportunityTitle}</strong></span>
              <StatusTag status={selectedApp.status} />
            </div>

            <div className="p-3.5 bg-[#F4F6FA] rounded-md border border-[#E5EAF1]">
              <p className="text-xs font-semibold text-[#687386] mb-1">Cover Message</p>
              <p className="text-sm text-[#172033] whitespace-pre-line">{selectedApp.message}</p>
            </div>

            {applicantProfile && (
              <div className="p-3.5 bg-white rounded-md border border-[#E5EAF1] space-y-1.5 text-xs">
                <p><strong>Location:</strong> {applicantProfile.location}, {applicantProfile.country}</p>
                <p><strong>Level:</strong> {applicantProfile.experienceLevel}</p>
                {applicantProfile.skills?.length > 0 && (
                  <p><strong>Skills:</strong> {applicantProfile.skills.join(', ')}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {selectedApp.cvUrl && (
                <a href={selectedApp.cvUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
                  Open Attached CV <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {selectedApp.supportingDocUrl && (
                <a href={selectedApp.supportingDocUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
                  Open Supporting Doc <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <Textarea
              label="Private Recruitment Notes (only visible to your organisation)"
              rows={3}
              value={appNotes}
              onChange={(e) => setAppNotes(e.target.value)}
            />

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {['under_review', 'shortlisted', 'interview', 'accepted', 'rejected'].map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={st === 'accepted' ? 'success' : st === 'rejected' ? 'danger' : 'secondary'}
                  onClick={async () => {
                    await updateApplicationStatus(selectedApp, st, appNotes);
                    setSelectedApp(null);
                    await loadAll();
                  }}
                >
                  {st.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </Button>
              ))}
              <Button
                size="sm"
                variant="navy"
                onClick={async () => {
                  await startOrGetConversation({
                    currentUserId: firebaseUser.uid,
                    currentUserName: organisationProfile.name,
                    otherUserId: selectedApp.applicantId,
                    otherUserName: selectedApp.applicantName,
                    subject: selectedApp.opportunityTitle,
                  });
                  setSelectedApp(null);
                  setActiveTab('messages');
                }}
              >
                Message Candidate
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Enroll Intern Modal */}
      <Modal
        open={Boolean(enrollModalApp)}
        onClose={() => setEnrollModalApp(null)}
        title={`Enroll Intern: ${enrollModalApp?.applicantName || ''}`}
      >
        <form onSubmit={handleEnrollIntern} className="space-y-4">
          {programmes.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-[#687386]">
                Create an Internship Programme first in Active Programmes before enrolling this candidate.
              </p>
              <Button
                onClick={() => {
                  setEnrollModalApp(null);
                  setActiveTab('programmes');
                }}
              >
                Go to Active Programmes
              </Button>
            </div>
          ) : (
            <>
              <Select
                label="Select Internship Programme"
                value={enrollProgId}
                onChange={(e) => setEnrollProgId(e.target.value)}
              >
                {programmes.map((p) => (
                  <option key={p.id} value={p.id}>{p.title} (Supervisor: {p.supervisorName})</option>
                ))}
              </Select>
              <div className="flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setEnrollModalApp(null)}>Cancel</Button>
                <Button type="submit">Confirm Enrollment</Button>
              </div>
            </>
          )}
        </form>
      </Modal>
    </DashboardLayout>
  );
}
