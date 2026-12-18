import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  ShieldCheck,
  Award,
  Briefcase,
  FileText,
  Flag,
  BarChart3,
  History,
  Settings,
  CheckCircle2,
  Database,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Button,
  Card,
  Input,
  StatusTag,
  EmptyState,
  LoadingRows,
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import {
  adminFetchCollection,
  adminReviewVerification,
  adminModerateOpportunity,
  adminToggleUserSuspension,
  adminResolveReport,
  adminRevokeCertificate,
  adminGrantAdminAccess,
  adminSeedDemoRecords,
} from '../../firebase/services';
import { FIREBASE_CONSOLE_GUIDE } from '../../firebase/config';

export default function AdminDashboard() {
  const { firebaseUser } = useAuth();
  const [activeTab, setActiveTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const [users, setUsers] = useState([]);
  const [organisations, setOrganisations] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [reports, setReports] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [reviewNotes, setReviewNotes] = useState({});
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [u, o, m, v, opp, app, rep, cert, logs] = await Promise.all([
        adminFetchCollection('users', 80),
        adminFetchCollection('organisations', 80),
        adminFetchCollection('mentorProfiles', 80),
        adminFetchCollection('verificationSubmissions', 80),
        adminFetchCollection('opportunities', 80),
        adminFetchCollection('applications', 80),
        adminFetchCollection('reports', 80),
        adminFetchCollection('certificates', 80),
        adminFetchCollection('auditLogs', 80),
      ]);
      setUsers(u);
      setOrganisations(o);
      setMentors(m);
      setVerifications(v);
      setOpportunities(opp);
      setApplications(app);
      setReports(rep);
      setCertificates(cert);
      setAuditLogs(logs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const orgVerifications = verifications.filter((v) => v.targetType === 'organisation');
  const mentorVerifications = verifications.filter((v) => v.targetType === 'mentor');

  const navItems = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'org-verification', label: 'Organisation Verification', icon: ShieldCheck, count: orgVerifications.filter((v) => v.status === 'pending_review').length },
    { id: 'mentor-verification', label: 'Mentor Verification', icon: Award, count: mentorVerifications.filter((v) => v.status === 'pending_review').length },
    { id: 'users', label: 'Users', icon: Users, count: users.length },
    { id: 'organisations', label: 'Organisations', icon: Building2, count: organisations.length },
    { id: 'opportunities', label: 'Opportunities', icon: Briefcase, count: opportunities.length },
    { id: 'applications', label: 'Applications', icon: FileText, count: applications.length },
    { id: 'reports', label: 'Reports', icon: Flag, count: reports.filter((r) => r.status === 'open').length },
    { id: 'certificates', label: 'Certificates', icon: CheckCircle2, count: certificates.length },
    { id: 'audit-logs', label: 'Audit Logs', icon: History, count: auditLogs.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const currentNav = navItems.find((n) => n.id === activeTab);

  return (
    <DashboardLayout
      title={currentNav?.label || 'Analytics'}
      roleLabel="Platform Administration"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            const res = await adminSeedDemoRecords(firebaseUser.uid);
            setNotice(
              res.alreadySeeded
                ? 'Demonstration marketplace records were already seeded in Firestore.'
                : `Seeded ${res.count} clearly labelled demonstration records into Firestore.`
            );
            await loadAll();
          }}
        >
          <Database className="w-3.5 h-3.5" />
          Seed Demo Data
        </Button>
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
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Registered Users</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{users.length}</p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Organisations</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{organisations.length}</p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Published Opportunities</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{opportunities.length}</p>
                </Card>
                <Card padding="p-5">
                  <p className="text-xs text-[#687386]">Issued Certificates</p>
                  <p className="text-2xl font-bold text-[#172B45] mt-1 tabular-nums">{certificates.length}</p>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <h2 className="text-base font-semibold text-[#172B45] mb-3">Verification Queue</h2>
                  <p className="text-sm text-[#687386] tabular-nums">
                    Pending Organisation Reviews: <strong>{orgVerifications.filter((v) => v.status === 'pending_review').length}</strong>
                  </p>
                  <p className="text-sm text-[#687386] mt-1 tabular-nums">
                    Pending Mentor Reviews: <strong>{mentorVerifications.filter((v) => v.status === 'pending_review').length}</strong>
                  </p>
                </Card>
                <Card>
                  <h2 className="text-base font-semibold text-[#172B45] mb-3">Moderation & Integrity</h2>
                  <p className="text-sm text-[#687386] tabular-nums">
                    Open Reports: <strong>{reports.filter((r) => r.status === 'open').length}</strong>
                  </p>
                  <p className="text-sm text-[#687386] mt-1 tabular-nums">
                    Total Applications: <strong>{applications.length}</strong>
                  </p>
                </Card>
              </div>
            </div>
          )}

          {(activeTab === 'org-verification' || activeTab === 'mentor-verification') && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">
                {activeTab === 'org-verification'
                  ? 'Organisation Verification Requests'
                  : 'Mentor Verification Requests'}
              </h2>
              {(() => {
                const list = activeTab === 'org-verification' ? orgVerifications : mentorVerifications;
                if (list.length === 0) {
                  return (
                    <EmptyState
                      icon={ShieldCheck}
                      title="No verification submissions"
                      description="Submitted credentials from organisations and mentors will appear here for approval."
                    />
                  );
                }
                return (
                  <div className="divide-y divide-[#E5EAF1]">
                    {list.map((sub) => (
                      <div key={sub.id} className="py-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[#172033]">{sub.targetName}</p>
                            <p className="text-xs text-[#687386] mt-0.5">
                              {sub.registrationNumber ? `Reg #: ${sub.registrationNumber} · ` : ''}
                              {sub.notes || 'Verification review request'}
                            </p>
                            {sub.documentUrl && (
                              <a
                                href={sub.documentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-medium text-[#2563EB] hover:underline inline-block mt-1"
                              >
                                Inspect Submitted Document
                              </a>
                            )}
                          </div>
                          <StatusTag status={sub.status} />
                        </div>

                        {sub.status === 'pending_review' && (
                          <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <input
                              type="text"
                              placeholder="Optional reviewer note..."
                              value={reviewNotes[sub.id] || ''}
                              onChange={(e) => setReviewNotes((p) => ({ ...p, [sub.id]: e.target.value }))}
                              className="flex-1 px-3 py-1.5 text-xs border border-[#E5EAF1] rounded-md"
                            />
                            <Button
                              size="sm"
                              variant="success"
                              onClick={async () => {
                                await adminReviewVerification({
                                  submission: sub,
                                  decision: 'approved',
                                  reviewNotes: reviewNotes[sub.id] || 'Approved by administrator.',
                                  adminId: firebaseUser.uid,
                                });
                                setNotice(`Approved ${sub.targetName}.`);
                                await loadAll();
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={async () => {
                                await adminReviewVerification({
                                  submission: sub,
                                  decision: 'rejected',
                                  reviewNotes: reviewNotes[sub.id] || 'Please provide official registration documents.',
                                  adminId: firebaseUser.uid,
                                });
                                setNotice(`Rejected ${sub.targetName}.`);
                                await loadAll();
                              }}
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </Card>
          )}

          {activeTab === 'users' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Platform Users</h2>
              <div className="divide-y divide-[#E5EAF1]">
                {users.map((u) => (
                  <div key={u.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#172033]">{u.displayName}</p>
                      <p className="text-xs text-[#687386]">
                        {u.email} · Role: <span className="capitalize">{u.role}</span> · UID:{' '}
                        <span className="font-mono">{u.uid}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <StatusTag status={u.accountStatus} />
                      <Button
                        size="sm"
                        variant={u.accountStatus === 'suspended' ? 'secondary' : 'danger'}
                        onClick={async () => {
                          await adminToggleUserSuspension(u, firebaseUser.uid);
                          await loadAll();
                        }}
                      >
                        {u.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === 'organisations' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Registered Organisations</h2>
              <div className="divide-y divide-[#E5EAF1]">
                {organisations.map((org) => (
                  <div key={org.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#172033]">{org.name}</p>
                      <p className="text-xs text-[#687386]">
                        {org.orgType} · {org.industry} · {org.country}
                        {org.isDemo ? ' · Demo Record' : ''}
                      </p>
                    </div>
                    <StatusTag status={org.verificationStatus} />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === 'opportunities' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Moderate Opportunities</h2>
              <div className="divide-y divide-[#E5EAF1]">
                {opportunities.map((opp) => (
                  <div key={opp.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#172033]">{opp.title}</p>
                      <p className="text-xs text-[#687386]">
                        {opp.organisationName} · {opp.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusTag status={opp.status} />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await adminModerateOpportunity(
                            opp,
                            opp.status === 'published' ? 'removed' : 'published',
                            firebaseUser.uid
                          );
                          await loadAll();
                        }}
                      >
                        {opp.status === 'published' ? 'Remove' : 'Restore'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === 'applications' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Platform Applications</h2>
              <div className="divide-y divide-[#E5EAF1]">
                {applications.map((app) => (
                  <div key={app.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#172033]">
                        {app.applicantName} → {app.opportunityTitle}
                      </p>
                      <p className="text-xs text-[#687386]">{app.organisationName}</p>
                    </div>
                    <StatusTag status={app.status} />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === 'reports' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Moderation Reports</h2>
              {reports.length === 0 ? (
                <EmptyState icon={Flag} title="No open reports" description="Flagged opportunities or accounts will appear here." />
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {reports.map((rep) => (
                    <div key={rep.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">
                          [{rep.targetType}] {rep.targetTitle || rep.targetId}
                        </p>
                        <p className="text-xs text-[#687386] mt-0.5">{rep.reason} — {rep.details}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusTag status={rep.status} />
                        {rep.status === 'open' && (
                          <>
                            <Button
                              size="sm"
                              variant="success"
                              onClick={async () => {
                                await adminResolveReport(rep, 'resolved', 'Reviewed and resolved.', firebaseUser.uid);
                                await loadAll();
                              }}
                            >
                              Resolve
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={async () => {
                                await adminResolveReport(rep, 'dismissed', 'No policy violation found.', firebaseUser.uid);
                                await loadAll();
                              }}
                            >
                              Dismiss
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'certificates' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Issued Certificates Registry</h2>
              {certificates.length === 0 ? (
                <p className="text-sm text-[#687386]">No certificates issued in Firestore yet.</p>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {certificates.map((cert) => (
                    <div key={cert.certificateId} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#172033]">
                          {cert.participantName} — {cert.programmeTitle}
                        </p>
                        <p className="text-xs text-[#687386] font-mono">
                          {cert.certificateId} · Issuer: {cert.issuerName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusTag status={cert.status} />
                        <Link
                          to={`/verify/${cert.certificateId}`}
                          className="text-xs font-medium text-[#2563EB] hover:underline"
                        >
                          Verify Page
                        </Link>
                        {cert.status === 'valid' && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={async () => {
                              await adminRevokeCertificate(cert, 'Revoked during admin audit', firebaseUser.uid);
                              await loadAll();
                            }}
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'audit-logs' && (
            <Card>
              <h2 className="text-base font-semibold text-[#172B45] mb-4">Security & Activity Audit Logs</h2>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-[#687386]">No audit events recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-[#172B45]">{log.action}</span>
                        <span className="text-[#687386]"> — {log.summary}</span>
                      </div>
                      <span className="font-mono text-[#687386] shrink-0">Actor: {log.actorId}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <Card>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await adminGrantAdminAccess({
                      targetUid: newAdminUid,
                      targetEmail: newAdminEmail,
                      adminId: firebaseUser.uid,
                    });
                    setNewAdminUid('');
                    setNewAdminEmail('');
                    setNotice('Administrator privileges granted in admins collection.');
                  }}
                  className="space-y-4"
                >
                  <h2 className="text-base font-semibold text-[#172B45]">Grant Administrator Access</h2>
                  <p className="text-xs text-[#687386]">
                    Only existing administrators can add records to the trusted <code className="font-mono">admins</code> collection.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Target User UID" required value={newAdminUid} onChange={(e) => setNewAdminUid(e.target.value)} placeholder="Firebase Auth UID" />
                    <Input label="Target Email" type="email" required value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} />
                  </div>
                  <Button type="submit">Add Administrator</Button>
                </form>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-semibold text-[#172B45]">Firebase Configuration Checklist</h2>
                <ul className="list-disc pl-5 text-xs text-[#687386] space-y-1">
                  {FIREBASE_CONSOLE_GUIDE.adminSetupSteps.map((s, i) => <li key={i}>{s}</li>)}
                  {FIREBASE_CONSOLE_GUIDE.storageSteps.map((s, i) => <li key={`st-${i}`}>{s}</li>)}
                </ul>
              </Card>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
