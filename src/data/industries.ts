/**
 * Industry landing pages. Titles, descriptions, headlines and cards are carried
 * over from the previous static pages. The old "Where to start" paragraphs named
 * priced packages; `start` replaces them with consultation-model copy.
 */
export interface Industry {
  slug: string;
  name: string;
  short: string;
  title: string;
  description: string;
  h1: [string, string];
  lead: string;
  heading: string;
  cards: { title: string; body: string }[];
  start: string;
}

export const INDUSTRIES: Industry[] = [
  {
    "slug": "construction",
    "name": "Construction",
    "short": "Quote requests, estimates, and job intake.",
    "title": "Construction Websites & Quote Automation | AutomationWorks",
    "description": "Websites, quote request forms and estimate workflows for contractors. Collect job details, organize inquiries and keep projects moving. Free consultation.",
    "h1": [
      "Websites & automation",
      "for contractors."
    ],
    "lead": "Collect better job details before you call back. We build contractor websites, quote request forms, and workflows that organize each inquiry for your team.",
    "heading": "Practical systems for construction.",
    "cards": [
      {
        "title": "Quote requests with the right details",
        "body": "Ask for project type, dimensions, site location, timing, and access requirements. Conditional questions keep a fence inquiry different from a renovation request."
      },
      {
        "title": "Estimates your team can review",
        "body": "Use your own pricing rules to prepare a draft estimate, then route it for review. Changes in materials, site conditions, and scope stay subject to your approval."
      },
      {
        "title": "A clearer project handoff",
        "body": "Send approved requests to a spreadsheet or supported project tool. A client portal can share project status and files with the appropriate customer."
      }
    ],
    "start": "Many contractors start with a better quote request form, then add review steps or a client portal once intake is working. We’ll look at how jobs come in today and recommend one practical first step."
  },
  {
    "slug": "real-estate",
    "name": "Real estate",
    "short": "Buyer inquiries and client follow-ups.",
    "title": "Real Estate Websites & Lead Automation | AutomationWorks",
    "description": "Real estate websites, buyer intake forms and lead follow-up workflows. Organize inquiries and client updates with AutomationWorks. Free consultation.",
    "h1": [
      "More organized",
      "real estate inquiries."
    ],
    "lead": "Give buyers and sellers an easy way to tell you what they need. We build real estate websites, structured intake forms, and follow-up workflows around your existing tools.",
    "heading": "Practical systems for real estate.",
    "cards": [
      {
        "title": "Buyer and seller intake",
        "body": "Collect preferred areas, property types, budget ranges, and moving timelines. Send each inquiry to the right agent with enough context for a useful first conversation."
      },
      {
        "title": "Follow-ups with a clear next step",
        "body": "Connect a supported CRM or spreadsheet, assign an owner, and prepare a response or reminder. You choose the message, timing, and when a person takes over."
      },
      {
        "title": "Client updates in one place",
        "body": "A branded portal can organize agreed milestones and shared files. Listing feeds, brokerage approvals, and transaction-system connections are scoped separately."
      }
    ],
    "start": "Many teams start with buyer and seller intake, then add agent assignment or client updates. We’ll review the CRM and tools you already use before recommending anything new."
  },
  {
    "slug": "home-services",
    "name": "Home services",
    "short": "Cleaning estimates and service requests.",
    "title": "Home Service Websites & Booking Request Forms | AutomationWorks",
    "description": "Websites, cleaning estimates and service request automation for home service businesses. Managed monthly support and a free consultation.",
    "h1": [
      "Less back-and-forth.",
      "More organized service."
    ],
    "lead": "Make it easier to request cleaning, landscaping, or another home service. We connect your website to intake forms, estimate rules, and team notifications.",
    "heading": "Practical systems for home services.",
    "cards": [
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
    "start": "A clear service request form is often the first win. Estimate rules, routing and scheduling connections depend on how your business runs, so we scope them with you."
  },
  {
    "slug": "auto-detailing",
    "name": "Auto detailing",
    "short": "Package selection and quote requests.",
    "title": "Auto Detailing Websites & Quote Request Tools | AutomationWorks",
    "description": "Auto detailing websites, package selectors and quote request workflows. Help customers choose services and send your team useful details. Free consultation.",
    "h1": [
      "A better way",
      "to request a detail."
    ],
    "lead": "Show your detailing packages clearly and collect vehicle details before you quote. We build websites, package selectors, and request workflows for detailing businesses.",
    "heading": "Practical systems for auto detailing.",
    "cards": [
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
    "start": "Some shops start by improving an existing service page; others need a vehicle intake form first. A live quote calculator is possible, and we scope it to your rules."
  },
  {
    "slug": "salons",
    "name": "Salons & beauty",
    "short": "Service inquiries and add-on selection.",
    "title": "Salon Websites & Service Inquiry Automation | AutomationWorks",
    "description": "Modern salon websites, service inquiry forms and client follow-up workflows. Connect your existing booking tools. Book a free AutomationWorks consultation.",
    "h1": [
      "A salon website",
      "that makes the next step easy."
    ],
    "lead": "Help clients understand your services and send a useful inquiry. We improve salon and beauty websites and connect intake to the booking process you already use.",
    "heading": "Practical systems for salons & beauty.",
    "cards": [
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
    "start": "A clearer service menu and better inquiry questions are common starting points. Booking changes depend on your platform, so we review it with you first."
  },
  {
    "slug": "fitness",
    "name": "Fitness studios",
    "short": "Membership inquiries and session packages.",
    "title": "Fitness Studio Websites & Membership Intake | AutomationWorks",
    "description": "Fitness studio websites, membership inquiries and trial request workflows. Explain your packages and organize new member follow-ups. Free consultation.",
    "h1": [
      "Turn interest into",
      "a clear next step."
    ],
    "lead": "Make memberships and session packages easier to compare. We build fitness studio websites, trial request forms, and organized follow-ups for prospective members.",
    "heading": "Practical systems for fitness studios.",
    "cards": [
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
    "start": "Most studios start with trial inquiries and one follow-up task. Payment and class-booking systems are reviewed separately so nothing you rely on breaks."
  },
  {
    "slug": "accounting",
    "name": "Accounting firms",
    "short": "Client intake and monthly service estimates.",
    "title": "Accounting Websites & Client Intake Automation | AutomationWorks",
    "description": "Accounting firm websites, bookkeeping intake forms and client portals. Organize service inquiries and monthly workflows. Free consultation with AutomationWorks.",
    "h1": [
      "A clearer start",
      "for your next client."
    ],
    "lead": "Explain your accounting services and collect the details needed for an initial conversation. We build firm websites, bookkeeping intake forms, and client workflow connections.",
    "heading": "Practical systems for accounting firms.",
    "cards": [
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
    "start": "A structured intake form is a practical first step. A client portal, accounting-system connections and document collection are tailored to how your firm works."
  },
  {
    "slug": "property-management",
    "name": "Property management",
    "short": "Maintenance requests and priority routing.",
    "title": "Property Management Websites & Request Automation | AutomationWorks",
    "description": "Property management websites, maintenance request forms and tenant workflow tools. Route issues and organize updates. Free AutomationWorks consultation.",
    "h1": [
      "Maintenance requests.",
      "Better organized."
    ],
    "lead": "Give residents a clear way to report a problem and help your team organize the response. We build property management websites, maintenance forms, and workflow connections.",
    "heading": "Practical systems for property management.",
    "cards": [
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
    "start": "Maintenance intake is usually the place to start. Routing, notifications, a tenant portal and property-system connections can follow once intake is reliable."
  }
];

export const industryBySlug = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
