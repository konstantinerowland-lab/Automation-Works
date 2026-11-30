import CompareSlider from './CompareSlider';
import { AfterMockup, BeforeMockup } from './SiteMockups';

/** Interactive island for /website-automation/. Placeholder content only. */
export default function WebsiteShowcase() {
  return (
    <CompareSlider
      label="Drag or use arrow keys to compare the placeholder before and after website"
      beforeLabel="Before (placeholder)"
      afterLabel="After (placeholder)"
      before={<BeforeMockup />}
      after={<AfterMockup />}
      initial={52}
    />
  );
}
