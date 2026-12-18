import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, ExternalLink, Download, Award, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import {
  Button,
  Card,
  Input,
  Textarea,
  StatusTag,
  LoadingRows,
} from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import {
  getParticipantRecord,
  getInternshipTasks,
  getTaskSubmissions,
  updateTaskAsIntern,
  submitTaskWork,
  reviewTaskAsSupervisor,
  recalculateParticipantProgress,
  getCertificateById,
  getEvaluationsForUser,
  uploadProtectedFile,
} from '../firebase/services';
import { downloadCertificatePdf } from '../utils/certificatePdf';

export default function InternshipWorkspacePage() {
  const { participantId } = useParams();
  const { firebaseUser, isAdmin } = useAuth();

  const [participant, setParticipant] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [certificate, setCertificate] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  // Intern submission state keyed by taskId
  const [subSummary, setSubSummary] = useState({});
  const [subUrl, setSubUrl] = useState({});
  const [subFileName, setSubFileName] = useState({});
  const [uploadingTask, setUploadingTask] = useState('');
  const [feedbackDraft, setFeedbackDraft] = useState({});

  const loadWorkspace = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const part = await getParticipantRecord(participantId);
      setParticipant(part);
      if (!part) return;

      const isSupervisor = part.ownerId === firebaseUser.uid || part.supervisorId === firebaseUser.uid;
      const role = isSupervisor ? 'organisation' : 'talent';

      const [allTasks, allSubs, evals] = await Promise.all([
        getInternshipTasks(isSupervisor ? part.ownerId : part.talentId, role),
        getTaskSubmissions(isSupervisor ? part.ownerId : part.talentId, role),
        getEvaluationsForUser(part.talentId, 'talentId'),
      ]);

      setTasks(allTasks.filter((t) => t.participantId === participantId));
      setSubmissions(allSubs);
      setEvaluations(evals.filter((e) => e.participantRecordId === participantId));

      if (part.certificateId) {
        const cert = await getCertificateById(part.certificateId);
        setCertificate(cert);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [participantId, firebaseUser?.uid]);

  const isSupervisor =
    participant &&
    firebaseUser &&
    (participant.ownerId === firebaseUser.uid || participant.supervisorId === firebaseUser.uid || isAdmin);
  const isIntern = participant && firebaseUser && participant.talentId === firebaseUser.uid;

  const handleFileUpload = async (taskId, e) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploadingTask(taskId);
    try {
      const up = await uploadProtectedFile('submissions', firebaseUser.uid, file);
      setSubUrl((p) => ({ ...p, [taskId]: up.url }));
      setSubFileName((p) => ({ ...p, [taskId]: up.name }));
    } catch (err) {
      setNotice(err.message);
    } finally {
      setUploadingTask('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
        <Link
          to={isSupervisor ? '/dashboard/organisation' : '/dashboard/talent'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#687386] hover:text-[#172033]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {notice && (
          <div className="p-3.5 bg-white border border-[#2563EB]/30 rounded-md text-sm text-[#172033]">
            {notice}
          </div>
        )}

        {loading ? (
          <LoadingRows count={3} />
        ) : !participant || (!isIntern && !isSupervisor) ? (
          <Card>
            <h1 className="text-xl font-bold text-[#172B45]">Workspace Access Restricted</h1>
            <p className="text-sm text-[#687386] mt-2">
              Only the assigned intern and programme supervisor can access this internship workspace.
            </p>
          </Card>
        ) : (
          <>
            <Card className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#2563EB]">{participant.organisationName}</p>
                  <h1 className="text-2xl font-bold text-[#172B45] mt-0.5">{participant.programmeTitle}</h1>
                  <p className="text-sm text-[#687386] mt-1">
                    Intern: <strong className="text-[#172033]">{participant.talentName}</strong> · Supervisor:{' '}
                    <strong className="text-[#172033]">{participant.supervisorName}</strong>
                  </p>
                </div>
                <StatusTag status={participant.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E5EAF1] text-sm">
                <div>
                  <p className="text-xs text-[#687386]">Start Date</p>
                  <p className="font-medium text-[#172033] tabular-nums">{participant.startDate}</p>
                </div>
                <div>
                  <p className="text-xs text-[#687386]">Expected Completion</p>
                  <p className="font-medium text-[#172033] tabular-nums">{participant.expectedEndDate}</p>
                </div>
                <div>
                  <p className="text-xs text-[#687386]">Completion Progress</p>
                  <p className="font-semibold text-[#16A36A] tabular-nums">{participant.progressPercent || 0}%</p>
                </div>
              </div>
            </Card>

            {certificate && (
              <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
                <div className="flex items-center gap-3">
                  <Award className="w-7 h-7 text-[#16A36A] shrink-0" />
                  <div>
                    <h2 className="text-base font-semibold text-[#172033]">
                      Completion Certificate Issued ({certificate.certificateId})
                    </h2>
                    <p className="text-xs text-[#687386]">
                      Issued on {certificate.issuedAt} by {certificate.issuerName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Link
                    to={`/verify/${certificate.certificateId}`}
                    className="px-3.5 py-2 text-xs font-medium text-[#172033] border border-[#E5EAF1] rounded-md"
                  >
                    Verify Link
                  </Link>
                  <Button size="sm" variant="navy" onClick={() => downloadCertificatePdf(certificate)}>
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </Button>
                </div>
              </Card>
            )}

            <Card>
              <h2 className="text-lg font-semibold text-[#172B45] mb-4">Assigned Tasks & Deliverables</h2>
              {tasks.length === 0 ? (
                <p className="text-sm text-[#687386]">No tasks have been assigned to this programme yet.</p>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {tasks.map((task) => {
                    const taskSubs = submissions.filter((s) => s.taskId === task.id);
                    return (
                      <div key={task.id} className="py-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold text-[#172033]">{task.title}</h3>
                            <p className="text-xs text-[#687386] tabular-nums mt-0.5">Deadline: {task.deadline}</p>
                            {task.description && (
                              <p className="text-sm text-[#172033] mt-2">{task.description}</p>
                            )}
                          </div>
                          <StatusTag status={task.status} />
                        </div>

                        {task.supervisorFeedback && (
                          <div className="p-3 bg-[#F4F6FA] border border-[#E5EAF1] rounded-md text-xs text-[#172033]">
                            <strong>Supervisor Feedback:</strong> {task.supervisorFeedback}
                          </div>
                        )}

                        {taskSubs.length > 0 && (
                          <div className="space-y-2">
                            {taskSubs.map((s) => (
                              <div key={s.id} className="p-3 bg-[#F4F6FA] rounded-md text-xs text-[#172033]">
                                <p><strong>Submitted Work:</strong> {s.summary}</p>
                                {s.workUrl && (
                                  <a href={s.workUrl} target="_blank" rel="noreferrer" className="text-[#2563EB] hover:underline inline-flex items-center gap-1 mt-1">
                                    Open attachment ({s.attachmentName || 'link'}) <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Intern Controls */}
                        {isIntern && task.status !== 'completed' && (
                          <div className="pt-2 space-y-3">
                            {task.status === 'not_started' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={async () => {
                                  await updateTaskAsIntern(task.id, 'in_progress');
                                  await loadWorkspace();
                                }}
                              >
                                Mark In Progress
                              </Button>
                            )}
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                await submitTaskWork(
                                  task,
                                  subSummary[task.id] || '',
                                  subUrl[task.id] || '',
                                  subFileName[task.id] || ''
                                );
                                setSubSummary((p) => ({ ...p, [task.id]: '' }));
                                setNotice('Work submitted for supervisor review.');
                                await loadWorkspace();
                              }}
                              className="p-4 bg-[#F4F6FA] border border-[#E5EAF1] rounded-md space-y-3"
                            >
                              <Textarea
                                label="Submit Work Summary"
                                required
                                rows={2}
                                value={subSummary[task.id] || ''}
                                onChange={(e) => setSubSummary((p) => ({ ...p, [task.id]: e.target.value }))}
                                placeholder="Describe what you built or completed..."
                              />
                              <div className="flex flex-col sm:flex-row gap-2">
                                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#E5EAF1] rounded-md cursor-pointer shrink-0">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{uploadingTask === task.id ? 'Uploading...' : 'Upload Deliverable'}</span>
                                  <input type="file" onChange={(e) => handleFileUpload(task.id, e)} className="hidden" />
                                </label>
                                <Input
                                  placeholder="Or paste GitHub / Figma / Drive deliverable link"
                                  value={subUrl[task.id] || ''}
                                  onChange={(e) => setSubUrl((p) => ({ ...p, [task.id]: e.target.value }))}
                                  className="flex-1"
                                />
                              </div>
                              <Button type="submit" size="sm">Submit for Review</Button>
                            </form>
                          </div>
                        )}

                        {/* Supervisor Controls */}
                        {isSupervisor && task.status !== 'completed' && (
                          <div className="flex flex-col sm:flex-row gap-2 pt-2">
                            <input
                              type="text"
                              placeholder="Supervisor feedback..."
                              value={feedbackDraft[task.id] || ''}
                              onChange={(e) => setFeedbackDraft((p) => ({ ...p, [task.id]: e.target.value }))}
                              className="flex-1 px-3 py-1.5 text-xs border border-[#E5EAF1] rounded-md"
                            />
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={async () => {
                                await reviewTaskAsSupervisor(
                                  task,
                                  'revision_requested',
                                  feedbackDraft[task.id] || 'Please address the requested changes.'
                                );
                                await recalculateParticipantProgress(participantId, participant.ownerId);
                                await loadWorkspace();
                              }}
                            >
                              Request Revision
                            </Button>
                            <Button
                              size="sm"
                              variant="success"
                              onClick={async () => {
                                await reviewTaskAsSupervisor(
                                  task,
                                  'completed',
                                  feedbackDraft[task.id] || 'Task completed satisfactorily.'
                                );
                                await recalculateParticipantProgress(participantId, participant.ownerId);
                                await loadWorkspace();
                              }}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mark Completed
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {evaluations.length > 0 && (
              <Card>
                <h2 className="text-base font-semibold text-[#172B45] mb-3">Final Evaluation</h2>
                {evaluations.map((ev) => (
                  <div key={ev.id} className="space-y-1 text-sm">
                    <p className="font-semibold text-[#172033]">
                      Rated {ev.rating} / 5 by {ev.evaluatorName}
                    </p>
                    <p className="text-[#687386]">{ev.summary}</p>
                  </div>
                ))}
              </Card>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
