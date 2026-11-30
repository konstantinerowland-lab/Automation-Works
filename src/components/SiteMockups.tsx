/**
 * Placeholder "before" and "after" website mock-ups for the showcase on
 * /website-automation/. Generic shapes only: no client names, logos or results.
 * Swap these for real, approved screenshots later (see the TODO in that page).
 */
export function BeforeMockup() {
  return (
    <div className="flex h-full w-full flex-col bg-[#ece9e2] p-[4%] font-serif text-[#4b4b4b]">
      <div className="flex items-center justify-between border-b-4 border-double border-[#9b8f7a] pb-[2%]">
        <div className="h-[clamp(10px,2.6vw,22px)] w-1/3 rounded-sm bg-[#8a7d66]" />
        <div className="flex gap-[3%]">
          {[...Array(6)].map((_, i) => <div key={i} className="h-2 w-8 rounded-sm bg-[#b4a88f] max-sm:w-4" />)}
        </div>
      </div>
      <div className="mt-[4%] grid flex-1 grid-cols-[1fr_2fr] gap-[3%]">
        <div className="space-y-2 bg-[#ddd7cb] p-[6%]">
          {[...Array(7)].map((_, i) => <div key={i} className="h-2 rounded-sm bg-[#b4a88f]" />)}
        </div>
        <div className="space-y-2">
          <div className="h-[35%] bg-[repeating-linear-gradient(45deg,#cfc6b3,#cfc6b3_6px,#dcd4c4_6px,#dcd4c4_12px)]" />
          {[...Array(6)].map((_, i) => <div key={i} className="h-1.5 rounded-sm bg-[#b9b2a3]" style={{ width: `${95 - i * 6}%` }} />)}
          <div className="mt-2 inline-block bg-[#c0392b] px-2 py-1 text-[clamp(7px,1.2vw,11px)] font-bold uppercase text-white">Click here!!</div>
        </div>
      </div>
      <p className="mt-[3%] text-center text-[clamp(8px,1.2vw,12px)] italic">[PLACEHOLDER: outdated website screenshot]</p>
    </div>
  );
}

export function AfterMockup() {
  return (
    <div className="flex h-full w-full flex-col bg-[#fbfaf8] p-[4%] font-sans">
      <div className="flex items-center justify-between rounded-lg border border-line bg-white px-[3%] py-[2%]">
        <div className="flex items-center gap-2"><div className="size-4 rounded bg-brand" /><div className="h-2.5 w-20 rounded-full bg-ink/80 max-sm:w-12" /></div>
        <div className="flex items-center gap-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-2 w-10 rounded-full bg-[#c9d1d8] max-sm:hidden" />)}
          <div className="h-[clamp(14px,2.4vw,24px)] w-[clamp(48px,9vw,90px)] rounded-full bg-brand" />
        </div>
      </div>
      <div className="mt-[5%] grid flex-1 grid-cols-[1.1fr_0.9fr] items-center gap-[5%]">
        <div className="space-y-[6%]">
          <div className="h-[clamp(10px,2.4vw,24px)] w-[90%] rounded-md bg-ink" />
          <div className="h-[clamp(10px,2.4vw,24px)] w-[70%] rounded-md bg-ink" />
          <div className="space-y-1.5 pt-1">
            <div className="h-1.5 w-[85%] rounded-full bg-[#c9d1d8]" />
            <div className="h-1.5 w-[70%] rounded-full bg-[#c9d1d8]" />
          </div>
          <div className="flex gap-2 pt-1">
            <div className="h-[clamp(14px,2.6vw,28px)] w-[38%] rounded-md bg-brand" />
            <div className="h-[clamp(14px,2.6vw,28px)] w-[30%] rounded-md border border-[#9ea8b1] bg-white" />
          </div>
        </div>
        <div className="rounded-xl border border-line bg-white p-[6%] shadow-sm">
          <div className="mb-2 h-2 w-1/2 rounded-full bg-ink/70" />
          {[...Array(3)].map((_, i) => <div key={i} className="mb-1.5 h-[clamp(8px,1.6vw,16px)] rounded border border-line bg-[#f6f8fa]" />)}
          <div className="h-[clamp(10px,1.8vw,18px)] rounded bg-brand" />
        </div>
      </div>
      <p className="mt-[3%] text-center text-[clamp(8px,1.2vw,12px)] text-muted">[PLACEHOLDER: revamped website screenshot]</p>
    </div>
  );
}
