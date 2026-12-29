import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ShieldAlert } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { StudentProfile } from '../types/studio';
import { AmbientSignalBackdrop, STUDIO_EASE, STUDIO_SPRING } from './MotionPrimitives';

interface AuthScreenProps {
  student: StudentProfile;
  onLogin: () => void;
  onBack: () => void;
}

export function AuthScreen({ student, onLogin, onBack }: AuthScreenProps) {
  const [email, setEmail] = useState(student.email);
  const [password, setPassword] = useState('••••••••••••');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin();
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col relative overflow-hidden">
      <AmbientSignalBackdrop variant="hero" />

      <header className="relative z-10 h-16 bg-white/90 border-b border-[#E5E3DC] shrink-0">
        <div className="max-w-[1400px] w-full h-full mx-auto px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#52524C] hover:text-[#141413] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Capstone Discovery
          </button>
          <span className="text-xs text-[#76766E]">Demo Authentication Prototype</span>
        </div>
      </header>

      <div className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: STUDIO_EASE }}
          className="w-full max-w-4xl studio-surface rounded-2xl overflow-hidden grid md:grid-cols-12"
        >
          {/* Light Brand & Demo Student Info Column */}
          <div className="md:col-span-5 bg-gradient-to-br from-[#FFFDF5] via-[#FAF9F6] to-[#F3F1EA] text-[#141413] p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#E5E3DC]">
            <div className="space-y-6">
              <BrandLogo compact showText />
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#9A7200]">
                  Robotics &amp; IoT Engineering Studio
                </p>
                <h1 className="font-display text-2xl font-bold leading-snug tracking-tight">
                  Build. Simulate. Validate. Engineer.
                </h1>
                <p className="text-xs text-[#52524C] leading-relaxed">
                  Access all three Robotics &amp; IoT capstone environments, hardware schematics, live code editors, telemetry logs, and engineering report exports.
                </p>
              </div>
            </div>

            <div className="pt-6 mt-8 border-t border-[#E5E3DC] space-y-2 text-xs">
              <p className="text-[11px] text-[#76766E]">Demo Student Session</p>
              <div className="flex items-center gap-3 pt-1">
                <div className="h-9 w-9 rounded-full bg-[#F2B705] text-[#141413] font-display font-bold text-xs flex items-center justify-center shrink-0">
                  {student.initials}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-[#141413] truncate">{student.name}</p>
                  <p className="text-[#52524C] text-[11px] truncate">{student.program}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Login Form Column */}
          <div className="md:col-span-7 p-8 sm:p-10 bg-white flex flex-col justify-center">
            <div className="space-y-1 mb-6">
              <h2 className="font-display text-2xl font-bold text-[#141413]">
                Enter Engineering Studio
              </h2>
              <p className="text-xs text-[#52524C]">
                Continue directly with the pre-configured demo student workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1.5">
                  Student Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5E3DC] text-sm text-[#141413] focus:outline-none focus:border-[#F2B705]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1.5">
                  Password (demo placeholder)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5E3DC] text-sm text-[#141413] focus:outline-none focus:border-[#F2B705]"
                />
              </div>

              <motion.button
                type="submit"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={STUDIO_SPRING}
                className="w-full h-11 mt-2 rounded-full bg-[#F2B705] hover:bg-[#E0A800] text-[#141413] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_8px_22px_-10px_rgba(242,183,5,0.65)]"
              >
                Launch Project Hub (Demo)
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </form>

            <div className="mt-6 p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5E3DC] flex items-start gap-2.5 text-xs text-[#52524C]">
              <ShieldAlert className="w-4 h-4 text-[#9A7200] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                This prototype uses local browser storage and a demo student session rather than a live backend auth server. The service interface is structured for future Express/MongoDB integration.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
