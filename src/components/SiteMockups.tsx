/**
 * Realistic "before" and "after" website mock-ups for the /website-automation/
 * showcase. A fictional sample company ("Maple & Co. Contracting") is used so no
 * real client is implied; both sides are clearly labelled as samples.
 * Every size is in container-query units (cqw), so the mock-ups scale with the
 * slider like a screenshot would.
 */

const times = { fontFamily: '"Times New Roman", Times, serif' };
const arial = { fontFamily: 'Arial, Helvetica, sans-serif' };

export function BeforeMockup({ photo }: { photo: string }) {
  return (
    <div
      className="flex h-full w-full justify-center overflow-hidden [container-type:inline-size]"
      style={{ background: 'repeating-linear-gradient(45deg,#bcd6ee 0 6px,#c9def2 6px 12px)' }}
    >
      <div className="flex h-full w-[84cqw] flex-col border-x-[0.3cqw] border-[#7d8fa3] bg-[#fffef6] shadow-[0_0_2cqw_#0004]" style={times}>
        {/* Header */}
        <div className="flex items-center gap-[1.6cqw] px-[2cqw] py-[1.4cqw]" style={{ background: 'linear-gradient(180deg,#0b2a6b,#2453b8 60%,#0b2a6b)' }}>
          <span className="text-[4.4cqw] leading-none">🔨</span>
          <div className="min-w-0">
            <p className="whitespace-nowrap text-[3.6cqw] font-bold leading-none text-[#ffe14d]" style={{ textShadow: '0.25cqw 0.25cqw 0 #8a0000' }}>Maple &amp; Co. Contracting</p>
            <p className="mt-[0.5cqw] text-[1.5cqw] italic text-white">~ Quality Work Since 1998!! Free Estimates!! ~</p>
          </div>
          <span className="ml-auto whitespace-nowrap rounded-[0.4cqw] border-[0.2cqw] border-[#ffe14d] px-[1cqw] py-[0.4cqw] text-[1.3cqw] font-bold text-[#ffe14d]">CALL 555-0100</span>
        </div>
        {/* Nav */}
        <div className="flex gap-[0.6cqw] bg-[#c0c0c0] px-[1.2cqw] py-[0.7cqw]">
          {['Home', 'About Us', 'Services', 'Photo Gallery', 'Contact Us'].map((n, i) => (
            <span
              key={n}
              className="px-[1.2cqw] py-[0.35cqw] text-[1.35cqw]"
              style={{ ...arial, border: '0.25cqw outset #eee', background: i === 0 ? '#9fb7d9' : '#d8d8d8', fontWeight: i === 0 ? 700 : 400 }}
            >{n}</span>
          ))}
        </div>
        {/* "Marquee" */}
        <div className="overflow-hidden whitespace-nowrap bg-black py-[0.45cqw] text-[1.45cqw] font-bold text-[#ff2b2b]" style={arial}>
          <span className="sitemock-marquee inline-block">*** WELCOME TO OUR WEBSITE!!! *** CALL TODAY FOR A FREE ESTIMATE *** NOW SERVING THE GREATER AREA *** WELCOME TO OUR WEBSITE!!! ***</span>
        </div>
        {/* Body */}
        <div className="grid flex-1 grid-cols-[22cqw_1fr] gap-[1.4cqw] p-[1.4cqw]">
          <div className="flex flex-col gap-[1cqw] bg-[#e6e6e6] p-[1.2cqw]" style={{ border: '0.25cqw ridge #aaa' }}>
            <p className="text-[1.6cqw] font-bold text-[#0b2a6b] underline">Our Services:</p>
            <ul className="space-y-[0.4cqw] pl-[1.8cqw] text-[1.35cqw]" style={{ listStyle: 'square' }}>
              {['Renovations', 'Roofing', 'Decks & Fences', 'Basements', 'Kitchens', 'Much More!!'].map((s) => (
                <li key={s} className="text-[#0000ee] underline">{s}</li>
              ))}
            </ul>
            <div className="mt-auto text-center text-[1.15cqw]">
              <p>You are visitor #</p>
              <p className="mx-auto mt-[0.4cqw] w-fit bg-black px-[0.8cqw] py-[0.2cqw] font-mono text-[1.6cqw] tracking-[0.3cqw] text-[#3dff3d]">004517</p>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-[1cqw]">
            <p className="text-center text-[2.4cqw] font-bold text-[#8a0000] underline">Welcome to Maple &amp; Co.!!</p>
            <div className="flex gap-[1.4cqw]">
              <img
                src={photo}
                alt=""
                className="h-[13cqw] w-[19cqw] shrink-0 object-cover"
                style={{ border: '0.35cqw ridge #b8860b', imageRendering: 'pixelated', filter: 'saturate(1.5) contrast(1.15)' }}
              />
              <p className="text-justify text-[1.4cqw] leading-[1.35]">
                We are a family owned company that has been doing renovations for many years. We do all types of work big or small.
                No job is too big or too small!! Please call us or <span className="text-[#0000ee] underline">click HERE to email us</span> for more info.
                We look forward to hearing from you!!
              </p>
            </div>
            <div className="flex items-center justify-center gap-[1cqw] py-[0.6cqw] text-[1.4cqw] font-bold" style={{ ...arial, background: 'repeating-linear-gradient(45deg,#ffd400 0 1.2cqw,#111 1.2cqw 2.4cqw)' }}>
              <span className="bg-[#ffd400] px-[1cqw]">🚧 GALLERY UNDER CONSTRUCTION 🚧</span>
            </div>
            <p className="text-[1.25cqw]">
              Contact form: <span className="text-[#0000ee] underline">contactform.html</span> &nbsp;|&nbsp; Fax: 555-0101
            </p>
          </div>
        </div>
        <p className="border-t-[0.2cqw] border-[#999] py-[0.6cqw] text-center text-[1.1cqw] text-[#555]">
          © 2009 Maple &amp; Co. Contracting · Best viewed in Internet Explorer 6 at 800×600
        </p>
      </div>
    </div>
  );
}

