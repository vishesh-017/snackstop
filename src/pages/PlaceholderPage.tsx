import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import type { ReactNode } from 'react';
import { useSnackStop } from '../context/useSnackStop';

interface PlaceholderPageProps {
  stageLabel: string;
  title: string;
  description: string;
  plannedFeatures: string[];
  icon?: ReactNode;
  children?: ReactNode;
}

export function PlaceholderPage({
  stageLabel,
  title,
  description,
  plannedFeatures,
  icon,
  children,
}: PlaceholderPageProps) {
  const { setRole } = useSnackStop();

  return (
    <section className="py-10 sm:py-16 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setRole('student')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-[#FC8019] transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Student Home
        </Link>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-10 shadow-xs space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 text-[#FC8019] flex items-center justify-center shrink-0">
              {icon ?? <Layers className="w-6 h-6" />}
            </div>
            <div className="space-y-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#6B21A8]/10 text-[#6B21A8]">
                {stageLabel}
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424]">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          {children}

          <div className="rounded-xl bg-[#F5F5F5] p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Planned in upcoming stage
            </h2>
            <ul className="space-y-2 text-sm text-[#242424]">
              {plannedFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FC8019] mt-2 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/"
              onClick={() => setRole('student')}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold transition-colors"
            >
              Return to Student Home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
