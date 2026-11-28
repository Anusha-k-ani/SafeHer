import Link from "next/link";

const STEPS = [
  {
    n: "01",
    title: "Citizens report",
    body: "File an incident or streetlight concern. Your private reports stay on your account until a reviewer acts.",
    image: "/brand/actions/report.jpg",
  },
  {
    n: "02",
    title: "Authorities respond",
    body: "Supervisors and reviewers see pending reports and emergency alerts, then update status for citizens.",
    image: "/brand/actions/alert.jpg",
  },
  {
    n: "03",
    title: "Safety insight stays honest",
    body: "Safety hotspots come from verified reports. Sample records are clearly labelled. A place with no reports is not called safe.",
    image: "/brand/actions/map.jpg",
  },
];

export function LandingPage() {
  return (
    <div className="landing-shell grain">
      <section className="landing-hero px-4 pb-16 pt-28 sm:px-8 sm:pb-20">
        <img
          src="/brand/actions/map.jpg"
          alt=""
          className="landing-hero-media"
        />
        <div className="landing-hero-scrim" />
        <div className="mx-auto w-full max-w-6xl">
          <img
            src="/brand/logo-light.svg"
            alt=""
            className="fade-up mb-4 h-10 w-auto opacity-90 sm:h-12"
          />
          <p className="fade-up text-xs font-bold uppercase tracking-[0.28em] text-teal-300 sm:text-sm">
            Safe Spaces · Stronger Communities
          </p>
          <h1 className="landing-brand fade-up mt-5 text-white">SurakshaSetu</h1>
          <p className="fade-up-delay mt-5 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-2xl">
            Every street deserves to feel safe.
          </p>
          <p className="fade-up-delay mt-3 max-w-xl text-base text-white/65 sm:text-lg">
            Report concerns, track responses, and understand local patterns — without pretending empty map cells are “safe”.
          </p>
          <div className="fade-up-delay mt-10 flex flex-wrap gap-3">
            <Link href="/map" className="landing-cta landing-cta-primary">
              Explore Safety Map
            </Link>
            <Link href="/login" className="landing-cta landing-cta-ghost">
              Enter the portal
            </Link>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-y border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(45,212,191,0.18),transparent_45%),linear-gradient(180deg,#0b1d33,#071524)]" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-rose-300">Always within reach</p>
            <h2 className="mt-3 text-4xl font-bold text-white sm:text-5xl">Emergency help</h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Call 112 for immediate danger. You can also create an in-app emergency report for authorities reviewing SurakshaSetu.
              SurakshaSetu does not call 112 for you.
            </p>
            <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-100">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-400" />
              Call 112 · In-app emergency report available
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-rose-500/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] bg-[#0B1D33]/40 p-3 shadow-[0_40px_100px_rgba(0,0,0,0.45)]">
              <img
                src="/brand/actions/alert.jpg"
                alt="Citizen ready to send a Risk Alert"
                className="relative w-full rounded-[1.5rem] object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-300">Workflow</p>
          <h2 className="mt-3 text-4xl font-bold text-white sm:text-5xl">How SurakshaSetu works</h2>
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {STEPS.map((step) => (
            <article key={step.n} className="group overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.04] shadow-[0_20px_60px_rgba(0,0,0,0.25)] transition duration-300 hover:-translate-y-1.5 hover:border-teal-300/30 hover:bg-white/[0.07]">
              <div className="relative flex h-48 items-center justify-center overflow-hidden bg-[#0B1D33]/35 px-3 pt-3">
                <img src={step.image} alt="" className="h-full w-full object-contain transition duration-700 group-hover:scale-[1.03]" />
                <span className="absolute bottom-3 left-4 font-[family-name:var(--font-display)] text-4xl font-bold text-teal-300/90 drop-shadow">
                  {step.n}
                </span>
              </div>
              <div className="p-5">
                <h3 className="text-xl font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{step.body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-white/10 bg-[#0B1D33] px-4 py-20 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-4xl font-bold text-white sm:text-5xl">See it in action</h2>
          <p className="mt-3 max-w-2xl text-white/70">Short walkthroughs for citizens and authorities.</p>
          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            {[
              ["Citizen demo", "/demo/citizen-demo.mp4", "/brand/actions/report.jpg"],
              ["Authority demo", "/demo/authority-demo.mp4", "/brand/actions/map.jpg"],
            ].map(([title, src, poster]) => (
              <article key={src} className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-black/40 shadow-[0_24px_70px_rgba(0,0,0,0.35)]">
                <div className="flex items-center justify-between px-5 py-4">
                  <h3 className="text-lg font-semibold text-white">{title}</h3>
                  <span className="rounded-full bg-teal-400/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-teal-200">
                    Walkthrough
                  </span>
                </div>
                <video className="aspect-video w-full bg-black" controls preload="metadata" playsInline poster={poster}>
                  <source src={src} type="video/mp4" />
                </video>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden">
        <img src="/brand/actions/reports.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071524] via-[#071524]/90 to-[#071524]/55" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-4xl font-bold text-white sm:text-5xl">For citizens and authorities</h2>
            <p className="mt-4 text-lg text-white/75">
              Citizens report and track concerns. Authorities review reports, update status, and study safety hotspots —
              without treating empty areas as safe.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="landing-cta landing-cta-primary">
                Citizen login
              </Link>
              <Link href="/login?kind=authority" className="landing-cta landing-cta-ghost">
                Authority login
              </Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["For citizens", "Report concerns, view the map, and track status"],
              ["For authorities", "Review, verify, flag, and monitor hotspots"],
              ["Clear safety insight", "Based on verified reports, not guesses"],
              ["Web and mobile", "The same account works on phone and computer"],
            ].map(([title, body]) => (
              <div key={title} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                <p className="font-semibold text-white">{title}</p>
                <p className="mt-1 text-sm text-white/70">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 px-4 py-16 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 rounded-[2rem] border border-teal-300/20 bg-gradient-to-br from-teal-400/10 to-transparent p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-3xl font-bold text-white">Ready to get started?</h2>
            <p className="mt-2 text-white/70">Sign in with a citizen account on web or mobile.</p>
          </div>
          <Link href="/login?demo=anu" className="landing-cta landing-cta-primary shrink-0">
            Continue as citizen
          </Link>
        </div>
      </section>
    </div>
  );
}
