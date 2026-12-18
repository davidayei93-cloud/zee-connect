import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Users, Building2, Award, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { Button, Card, Input, Textarea, Select } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { FIREBASE_CONSOLE_GUIDE } from '../firebase/config';
import {
  createUserDoc,
  updateUserDoc,
  saveTalentProfile,
  saveOrganisationProfile,
  saveMentorProfile,
  submitVerificationRequest,
  uploadProtectedFile,
} from '../firebase/services';
import { ORG_TYPES, OPPORTUNITY_CATEGORIES } from '../firebase/blueprintConstraints';

function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return {
      message: 'Email/Password sign-in is not yet enabled in this Firebase project.',
      steps: FIREBASE_CONSOLE_GUIDE.emailPasswordSteps,
    };
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return { message: 'Incorrect email or password.' };
  }
  if (code === 'auth/email-already-in-use') {
    return { message: 'An account with this email already exists. Please sign in instead.' };
  }
  if (code === 'auth/weak-password') {
    return { message: 'Password must be at least 6 characters.' };
  }
  if (code === 'auth/popup-closed-by-user') {
    return { message: 'Google sign-in popup was closed before completing authentication.' };
  }
  return { message: err?.message || 'Authentication failed. Please try again.' };
}

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md" padding="p-8">
          <h1 className="text-2xl font-bold text-[#172B45] tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-[#687386] mt-1.5">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </Card>
      </main>
    </div>
  );
}

