import type { PhotoKey } from './industries';
import type { IconName } from '../components/Icon';

export interface Pillar {
  key: 'marketing' | 'websites' | 'operations';
  number: string;
  name: string;
  /** Homepage pillar headline. */
  tagline: string;
  href: string;
  /** ?service= value for the consultation form. */
  service: 'marketing' | 'website' | 'operations';
  image: PhotoKey;
  imageAlt: string;
  title: string;
  description: string;
  h1: [string, string];
  lead: string;
  summary: string;
  deliverables: string[];
  capabilities: { icon: IconName; title: string; body: string }[];
  outcomes: string[];
  faq: { q: string; a: string }[];
}

const PRICING = 'Every business is different, so we quote each project individually after a free consultation. You’ll get a clear written proposal with no obligation.';

export const PILLARS: Pillar[] = [
  {
    key: 'marketing',
    number: '01',
    name: 'Marketing',
    tagline: 'Marketing that keeps moving.',
    href: '/social-media-automation/',
    service: 'marketing',
    image: 'restaurant-dish',
    imageAlt: 'A plated dish on a restaurant table during dinner service',
    title: 'Social Media Marketing Automation for Every Platform | AutomationWorks',
    description:
      'Social media content workflows, scheduling, inquiry routing and reporting across Instagram, Facebook, TikTok, LinkedIn, YouTube, X, Pinterest and Google Business Profile. Consistent marketing without the daily grind. Free consultation.',
    h1: ['Marketing that', 'keeps moving.'],
    lead: 'We set up the workflow that plans, drafts, schedules and reports on all of your social media channels, and turns messages into inquiries your team can act on.',
    summary: 'Consistent content on every social platform, scheduled posts, and messages that turn into real inquiries.',
    deliverables: ['Every social platform', 'Content calendar & approvals', 'Scheduling across channels', 'DM & comment inquiry routing', 'Monthly reporting'],
    capabilities: [
      { icon: 'calendar', title: 'Content workflows', body: 'A content plan for each month, built from your photos, menu, listings or projects. Drafts arrive for approval; nothing posts without a yes.' },
      { icon: 'share', title: 'Scheduling everywhere', body: 'Approved posts go out to Instagram, Facebook, TikTok, LinkedIn, YouTube, X, Pinterest and your Google Business Profile, formatted for each.' },
      { icon: 'messages', title: 'Inquiry routing', body: 'DMs and comments that look like real inquiries are captured with the details and sent to the right person.' },
      { icon: 'star', title: 'Review requests', body: 'A friendly request after a finished job, order or viewing, so happy customers remember to leave a review.' },
      { icon: 'chart', title: 'Plain-language reporting', body: 'A short monthly summary: what went out, what people responded to, and what to try next.' },
      { icon: 'pen', title: 'Caption drafting', body: 'Drafts written in your tone of voice to save time. You edit, approve or reject every one.' },
    ],
    outcomes: ['More consistent marketing', 'Faster replies to inquiries', 'Less time spent posting'],
    faq: [
      { q: 'How much does marketing automation cost?', a: PRICING },
      { q: 'Will anything post without my approval?', a: 'No. Drafts wait for a person on your team to approve them. You can edit or reject anything.' },
      { q: 'Which platforms do you work with?', a: 'All the major ones: Instagram, Facebook, TikTok, LinkedIn, YouTube, X, Pinterest, Threads and Google Business Profile. We confirm your channels and any platform limits during the consultation.' },
      { q: 'Do I keep my accounts?', a: 'Always. Your accounts stay registered to your business. We work with the access you give us, and you can remove it at any time.' },
    ],
  },
  {
    key: 'websites',
    number: '02',
    name: 'Websites',
    tagline: 'Websites built to win business.',
    href: '/website-automation/',
    service: 'website',
    image: 'websites-laptop',
    imageAlt: 'A laptop showing a website analytics dashboard on a desk',
    title: 'Website Redesign & Lead Capture for Small Businesses | AutomationWorks',
    description:
      'Website redesigns and redevelopment with lead capture, qualification, follow-up and appointment booking built in. A stronger online presence that brings in work. Free consultation.',
    h1: ['Websites built to', 'win business.'],
    lead: 'We redesign and rebuild websites that load fast, look right on every phone, and turn visitors into qualified inquiries and booked appointments.',
    summary: 'Redesigns and rebuilds with lead capture, qualification and booking built in.',
    deliverables: ['Redesign & redevelopment', 'Lead capture & qualification', 'Booking & quote flows', 'Speed, SEO & mobile'],
    capabilities: [
      { icon: 'layout', title: 'Redesign & redevelopment', body: 'A clear, modern site built around what your customers need to do: understand you, trust you, and get in touch.' },
      { icon: 'inbox', title: 'Lead capture & qualification', body: 'Forms that ask the right questions up front and route each inquiry to the right person with the details they need.' },
      { icon: 'calendar', title: 'Appointment booking', body: 'Visitors pick a time for a call, viewing or estimate, connected to the calendar your team already uses.' },
      { icon: 'send', title: 'Follow-up that happens', body: 'Confirmation and follow-up emails sent on time, every time, so warm leads don’t go cold.' },
      { icon: 'gauge', title: 'Speed, SEO & mobile', body: 'Fast pages, clean search listings and layouts that work properly on a phone.' },
      { icon: 'lifebuoy', title: 'Ongoing care', body: 'Updates, checks and small changes handled after launch, if you want us to look after it.' },
    ],
    outcomes: ['A stronger online presence', 'Better inquiry handling', 'More booked conversations'],
    faq: [
      { q: 'How much does a website project cost?', a: PRICING },
      { q: 'Do I need a full redesign?', a: 'Not always. Sometimes faster pages, a clearer form and a booking flow fix most of the problem. We’ll tell you honestly which approach makes sense.' },
      { q: 'Will my site stay up during the work?', a: 'Yes. We build and test on a separate preview link and only switch over once you’ve approved it.' },
      { q: 'Who owns the website?', a: 'Your website assets and business-specific configuration are handed over as agreed in your proposal. Domains and third-party accounts should be registered to your business.' },
    ],
  },
  {
    key: 'operations',
    number: '03',
    name: 'Operations',
    tagline: 'Operations that work together.',
    href: '/operations-automation/',
    service: 'operations',
    image: 'logistics-floor',
    imageAlt: 'A busy warehouse floor with shelving and parcels ready to ship',
    title: 'Workflow, CRM & Email Automation for Businesses | AutomationWorks',
    description:
      'Email, CRM and admin workflow automation, custom integrations between business tools, and industry-specific automation built around how you actually work. Free consultation.',
    h1: ['Operations that', 'work together.'],
    lead: 'We connect the tools you already use, automate the repetitive admin between them, and build workflows around the way your business actually runs.',
    summary: 'Email, CRM and admin workflows, plus custom integrations between the tools you already use.',
    deliverables: ['Email & CRM automation', 'Admin workflow automation', 'Custom integrations', 'Client portals & reporting'],
    capabilities: [
      { icon: 'workflow', title: 'Admin workflows', body: 'The repetitive steps between an inquiry, a quote, a job and an invoice, handled automatically and checked by your team.' },
      { icon: 'plug', title: 'Custom integrations', body: 'Your CRM, inbox, calendar, accounting and job tools passing information to each other instead of being retyped.' },
      { icon: 'file', title: 'Document processing', body: 'Key details read from forms, PDFs and attachments, filed in the right place and flagged for review.' },
      { icon: 'bell', title: 'Notifications & updates', body: 'Customers, crews and managers told what they need to know at each milestone.' },
      { icon: 'users', title: 'Client portals', body: 'A branded place for clients to see status, share files and make requests.' },
      { icon: 'chart', title: 'Reporting', body: 'Weekly summaries assembled from your tools, so you can see what’s happening without chasing it.' },
    ],
    outcomes: ['Fewer repetitive tasks', 'Fewer things falling through the cracks', 'Faster responses'],
    faq: [
      { q: 'How much does workflow automation cost?', a: PRICING },
      { q: 'Do I have to change the software I use?', a: 'Usually not. We start with what you already use and only suggest a change when it clearly helps. Any third-party costs are listed in your proposal.' },
      { q: 'Will automation replace my staff?', a: 'That isn’t the goal. We take repetitive admin off your team’s plate so they can spend time on customers and the work itself. People stay in charge of decisions and approvals.' },
      { q: 'What if something breaks?', a: 'We test every workflow with you before launch, and ongoing monitoring and fixes can be part of your proposal.' },
    ],
  },
];

export const pillarByKey = (key: Pillar['key']) => PILLARS.find((p) => p.key === key)!;
