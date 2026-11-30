export const SITE_URL = 'https://www.automationworks.ca';
export const SITE_NAME = 'AutomationWorks';
export const OG_IMAGE = `${SITE_URL}/social-preview.png`;

export const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Social Media', href: '/social-media-automation/' },
  { label: 'Websites', href: '/website-automation/' },
  { label: 'Industries', href: '/#industries' },
] as const;

/** Values sent as `package` to /api/consultations. Keep in sync with the form. */
export const SERVICES = [
  { value: 'Social Media Automation', param: 'social-media' },
  { value: 'Website Automation & Revamps', param: 'website' },
  { value: 'Workflow Automation & Portals', param: 'workflow' },
  { value: 'Not sure yet', param: 'not-sure' },
] as const;

export type ServiceParam = (typeof SERVICES)[number]['param'];

export const DEPARTMENTS = [
  {
    key: 'social-media',
    eyebrow: 'Department',
    title: 'Social Media Automation',
    body: 'Plan, approve and publish posts across your channels without the daily scramble. Replies, review requests and monthly reports included.',
    href: '/social-media-automation/',
    cta: 'Explore social media',
    icon: 'megaphone',
  },
  {
    key: 'website',
    eyebrow: 'Department',
    title: 'Website Automation & Revamps',
    body: 'Turn an outdated website into one that brings in inquiries, routes them to the right person and stays fast on any phone.',
    href: '/website-automation/',
    cta: 'Explore websites',
    icon: 'layout',
  },
  {
    key: 'workflow',
    eyebrow: 'Our core service',
    title: 'Business Workflow Automation & Client Portals',
    body: 'Forms, follow-ups, approvals and a branded client portal, connected to the tools you already use. See it for your industry.',
    href: '/#industries',
    cta: 'Find your industry',
    icon: 'workflow',
  },
] as const;

export const CONSULTATION_REASSURANCE = 'Free. 20 minutes. No payment details. No obligation.';