function AuthErrorBanner({ errorObj }) {
  if (!errorObj) return null;
  return (
    <div className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800 space-y-2">
      <div className="flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
        <span className="font-medium">{errorObj.message}</span>
      </div>
      {errorObj.steps && (
        <ol className="list-decimal pl-5 space-y-1 text-red-700">
          {errorObj.steps.map((s, idx) => (
            <li key={idx}>{s}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function LoginPage() {
  const { loginWithEmail, signInWithGoogle, firebaseUser, userDoc, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (firebaseUser) {
      if (!firebaseUser.emailVerified) navigate('/verify-email', { replace: true });
      else if (isAdmin && !userDoc?.onboardingCompleted) navigate('/dashboard/admin', { replace: true });
      else if (!userDoc?.onboardingCompleted) navigate('/onboarding', { replace: true });
      else navigate(`/dashboard/${userDoc.role}`, { replace: true });
    }
  }, [firebaseUser, userDoc, isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      await loginWithEmail(email, password);
    } catch (error) {
      setErr(formatAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setErr(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      setErr(formatAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Sign in to Zee Connect" subtitle="Access your Talent, Organisation, Mentor, or Admin workspace.">
      <div className="space-y-4">
        <AuthErrorBanner errorObj={err} />

        <Button variant="secondary" className="w-full" onClick={handleGoogle} disabled={loading}>
          Continue with Google
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#E5EAF1]" />
          <span className="mx-3 text-xs text-[#687386]">or sign in with email</span>
          <div className="flex-grow border-t border-[#E5EAF1]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs font-medium text-[#2563EB] hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p className="text-xs text-center text-[#687386] pt-2">
          New to Zee Connect?{' '}
          <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { registerWithEmail, signInWithGoogle, firebaseUser, userDoc } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (firebaseUser) {
      if (!firebaseUser.emailVerified) navigate('/verify-email', { replace: true });
      else if (!userDoc?.onboardingCompleted) navigate('/onboarding', { replace: true });
      else navigate(`/dashboard/${userDoc.role}`, { replace: true });
    }
  }, [firebaseUser, userDoc, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      await registerWithEmail(email, password, fullName);
      navigate('/verify-email');
    } catch (error) {
      setErr(formatAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setErr(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      setErr(formatAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Join Zee Connect" subtitle="Create an account to select your Talent, Organisation, or Mentor role.">
      <div className="space-y-4">
        <AuthErrorBanner errorObj={err} />

        <Button variant="secondary" className="w-full" onClick={handleGoogle} disabled={loading}>
          Continue with Google
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#E5EAF1]" />
          <span className="mx-3 text-xs text-[#687386]">or register with email</span>
          <div className="flex-grow border-t border-[#E5EAF1]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Rivera"
          />
          <Input
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-xs text-center text-[#687386] pt-2">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { sendResetPasswordEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      await sendResetPasswordEmail(email);
      setSent(true);
    } catch (error) {
      setErr(formatAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your account email to receive a password reset link.">
      {sent ? (
        <div className="space-y-4">
          <div className="p-4 bg-[#16A36A]/10 border border-[#16A36A]/30 rounded-md text-sm text-[#172033]">
            Password reset instructions have been sent to <strong>{email}</strong>.
          </div>
          <Link to="/login" className="block text-center text-sm font-semibold text-[#2563EB] hover:underline">
            Return to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthErrorBanner errorObj={err} />
          <Input
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Email'}
          </Button>
          <Link to="/login" className="block text-center text-xs text-[#687386] hover:text-[#172033]">
            Back to Login
          </Link>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { confirmResetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode') || '';
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!oobCode) {
      setErr({ message: 'Missing reset verification code. Open the password reset link directly from your email.' });
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      await confirmResetPassword(oobCode, password);
      setDone(true);
    } catch (error) {
      setErr(formatAuthError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" subtitle="Set a secure password for your Zee Connect account.">
      {done ? (
        <div className="space-y-4">
          <div className="p-4 bg-[#16A36A]/10 border border-[#16A36A]/30 rounded-md text-sm text-[#172033]">
            Your password has been updated.
          </div>
          <Link to="/login" className="block text-center text-sm font-semibold text-[#2563EB] hover:underline">
            Sign in with new password
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthErrorBanner errorObj={err} />
          <Input
            label="New Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const { firebaseUser, resendVerificationEmail, refreshProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!firebaseUser) navigate('/login', { replace: true });
    else if (firebaseUser.emailVerified) navigate('/onboarding', { replace: true });
  }, [firebaseUser, navigate]);

  const handleCheck = async () => {
    setChecking(true);
    setMessage('');
    await refreshProfile();
    setChecking(false);
  };

  const handleResend = async () => {
    try {
      await resendVerificationEmail();
      setMessage('A fresh verification email has been sent to ' + (firebaseUser?.email || '') + '.');
    } catch (e) {
      setMessage(e.message);
    }
  };

  return (
    <AuthShell
      title="Verify your email address"
      subtitle={`We sent a verification link to ${firebaseUser?.email || 'your email'}. Please confirm it before accessing Zee Connect workspaces.`}
    >
      <div className="space-y-4">
        {message && (
          <div className="p-3 bg-[#2563EB]/10 border border-[#2563EB]/30 rounded-md text-xs text-[#172033]">
            {message}
          </div>
        )}
        <Button className="w-full" onClick={handleCheck} disabled={checking}>
          {checking ? 'Checking verification...' : "I've Verified My Email — Continue"}
        </Button>
        <Button variant="secondary" className="w-full" onClick={handleResend}>
          Resend Verification Email
        </Button>
        <button
          type="button"
          onClick={logout}
          className="w-full text-xs text-[#687386] hover:text-[#172033] pt-2"
        >
          Sign out and use another account
        </button>
      </div>
    </AuthShell>
  );
}

export function OnboardingPage() {
  const { firebaseUser, userDoc, isAdmin, authReady, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [uploading, setUploading] = useState(false);

  // Talent fields
  const [tFullName, setTFullName] = useState('');
  const [tCountry, setTCountry] = useState('');
  const [tLocation, setTLocation] = useState('');
  const [tExpLevel, setTExpLevel] = useState('student');
  const [tInterests, setTInterests] = useState('');
  const [tSkills, setTSkills] = useState('');
  const [tEducation, setTEducation] = useState('');
  const [tPrefTypes, setTPrefTypes] = useState(['Internship', 'Job']);

  // Organisation fields
  const [oName, setOName] = useState('');
  const [oType, setOType] = useState('Startup');
  const [oIndustry, setOIndustry] = useState('Software & Cloud Engineering');
  const [oWebsite, setOWebsite] = useState('');
  const [oEmail, setOEmail] = useState('');
  const [oCountry, setOCountry] = useState('');
  const [oDesc, setODesc] = useState('');
  const [oRegNum, setORegNum] = useState('');
  const [oDocUrl, setODocUrl] = useState('');
  const [oDocName, setODocName] = useState('');

  // Mentor fields
  const [mFullName, setMFullName] = useState('');
  const [mTitle, setMTitle] = useState('');
  const [mExpertise, setMExpertise] = useState('');
  const [mYears, setMYears] = useState('5');
  const [mBio, setMBio] = useState('');
  const [mPortfolio, setMPortfolio] = useState('');
  const [mCredentials, setMCredentials] = useState('');

  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      navigate('/login', { replace: true });
      return;
    }
    if (!firebaseUser.emailVerified) {
      navigate('/verify-email', { replace: true });
      return;
    }
    if (userDoc?.onboardingCompleted) {
      navigate(`/dashboard/${userDoc.role}`, { replace: true });
      return;
    }
    const defaultName = firebaseUser.displayName || '';
    if (!tFullName && defaultName) setTFullName(defaultName);
    if (!mFullName && defaultName) setMFullName(defaultName);
    if (!oEmail && firebaseUser.email) setOEmail(firebaseUser.email);
  }, [authReady, firebaseUser, userDoc, navigate, tFullName, mFullName, oEmail]);

  const handleOrgDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploading(true);
    setErr('');
    try {
      const up = await uploadProtectedFile('verifications', firebaseUser.uid, file);
      setODocUrl(up.url);
      setODocName(up.name);
    } catch (error) {
      setErr(error.message);
    } finally {
      setUploading(false);
    }
  };

  const ensureUserRecord = async (role, displayName) => {
    if (!userDoc) {
      await createUserDoc(firebaseUser.uid, {
        email: firebaseUser.email,
        displayName,
        photoURL: firebaseUser.photoURL || '',
        role,
        onboardingCompleted: true,
      });
    } else {
      await updateUserDoc(firebaseUser.uid, {
        role,
        displayName,
        onboardingCompleted: true,
      });
    }
  };

  const handleCompleteOnboarding = async (e) => {
    e.preventDefault();
    if (!firebaseUser || !selectedRole) return;
    setSaving(true);
    setErr('');
    try {
      if (selectedRole === 'talent') {
        await ensureUserRecord('talent', tFullName);
        await saveTalentProfile(
          firebaseUser.uid,
          {
            fullName: tFullName,
            country: tCountry,
            location: tLocation,
            experienceLevel: tExpLevel,
            interests: tInterests.split(',').map((s) => s.trim()).filter(Boolean),
            skills: tSkills.split(',').map((s) => s.trim()).filter(Boolean),
            preferredOpportunityTypes: tPrefTypes,
            education: tEducation.trim() ? [{ institution: tEducation.trim(), period: 'Current' }] : [],
          },
          false
        );
        await refreshProfile();
        navigate('/dashboard/talent');
      } else if (selectedRole === 'organisation') {
        if (oDesc.trim().length < 10) {
          throw new Error('Please provide an organisation description of at least 10 characters.');
        }
        await ensureUserRecord('organisation', oName);
        const hasVerificationDoc = Boolean(oDocUrl.trim() || oRegNum.trim());
        const orgId = await saveOrganisationProfile(
          firebaseUser.uid,
          `org_${firebaseUser.uid}`,
          {
            name: oName,
            orgType: oType,
            industry: oIndustry,
            website: oWebsite,
            officialEmail: oEmail,
            country: oCountry,
            location: oCountry,
            description: oDesc,
            verificationStatus: hasVerificationDoc ? 'pending_review' : 'not_submitted',
          },
          false
        );
        if (hasVerificationDoc) {
          await submitVerificationRequest({
            targetType: 'organisation',
            targetId: orgId,
            submittedBy: firebaseUser.uid,
            targetName: oName,
            registrationNumber: oRegNum,
            documentUrl: oDocUrl,
            documentName: oDocName || 'Registration Document',
            notes: 'Submitted during organisation onboarding.',
          });
        }
        await refreshProfile();
        navigate('/dashboard/organisation');
      } else if (selectedRole === 'mentor') {
        if (mBio.trim().length < 10) {
          throw new Error('Please provide a biography of at least 10 characters.');
        }
        await ensureUserRecord('mentor', mFullName);
        await saveMentorProfile(
          firebaseUser.uid,
          {
            fullName: mFullName,
            professionalTitle: mTitle,
            yearsExperience: Number(mYears || 0),
            bio: mBio,
            expertise: mExpertise.split(',').map((s) => s.trim()).filter(Boolean),
            portfolioLinks: mPortfolio.split(',').map((s) => s.trim()).filter(Boolean),
            credentialsSummary: mCredentials,
            verificationStatus: mCredentials.trim() ? 'pending_review' : 'not_submitted',
          },
          false
        );
        if (mCredentials.trim()) {
          await submitVerificationRequest({
            targetType: 'mentor',
            targetId: firebaseUser.uid,
            submittedBy: firebaseUser.uid,
            targetName: mFullName,
            notes: mCredentials,
          });
        }
        await refreshProfile();
        navigate('/dashboard/mentor');
      }
    } catch (error) {
      setErr(error.message || 'Unable to save onboarding details.');
    } finally {
      setSaving(false);
    }
  };

  const roles = [
    {
      id: 'talent',
      title: 'Talent (Student, Graduate or Professional)',
      desc: 'Apply for internships and jobs, connect with mentors, complete workspace tasks, and earn verified certificates.',
      icon: Users,
    },
    {
      id: 'organisation',
      title: 'Organisation (Company, Startup, NGO or Institution)',
      desc: 'Submit verification credentials, publish opportunities, evaluate applicants, and manage structured internship cohorts.',
      icon: Building2,
    },
    {
      id: 'mentor',
      title: 'Independent Mentor',
      desc: 'Get your credentials verified, create individual or group mentorship programmes, and guide emerging talent.',
      icon: Award,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#172B45] tracking-tight">
              Complete Your Account Setup
            </h1>
            <p className="text-sm text-[#687386] mt-1">
              Choose your role on Zee Connect and complete your initial profile.
            </p>
          </div>
          {isAdmin && (
            <Link
              to="/dashboard/admin"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#172B45] rounded-md whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Admin Dashboard
            </Link>
          )}
        </div>

        {err && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
            {err}
          </div>
        )}

        {/* Role Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roles.map((r) => {
            const Icon = r.icon;
            const active = selectedRole === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRole(r.id)}
                className={`text-left p-5 rounded-lg border transition-colors ${
                  active
                    ? 'bg-white border-[#2563EB] ring-2 ring-[#2563EB]/20'
                    : 'bg-white border-[#E5EAF1] hover:border-[#2563EB]/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon className={`w-5 h-5 ${active ? 'text-[#2563EB]' : 'text-[#687386]'}`} />
                  {active && <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />}
                </div>
                <p className="text-sm font-semibold text-[#172033]">{r.title}</p>
                <p className="text-xs text-[#687386] mt-1.5 leading-relaxed">{r.desc}</p>
              </button>
            );
          })}
        </div>

        {selectedRole === 'talent' && (
          <Card>
            <form onSubmit={handleCompleteOnboarding} className="space-y-4">
              <h2 className="text-lg font-semibold text-[#172B45]">Talent Profile Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full Name" required value={tFullName} onChange={(e) => setTFullName(e.target.value)} />
                <Select label="Experience Level" value={tExpLevel} onChange={(e) => setTExpLevel(e.target.value)}>
                  <option value="student">Student</option>
                  <option value="graduate">Recent Graduate</option>
                  <option value="entry">Young Professional</option>
                  <option value="career_switcher">Career Switcher</option>
                  <option value="mid">Mid-Level</option>
                </Select>
                <Input label="Country" required value={tCountry} onChange={(e) => setTCountry(e.target.value)} placeholder="e.g. United Kingdom" />
                <Input label="City / Location" required value={tLocation} onChange={(e) => setTLocation(e.target.value)} placeholder="e.g. Manchester" />
              </div>
              <Input
                label="Education / Qualification"
                value={tEducation}
                onChange={(e) => setTEducation(e.target.value)}
                placeholder="e.g. BSc Computer Science, University of Leeds"
              />
              <Input
                label="Skills (comma-separated)"
                value={tSkills}
                onChange={(e) => setTSkills(e.target.value)}
                placeholder="React, Figma, Data Analysis, Communication"
              />
              <Input
                label="Career Interests (comma-separated)"
                value={tInterests}
                onChange={(e) => setTInterests(e.target.value)}
                placeholder="Frontend Engineering, Product Design, FinTech"
              />
              <div>
                <p className="text-sm font-medium text-[#172033] mb-2">Preferred Opportunity Types</p>
                <div className="flex flex-wrap gap-2">
                  {OPPORTUNITY_CATEGORIES.map((cat) => {
                    const checked = tPrefTypes.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setTPrefTypes((prev) =>
                            checked ? prev.filter((x) => x !== cat) : [...prev, cat]
                          )
                        }
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                          checked
                            ? 'bg-[#172B45] text-white border-[#172B45]'
                            : 'bg-white text-[#687386] border-[#E5EAF1]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving Profile...' : 'Complete Talent Setup'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {selectedRole === 'organisation' && (
          <Card>
            <form onSubmit={handleCompleteOnboarding} className="space-y-4">
              <h2 className="text-lg font-semibold text-[#172B45]">Organisation Registration & Verification</h2>
              <p className="text-xs text-[#687386]">
                Organisations must complete verification review before publishing opportunities on Zee Connect.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Organisation Name" required value={oName} onChange={(e) => setOName(e.target.value)} />
                <Select label="Organisation Type" value={oType} onChange={(e) => setOType(e.target.value)}>
                  {ORG_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
                <Input label="Industry" required value={oIndustry} onChange={(e) => setOIndustry(e.target.value)} />
                <Input label="Official Email" type="email" required value={oEmail} onChange={(e) => setOEmail(e.target.value)} />
                <Input label="Website" value={oWebsite} onChange={(e) => setOWebsite(e.target.value)} placeholder="https://..." />
                <Input label="Country" required value={oCountry} onChange={(e) => setOCountry(e.target.value)} />
              </div>
              <Textarea
                label="Organisation Description"
                required
                rows={4}
                value={oDesc}
                onChange={(e) => setODesc(e.target.value)}
                placeholder="Describe your organisation, mission, and talent development programmes..."
              />
              <div className="pt-3 border-t border-[#E5EAF1] space-y-3">
                <p className="text-sm font-medium text-[#172033]">Verification Credentials</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Registration / Incorporation Number"
                    value={oRegNum}
                    onChange={(e) => setORegNum(e.target.value)}
                    placeholder="e.g. UK-12489102"
                  />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#172033]">Verification Document</label>
                    <div className="flex gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#F4F6FA] border border-[#E5EAF1] rounded-md cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploading ? 'Uploading...' : 'Upload PDF'}</span>
                        <input type="file" accept=".pdf,.png,.jpg" onChange={handleOrgDocUpload} className="hidden" />
                      </label>
                      <Input
                        placeholder="Or document URL"
                        value={oDocUrl}
                        onChange={(e) => setODocUrl(e.target.value)}
                        className="flex-1"
                      />
                    </div>
                    {oDocName && <p className="text-xs text-[#16A36A]">{oDocName}</p>}
                  </div>
                </div>
              </div>
              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={saving || uploading}>
                  {saving ? 'Submitting...' : 'Create Organisation Account'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {selectedRole === 'mentor' && (
          <Card>
            <form onSubmit={handleCompleteOnboarding} className="space-y-4">
              <h2 className="text-lg font-semibold text-[#172B45]">Independent Mentor Setup</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full Name" required value={mFullName} onChange={(e) => setMFullName(e.target.value)} />
                <Input label="Professional Title" required value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="e.g. Senior Software Engineer" />
                <Input label="Areas of Expertise (comma-separated)" required value={mExpertise} onChange={(e) => setMExpertise(e.target.value)} placeholder="System Design, Career Coaching, React" />
                <Input label="Years of Experience" type="number" min="0" max="60" required value={mYears} onChange={(e) => setMYears(e.target.value)} />
              </div>
              <Textarea
                label="Professional Biography"
                required
                rows={4}
                value={mBio}
                onChange={(e) => setMBio(e.target.value)}
                placeholder="Share your background and how you support emerging talent..."
              />
              <Input
                label="Portfolio / LinkedIn / GitHub Links (comma-separated)"
                value={mPortfolio}
                onChange={(e) => setMPortfolio(e.target.value)}
                placeholder="https://github.com/..."
              />
              <Textarea
                label="Verification Credentials Summary"
                rows={3}
                value={mCredentials}
                onChange={(e) => setMCredentials(e.target.value)}
                placeholder="Summarize professional certifications, leadership roles, or links for administrator verification..."
              />
              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving Profile...' : 'Complete Mentor Setup'}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </main>
    </div>
  );
}
