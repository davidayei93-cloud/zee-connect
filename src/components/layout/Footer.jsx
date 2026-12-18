import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#E5EAF1] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 text-base font-bold text-[#172B45]">
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect width="28" height="28" rx="6" fill="#172B45" />
                <path d="M7.5 9.5H19.5L9.5 18.5H20.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="20" cy="9.5" r="2" fill="#2563EB" />
              </svg>
              <span>Zee Connect</span>
            </div>
            <p className="text-sm text-[#687386] mt-3 leading-relaxed">
              Connect. Experience. Advance. Bridging education, verified practical experience, and career advancement.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#172033] mb-3">Marketplace</h4>
            <ul className="space-y-2 text-sm text-[#687386]">
              <li><Link to="/opportunities" className="hover:text-[#172033]">Explore Opportunities</Link></li>
              <li><Link to="/mentors" className="hover:text-[#172033]">Find Mentors</Link></li>
              <li><Link to="/organisations" className="hover:text-[#172033]">Verified Organisations</Link></li>
              <li><Link to="/verify" className="hover:text-[#172033]">Verify a Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#172033] mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-[#687386]">
              <li><Link to="/how-it-works" className="hover:text-[#172033]">How It Works</Link></li>
              <li><Link to="/register" className="hover:text-[#172033]">Create Talent Profile</Link></li>
              <li><Link to="/register" className="hover:text-[#172033]">Partner as an Organisation</Link></li>
              <li><Link to="/register" className="hover:text-[#172033]">Apply as a Mentor</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#172033] mb-3">Trust & Verification</h4>
            <p className="text-sm text-[#687386] leading-relaxed">
              Every verified organisation badge and completion certificate is recorded against an auditable verification registry.
            </p>
            <Link
              to="/verify"
              className="inline-block mt-3 text-sm font-medium text-[#2563EB] hover:underline"
            >
              Check Certificate ID
            </Link>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E5EAF1] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#687386]">
          <p>© {new Date().getFullYear()} Zee Connect. All rights reserved.</p>
          <p>Find opportunities. Gain experience. Build credibility. Advance your career.</p>
        </div>
      </div>
    </footer>
  );
}
