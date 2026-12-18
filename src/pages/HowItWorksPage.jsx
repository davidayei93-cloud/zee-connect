import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Building2, Award, Lock } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { Card } from '../components/ui/Primitives';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase/config';

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar />

      <div className="bg-white border-b border-[#E5EAF1]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="text-3xl font-bold text-[#172B45] tracking-tight">
            How Zee Connect Works
          </h1>
          <p className="text-base text-[#687386] mt-2 max-w-2xl leading-relaxed">
            Zee Connect bridges education, practical experience, and employment through verified employers, structured workspaces, mentorship cohorts, and auditable certificates.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <Users className="w-5 h-5 text-[#2563EB] mb-3" />
            <h2 className="text-lg font-semibold text-[#172B45]">01. For Talents</h2>
            <p className="text-sm text-[#687386] mt-2 leading-relaxed">
              Create your talent profile with CV, education, skills, and portfolio links. Apply to verified jobs and internships, track every status milestone, complete assigned internship tasks, and earn verifiable PDF completion certificates.
            </p>
          </Card>

          <Card>
            <Building2 className="w-5 h-5 text-[#2563EB] mb-3" />
            <h2 className="text-lg font-semibold text-[#172B45]">02. For Organisations</h2>
            <p className="text-sm text-[#687386] mt-2 leading-relaxed">
              Register your company, startup, NGO, or institution and submit verification credentials. Once approved by administrators, publish opportunities, shortlist candidates, manage intern tasks, and issue official completion certificates.
            </p>
          </Card>

          <Card>
            <ShieldCheck className="w-5 h-5 text-[#16A36A] mb-3" />
            <h2 className="text-lg font-semibold text-[#172B45]">03. For Independent Mentors</h2>
            <p className="text-sm text-[#687386] mt-2 leading-relaxed">
              Submit your professional credentials for verification, publish individual or group mentorship programmes, review incoming mentee goals, schedule sessions, and recognise programme completion.
            </p>
          </Card>

          <Card>
            <Award className="w-5 h-5 text-[#2563EB] mb-3" />
            <h2 className="text-lg font-semibold text-[#172B45]">04. Public Certificate Verification</h2>
            <p className="text-sm text-[#687386] mt-2 leading-relaxed">
              Every completion certificate receives a unique ID and public verification URL. Recruiters and universities can confirm whether a credential is valid or revoked at any time.
            </p>
            <Link to="/verify" className="inline-block mt-3 text-xs font-semibold text-[#2563EB] hover:underline">
              Verify a Certificate ID
            </Link>
          </Card>
        </div>

        <Card>
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#172B45] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-[#172B45]">
                Initial Administrator Setup & Security Model
              </h2>
              <p className="text-sm text-[#687386] mt-1.5 leading-relaxed">
                Platform administrators cannot be created by editing a user profile field. Administrative privileges are protected by Firestore security rules using the trusted <code className="font-mono text-xs bg-[#F4F6FA] px-1.5 py-0.5 rounded">admins</code> collection and the verified bootstrapped administrator account (<span className="font-medium text-[#172033]">{BOOTSTRAPPED_ADMIN_EMAIL}</span>).
              </p>
              <p className="text-sm text-[#687386] mt-2 leading-relaxed">
                Once signed in as an administrator, open <span className="font-medium text-[#172033]">Admin Dashboard → Settings</span> to grant additional administrators or seed the demonstration marketplace records into Firestore.
              </p>
            </div>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
