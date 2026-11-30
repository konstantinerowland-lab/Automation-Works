import CompareSlider from './CompareSlider';
import { AfterMockup, BeforeMockup } from './SiteMockups';

/** Interactive island for /website-automation/. Sample mock-ups, not client work. */
export default function WebsiteShowcase({ beforePhoto, afterPhoto }: { beforePhoto: string; afterPhoto: string }) {
  return (
    <>
      <style>{`@keyframes sitemock-marquee{from{transform:translateX(60%)}to{transform:translateX(-100%)}}.sitemock-marquee{animation:sitemock-marquee 16s linear infinite}@media (prefers-reduced-motion: reduce){.sitemock-marquee{animation:none}}`}</style>
      <CompareSlider
        label="Drag or use arrow keys to compare a sample outdated website with a sample redesigned website"
        beforeLabel="Before (sample)"
        afterLabel="After (sample)"
        before={<BeforeMockup photo={beforePhoto} />}
        after={<AfterMockup photo={afterPhoto} />}
        initial={50}
      />
    </>
  );
}
