/**
 * Industries. The five primary audiences carry photography, automation opportunities
 * and a concept workflow. Legacy industry pages keep their copy so existing URLs work.
 * Opportunities are examples of what can be built, not claims about completed work.
 */
export type PhotoKey =
  | 'restaurant-flame' | 'restaurant-plating' | 'restaurant-dish' | 'realestate-house'
  | 'engineering-drawing' | 'engineering-overhead' | 'logistics-port' | 'logistics-aisle'
  | 'logistics-floor' | 'construction-crew' | 'construction-site' | 'websites-laptop' | 'process-workshop';

export interface Industry {
  slug: string;
  name: string;
  short: string;
  image: PhotoKey | null;
  image2: PhotoKey | null;
  imageAlt: string;
  title: string;
  description: string;
  h1: string[];
  lead: string;
  summary: string;
  opportunities: { title: string; body: string }[];
  /** Three-step concept workflow (sample, not customer data). */
  example: string[] | null;
  start?: string;
}

export const PRIMARY_INDUSTRIES: Industry[] = [
  {
    "slug": "restaurants",
    "name": "Restaurants & takeout",
    "short": "Restaurants",
    "image": "restaurant-flame",
    "image2": "restaurant-dish",
    "imageAlt": "A chef working a flaming pan on a busy restaurant line",
    "title": "Restaurant & Takeout Marketing and Automation | AutomationWorks",
    "description": "Social media content workflows, catering inquiry follow-up and customer feedback routing for restaurants and takeout businesses. Book a free consultation.",
    "h1": [
      "Busy kitchen.",
      "Quiet inbox."
    ],
    "lead": "Keep your feed fresh, answer catering requests while you’re on the line, and send feedback to the right person, without adding another job to service.",
    "summary": "Keep the feed fresh and the catering requests answered, even on a Friday rush.",
    "opportunities": [
      {
        "title": "Content workflows",
        "body": "A weekly plan of posts, stories and reels for every channel you use, drafted from your menu and photos, approved by you, then scheduled."
      },
      {
        "title": "Catering inquiry follow-up",
        "body": "Catering and event requests captured with date, headcount and budget, then answered with a clear next step."
      },
      {
        "title": "Customer feedback routing",
        "body": "Reviews and complaints sorted and sent to the right manager, so issues get handled before they spread."
      }
    ],
    "example": [
      "New catering request: 40 people, Friday",
      "Details captured and checked",
      "Manager notified, reply drafted"
    ]
  },
  {
    "slug": "real-estate",
    "name": "Real estate",
    "short": "Real estate",
    "image": "realestate-house",
    "image2": null,
    "imageAlt": "A modern two-storey house with warm interior lights at dusk",
    "title": "Real Estate Marketing, Lead Qualification & Viewing Automation | AutomationWorks",
    "description": "Property content workflows, inquiry qualification and viewing coordination for real estate teams. Respond faster and keep every lead moving. Free consultation.",
    "h1": [
      "Every inquiry,",
      "answered fast."
    ],
    "lead": "Turn listings into consistent content, qualify buyer and seller inquiries as they arrive, and coordinate viewings without the back-and-forth.",
    "summary": "Listings into content, inquiries into qualified conversations, viewings into the calendar.",
    "opportunities": [
      {
        "title": "Property content workflows",
        "body": "New listings turned into posts, reels outlines and emails from one set of photos and details."
      },
      {
        "title": "Inquiry qualification",
        "body": "Ask the right questions up front: timeline, budget, pre-approval. Route each lead to the right agent."
      },
      {
        "title": "Viewing coordination",
        "body": "Offer available times, confirm bookings and send reminders, all from your existing calendar."
      }
    ],
    "example": [
      "Buyer inquiry on a listing",
      "Timeline and budget qualified",
      "Viewing booked, agent notified"
    ]
  },
  {
    "slug": "engineering",
    "name": "Engineering firms",
    "short": "Engineering",
    "image": "engineering-drawing",
    "image2": "engineering-overhead",
    "imageAlt": "An engineer marking up technical drawings at a desk",
    "title": "Engineering Firm Intake, Document Routing & Reporting Automation | AutomationWorks",
    "description": "Project intake, document routing and status reporting for engineering firms. Spend less time on admin and more on the work. Free consultation.",
    "h1": [
      "Less admin.",
      "More engineering."
    ],
    "lead": "Capture project requests with the details you need, route drawings and documents to the right reviewer, and send status updates without writing them by hand.",
    "summary": "Cleaner project intake, documents that find the right reviewer, and status updates that write themselves.",
    "opportunities": [
      {
        "title": "Project intake",
        "body": "A structured request form that collects scope, location, deadlines and files before the first call."
      },
      {
        "title": "Document routing",
        "body": "Incoming drawings, RFIs and submittals filed, named and sent to the right reviewer automatically."
      },
      {
        "title": "Status reporting",
        "body": "Weekly project updates assembled from your tools and sent to clients in a consistent format."
      }
    ],
    "example": [
      "New RFI received by email",
      "Filed to the project, reviewer assigned",
      "Client status update drafted"
    ]
  },
  {
    "slug": "logistics",
    "name": "Shipping & logistics",
    "short": "Logistics",
    "image": "logistics-port",
    "image2": "logistics-aisle",
    "imageAlt": "Container ship being loaded by cranes at a busy port",
    "title": "Shipping & Logistics Quote Intake, Notifications & Document Automation | AutomationWorks",
    "description": "Quote intake, shipment notifications and document processing for shipping and logistics companies. Fewer manual updates, faster responses. Free consultation.",
    "h1": [
      "Freight moves fast.",
      "So should replies."
    ],
    "lead": "Collect complete quote requests, keep customers updated at every milestone, and pull the details out of bills of lading and invoices without retyping them.",
    "summary": "Complete quote requests, proactive shipment updates, and paperwork that processes itself.",
    "opportunities": [
      {
        "title": "Quote intake",
        "body": "Origin, destination, dimensions, weight and dates collected in one request, ready to price."
      },
      {
        "title": "Shipment notifications",
        "body": "Customers told when freight is picked up, delayed or delivered, without someone sending each email."
      },
      {
        "title": "Document processing",
        "body": "Key fields read from BOLs, PODs and invoices and entered into your systems for review."
      }
    ],
    "example": [
      "Proof of delivery uploaded",
      "Fields extracted and checked",
      "Customer notified, invoice queued"
    ]
  },
  {
    "slug": "construction",
    "name": "Contractors & construction",
    "short": "Construction",
    "image": "construction-crew",
    "image2": "construction-site",
    "imageAlt": "Construction crew in orange safety gear working on a site, seen from above",
    "title": "Construction Websites & Quote Automation | AutomationWorks",
    "description": "Websites, quote request forms and estimate workflows for contractors. Collect job details, organize inquiries and keep projects moving. Free consultation.",
    "h1": [
      "Win the job.",
      "Then run it."
    ],
    "lead": "Follow up on every estimate, collect job details before you call back, and keep crews and clients updated as work moves forward.",
    "summary": "Estimates followed up, jobs scoped before the call, crews and clients kept in the loop.",
    "opportunities": [
      {
        "title": "Estimate follow-up",
        "body": "Polite, timely follow-ups on open estimates until the client says yes, no or not yet."
      },
      {
        "title": "Job intake",
        "body": "Requests with photos, measurements, location and timing, sorted by job type before you call back."
      },
      {
        "title": "Scheduling & project updates",
        "body": "Crew schedules and client progress updates sent from the tools you already use."
      }
    ],
    "example": [
      "Estimate sent 3 days ago",
      "Follow-up sent, client replied",
      "Site visit scheduled"
    ]
  }
];

