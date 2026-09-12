import { HOW_IT_WORKS_STEPS } from '../../data/snackstopData';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-10 sm:py-14 bg-white scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FC8019] mb-1">
            Simple Campus Pickup
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
            How SnackStop works
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div
              key={step.stepNumber}
              className="relative p-5 rounded-xl bg-white border border-neutral-200 hover:border-[#FC8019]/40 transition-colors"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FFF8F2] border border-[#FC8019]/25 text-xs font-extrabold text-[#FC8019] mb-3">
                {step.stepNumber}
              </span>
              <h3 className="font-display text-base font-bold text-[#242424] leading-snug">
                {step.title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-500 mt-1.5 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