export function AfterMockup({ photo }: { photo: string }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#f7f4ee] font-sans text-[#14211c] [container-type:inline-size]">
      {/* Nav */}
      <div className="flex items-center gap-[2.4cqw] border-b border-[#14211c14] px-[3.4cqw] py-[1.6cqw]">
        <span className="flex items-center gap-[0.8cqw] font-display text-[2.1cqw] font-bold tracking-[-0.04em]">
          <span className="grid size-[2.8cqw] place-items-center rounded-[0.7cqw] bg-[#1f5a45] text-[1.5cqw] text-white">M</span>
          Maple &amp; Co.
        </span>
        <span className="ml-auto flex gap-[2.2cqw] text-[1.35cqw] text-[#14211cb3]">
          <span>Services</span><span>Projects</span><span>Process</span><span>About</span>
        </span>
        <span className="rounded-full bg-[#1f5a45] px-[1.8cqw] py-[0.8cqw] text-[1.3cqw] font-semibold text-white">Get a quote</span>
      </div>
      {/* Hero */}
      <div className="grid flex-1 grid-cols-[1fr_1.1fr] gap-[3cqw] px-[3.4cqw] py-[3cqw]">
        <div className="flex flex-col justify-center">
          <span className="w-fit rounded-full bg-[#1f5a4514] px-[1.2cqw] py-[0.5cqw] text-[1.15cqw] font-semibold text-[#1f5a45]">Kitchens · Basements · Additions</span>
          <p className="mt-[1.6cqw] font-display text-[4.6cqw] font-semibold leading-[0.98] tracking-[-0.05em]">Renovations done right. On time.</p>
          <p className="mt-[1.4cqw] max-w-[36cqw] text-[1.45cqw] leading-[1.5] text-[#14211cb3]">Tell us about your project in two minutes. We’ll come back with a clear estimate and a site-visit time that suits you.</p>
          <div className="mt-[2cqw] flex gap-[1.2cqw]">
            <span className="rounded-full bg-[#1f5a45] px-[2cqw] py-[1cqw] text-[1.35cqw] font-semibold text-white">Get a quote in 2 min →</span>
            <span className="rounded-full border-[0.18cqw] border-[#14211c] px-[2cqw] py-[1cqw] text-[1.35cqw] font-semibold">See projects</span>
          </div>
        </div>
        <div className="relative">
          <img src={photo} alt="" className="h-full w-full rounded-[1.8cqw] object-cover" />
          <div className="absolute -bottom-[1cqw] -left-[3cqw] w-[26cqw] rounded-[1.4cqw] bg-white p-[1.6cqw] shadow-[0_1.6cqw_3.2cqw_#14211c2e]">
            <p className="text-[1.45cqw] font-bold">Request a quote</p>
            {[['Project', 'Kitchen renovation'], ['Timeline', 'Next 3 months'], ['Budget', 'Not sure yet']].map(([k, v]) => (
              <div key={k} className="mt-[0.8cqw] rounded-[0.7cqw] border-[0.15cqw] border-[#14211c1f] px-[1cqw] py-[0.6cqw]">
                <p className="text-[0.95cqw] text-[#14211c99]">{k}</p>
                <p className="text-[1.2cqw] font-medium">{v} <span className="float-right text-[#14211c80]">▾</span></p>
              </div>
            ))}
            <p className="mt-[1cqw] text-[1cqw] font-semibold text-[#14211c99]">Pick a site visit</p>
            <div className="mt-[0.5cqw] flex gap-[0.6cqw]">
              {['Tue 10:00', 'Thu 2:00', 'Fri 9:30'].map((t, i) => (
                <span key={t} className={`rounded-[0.6cqw] px-[0.8cqw] py-[0.5cqw] text-[1cqw] font-semibold ${i === 1 ? 'bg-[#1f5a45] text-white' : 'bg-[#1f5a4514] text-[#1f5a45]'}`}>{t}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