export const LEGACY_INDUSTRIES: Industry[] = [
  {
    "slug": "home-services",
    "name": "Home services",
    "short": "Home services",
    "image": null,
    "image2": null,
    "imageAlt": "",
    "title": "Home Service Websites & Booking Request Forms | AutomationWorks",
    "description": "Websites, cleaning estimates and service request automation for home service businesses. Managed monthly support and a free consultation.",
    "h1": [
      "Less back-and-forth.",
      "More organized service."
    ],
    "lead": "Make it easier to request cleaning, landscaping, or another home service. We connect your website to intake forms, estimate rules, and team notifications.",
    "summary": "Cleaning estimates and service requests.",
    "opportunities": [
      {
        "title": "Service requests that explain the job",
        "body": "Ask about property size, service frequency, access, and the work required. Route out-of-area requests for review before your team spends time quoting."
      },
      {
        "title": "Estimate ranges based on your rules",
        "body": "A cleaning calculator can combine bedrooms, bathrooms, frequency, and extras. Show a clear estimate and explain what still requires a confirmed quote."
      },
      {
        "title": "A practical scheduling handoff",
        "body": "Send the request to your existing process and confirm what happens next. A request is separate from an appointment; live availability and booking integrations require a defined scope."
      }
    ],
    "example": null,
    "start": "A clear service request form is often the first win. Estimate rules, routing and scheduling connections depend on how your business runs, so we scope them with you."
  },
  {
    "slug": "auto-detailing",
    "name": "Auto detailing",
    "short": "Auto detailing",
    "image": null,
    "image2": null,
    "imageAlt": "",
    "title": "Auto Detailing Websites & Quote Request Tools | AutomationWorks",
    "description": "Auto detailing websites, package selectors and quote request workflows. Help customers choose services and send your team useful details. Free consultation.",
    "h1": [
      "A better way",
      "to request a detail."
    ],
    "lead": "Show your detailing packages clearly and collect vehicle details before you quote. We build websites, package selectors, and request workflows for detailing businesses.",
    "summary": "Package selection and quote requests.",
    "opportunities": [
      {
        "title": "Clear package selection",
        "body": "Explain interior, exterior, and combined packages with the inclusions customers need to compare. Collect vehicle size and desired add-ons in the same request."
      },
      {
        "title": "Condition-based quote review",
        "body": "Ask about pet hair, stains, and vehicle condition. Illustrative calculations can show a starting point while keeping inspection-dependent charges subject to confirmation."
      },
      {
        "title": "Fewer details lost between messages",
        "body": "Deliver the selected package and vehicle details to a spreadsheet or supported tool. Reminders and appointment software connections can be added after checking compatibility."
      }
    ],
    "example": null,
    "start": "Some shops start by improving an existing service page; others need a vehicle intake form first. A live quote calculator is possible, and we scope it to your rules."
  },
  {
    "slug": "salons",
    "name": "Salons & beauty",
    "short": "Salons & beauty",
    "image": null,
    "image2": null,
    "imageAlt": "",
    "title": "Salon Websites & Service Inquiry Automation | AutomationWorks",
    "description": "Modern salon websites, service inquiry forms and client follow-up workflows. Connect your existing booking tools. Book a free AutomationWorks consultation.",
    "h1": [
      "A salon website",
      "that makes the next step easy."
    ],
    "lead": "Help clients understand your services and send a useful inquiry. We improve salon and beauty websites and connect intake to the booking process you already use.",
    "summary": "Service inquiries and add-on selection.",
    "opportunities": [
      {
        "title": "A service menu people can understand",
        "body": "Organize treatments, starting prices, durations, and add-ons. Explain where consultations are needed before a service or final price can be confirmed."
      },
      {
        "title": "Useful pre-appointment questions",
        "body": "Gather service preferences, desired timing, and the details your team needs to respond. Keep sensitive client information within tools suited to your requirements."
      },
      {
        "title": "Connect your existing booking process",
        "body": "Link to your booking provider or scope a supported integration. Inquiry forms can send structured details to your team without implying a slot has been reserved."
      }
    ],
    "example": null,
    "start": "A clearer service menu and better inquiry questions are common starting points. Booking changes depend on your platform, so we review it with you first."
  },
  {
    "slug": "fitness",
    "name": "Fitness studios",
    "short": "Fitness studios",
    "image": null,
    "image2": null,
    "imageAlt": "",
    "title": "Fitness Studio Websites & Membership Intake | AutomationWorks",
    "description": "Fitness studio websites, membership inquiries and trial request workflows. Explain your packages and organize new member follow-ups. Free consultation.",
    "h1": [
      "Turn interest into",
      "a clear next step."
    ],
    "lead": "Make memberships and session packages easier to compare. We build fitness studio websites, trial request forms, and organized follow-ups for prospective members.",
    "summary": "Membership inquiries and session packages.",
    "opportunities": [
      {
        "title": "Membership options with clear pricing",
        "body": "Explain class bundles, session counts, and recurring fees so prospects can compare what fits. A calculator can demonstrate your own package rules."
      },
      {
        "title": "Trial and membership requests",
        "body": "Collect preferred sessions, general goals, and availability, then notify the right team member. A request stays separate from a confirmed class or membership purchase."
      },
      {
        "title": "Follow up through your current tools",
        "body": "Send inquiries to a supported CRM or spreadsheet and track the next action. Capacity, payments, and membership-system changes require a separate integration review."
      }
    ],
    "example": null,
    "start": "Most studios start with trial inquiries and one follow-up task. Payment and class-booking systems are reviewed separately so nothing you rely on breaks."
  },
  {
    "slug": "accounting",
    "name": "Accounting firms",
    "short": "Accounting firms",
    "image": "websites-laptop",
    "image2": null,
    "imageAlt": "",
    "title": "Accounting Websites & Client Intake Automation | AutomationWorks",
    "description": "Accounting firm websites, bookkeeping intake forms and client portals. Organize service inquiries and monthly workflows. Free consultation with AutomationWorks.",
    "h1": [
      "A clearer start",
      "for your next client."
    ],
    "lead": "Explain your accounting services and collect the details needed for an initial conversation. We build firm websites, bookkeeping intake forms, and client workflow connections.",
    "summary": "Client intake and monthly service estimates.",
    "opportunities": [
      {
        "title": "Bookkeeping inquiries with context",
        "body": "Ask about business type, transaction volume, payroll needs, and current software. Give your team a structured starting point for a tailored service quote."
      },
      {
        "title": "Monthly service estimates",
        "body": "Use agreed service tiers and volume bands to show an indicative range. Your firm reviews the requirements before confirming scope, fees, and professional engagement."
      },
      {
        "title": "A portal suited to your process",
        "body": "A client portal can show status and agreed file views using a supported platform. Sensitive records, permissions, retention, and software suitability need review before implementation."
      }
    ],
    "example": null,
    "start": "A structured intake form is a practical first step. A client portal, accounting-system connections and document collection are tailored to how your firm works."
  },
  {
    "slug": "property-management",
    "name": "Property management",
    "short": "Property management",
    "image": "realestate-house",
    "image2": null,
    "imageAlt": "",
    "title": "Property Management Websites & Request Automation | AutomationWorks",
    "description": "Property management websites, maintenance request forms and tenant workflow tools. Route issues and organize updates. Free AutomationWorks consultation.",
    "h1": [
      "Maintenance requests.",
      "Better organized."
    ],
    "lead": "Give residents a clear way to report a problem and help your team organize the response. We build property management websites, maintenance forms, and workflow connections.",
    "summary": "Maintenance requests and priority routing.",
    "opportunities": [
      {
        "title": "Maintenance intake with useful context",
        "body": "Collect property and unit details, issue category, access notes, and a description. Structure the information so your team can assess the request before assigning work."
      },
      {
        "title": "Routing your team can review",
        "body": "Flag requests using agreed rules and notify the responsible person. Emergency instructions must remain prominent: an online form is not an emergency response channel."
      },
      {
        "title": "Status updates without another phone call",
        "body": "A supported portal can show request status and relevant files to authorized users. Property software integrations, tenant permissions, and changes to records need a defined scope."
      }
    ],
    "example": null,
    "start": "Maintenance intake is usually the place to start. Routing, notifications, a tenant portal and property-system connections can follow once intake is reliable."
  }
];

export const INDUSTRIES: Industry[] = [...PRIMARY_INDUSTRIES, ...LEGACY_INDUSTRIES];
export const industryBySlug = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
