// Plain-Markdown summaries of each website for AI assistants and agents (llmstxt.org). Served at
// /llms.txt, and at /index.md (and at / when a client asks for text/markdown) on each domain. Built from
// the same config and data as the pages, so prices, areas and contact details always match the site.
import { residential, enabledPlans, money } from "@/config/residential";
import { cityPages } from "@/components/residential/cities";
import { faqs } from "@/components/residential/faq";
import { SITE } from "@/components/residential/schema";
import { livePostsFor, postUrl } from "@/lib/blog";
import { VALET, DOORSTEP, type Site } from "@/lib/sites";
import { homeFaqs } from "@/lib/valetHome";


function doorstepMarkdown() {
  const { contact } = residential;
  const plans = enabledPlans()
    .map((p) => {
      const per = p.billing === "monthly" ? "/month" : "";
      return `- ${p.name}: ${money(p.basePrice)}${per}. Up to ${p.includedBins} cans; extra cans ${money(p.extraBinPrice)} each${per}.`;
    })
    .join("\n");

  return `# Doorstep Disposal

> Doorstep Disposal is a trash-to-curb (trash can valet) service for homes and short-term rentals in San Diego and North County, California. Every week we take trash, recycling and green waste cans to the curb the evening before pickup and bring them back after. It is run by Valet Waste Disposal LLC (Doorstep Disposal is its DBA), a locally owned company based in Solana Beach that also provides nightly valet trash for apartment communities. Operating since June 2026.

Contact: call or text ${contact.phone}, email ${contact.email}.

Sign up and book service online: ${SITE}/residential/signup

AI apps: a public, read-only MCP server is at ${SITE}/mcp (service details and service area check).

## Residential trash-to-curb service

- What it is: also called trash can valet, bin valet, can-to-curb or curbside trash can service.
- No one needs to be home. Customers tell us where the cans are kept and add a gate code if needed.
- We follow each city's holiday collection schedule.
- Staff are background-checked.
- Trash can cleaning: available as an add-on, by quote. Not included in the plan price.
- Not offered: bulky items, junk removal.
- Steep driveways, stairs or a long walk to the curb may get a custom quote.

Why people use it: the City of San Diego does not offer a trash can valet or can-to-curb service. Its trash service is curbside only: residents must put their own bins at the curb on pickup day and bring them back. The City offers help moving bins only to residents who qualify for its assisted collection for physical disabilities. Doorstep Disposal does this for anyone, every week.

Pricing:
${plans}

Book online: ${SITE}/residential/signup

## Service area

Cities and neighborhoods: ${residential.serviceCities.join(", ")}.

ZIP codes served: ${[...residential.serviceZips].sort().join(", ")}.

Outside these ZIPs, customers can join the waitlist. Check an address: ${SITE}/residential/service-area

## Short-term rental property managers and hosts (Airbnb, Vrbo)

Same service and price as homeowners. Guests don't need to know the trash day: cans go out the evening before pickup and come back after, logged by GPS with photos. Hosts can add up to ${residential.maxPropertiesPerSignup} properties in one sign-up with one checkout, each with its own trash day and notes.

## Apartment communities (valet trash)

Valet Waste Disposal provides nightly doorstep valet trash for apartment communities across San Diego County, with GPS check-ins, photo-verified service reports and recycling checks. Phone 619-324-8875.

## Pages

- [Trash-to-curb service for homes](${SITE}/)
- [Sign up / book service](${SITE}/residential/signup)
- [Pricing](${SITE}/residential/pricing)
- [Service area and ZIP check](${SITE}/residential/service-area)
- [Trash can valet in North County San Diego](${SITE}/residential/north-county)
- [Short-term rental trash service (Airbnb, Vrbo)](${SITE}/hosts)
- [Service for seniors](${SITE}/residential/seniors)
- [Partners: property managers, HOAs, senior care](${SITE}/residential/partners)
- [FAQ](${SITE}/residential/faq)
- [When is trash day? Pickup day finder for San Diego County](${SITE}/residential/trash-day)
- [About us](${SITE}/about)
- [Contact us](${SITE}/contact)
- [Apartment valet trash](${VALET}/)

## Articles for homeowners and hosts

${livePostsFor("doorstep").map((p) => `- [${p.title}](${postUrl(p.slug)}): ${p.description}`).join("\n")}

## City pages

${cityPages.map((c) => `- [${c.name}](${SITE}/residential/${c.slug})`).join("\n")}

## Common questions

${faqs.map((f) => `Q: ${f.q}\nA: ${f.a}${f.link ? ` ${f.link.label}: ${SITE}${f.link.href}` : ""}`).join("\n\n")}
`;
}

function valetMarkdown() {
  return `# Valet Waste Disposal

> Valet Waste Disposal provides nightly doorstep valet trash for apartment communities across San Diego County, California. Residents set a lidded bin outside their door in the evening, and a uniformed, background-checked attendant carries the bag to the community's dumpster or compactor, tidies and levels the dumpster pad, and sends the property a photo-verified report. Locally owned in San Diego.

Contact: call or text 619-324-8875, email contact@valetwastedisposal.com. To get a quote, book a free 15-minute walk of the property's dumpster pads: ${VALET}/#contact

AI apps: a public, read-only MCP server is at ${VALET}/mcp (service details).

## Service

- Doorstep trash pickup 3 to 5 nights a week, with lidded bins provided for every unit.
- A typical night: residents set out by 6 PM, the attendant checks in by GPS at 7 PM, every door is serviced from 7 to 10 PM, and the property gets a photo-verified report by 11 PM.
- Every bag goes into the dumpster or compactor, never down a chute or beside the dumpster. Dumpsters are leveled and the pad is swept each night.
- Recycling and organics are checked for SB 1383 and picked up twice a week.
- Resident app: residents can call the attendant back while the attendant is on the property. Violation notices include a photo and the reason.
- Bulky item pickups on request, quoted from a photo before anything is removed.
- Greystar NetVendor compliant, with auto and commercial liability insurance. Attendants are W-2 employees, background-checked and uniformed.
- Pricing is a flat monthly fee per unit (a per-door fee). Lease-up communities get customized pricing. Service can start about 30 days after the walk-through.

Service area: San Diego County, including San Diego, Chula Vista, National City, La Mesa, El Cajon, Santee, Escondido, San Marcos, Vista, Oceanside, Carlsbad and Encinitas.

## Pages

- [Valet trash for San Diego apartments](${VALET}/)
- [App demo: attendant, resident and property manager views](${VALET}/app)
- [Blog](${VALET}/blog)
- [About us](${VALET}/about)
- [Contact us](${VALET}/contact)
- [Privacy notice](${VALET}/privacy)
- [Trash-to-curb service for homes and short-term rentals (Doorstep Disposal)](${DOORSTEP}/)

## Articles for apartment managers

${livePostsFor("valet").map((p) => `- [${p.title}](${postUrl(p.slug)}): ${p.description}`).join("\n")}

## Common questions

${homeFaqs.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n")}
`;
}

export const siteMarkdown = (site: Site) => (site === "valet" ? valetMarkdown() : doorstepMarkdown());
