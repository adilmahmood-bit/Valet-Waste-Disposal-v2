import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Footer from "@/components/Footer";
import { PostHeader, PostFaqs } from "@/components/blog/PostParts";
import { getPost, postMetadata, postJsonLd } from "@/lib/blogPage";

// "What is valet trash?" for property managers. Built from Adil's notes on the open and closed deals in
// HubSpot (read 2026-12-03): what managers asked for, why they wanted it, and why earlier programs failed.
// Properties and people stay anonymous. Resident quotes are short lines from public Google reviews.
const post = getPost("what-is-valet-trash");
export const metadata = postMetadata(post);

const faqs = [
  {
    q: "What is valet trash?",
    a: "Valet trash, also called doorstep trash pickup, is an apartment amenity where residents set a bagged, lidded bin outside their door in the evening and an attendant collects it and carries it to the community's dumpster or compactor. It usually runs 3 to 5 nights a week.",
  },
  {
    q: "How much does valet trash cost?",
    a: "A flat monthly fee per unit, often called a per-door fee. It depends on several factors, like the property's layout and unit count.",
  },
  {
    q: "Do residents have to use valet trash?",
    a: "It's usually set up community-wide, with every unit enrolled, rather than as an individual opt-in. That's why the service has to be reliable and visible: residents who don't see it working will complain.",
  },
  {
    q: "What happens if a resident misses the pickup window?",
    a: "With our resident app, they can call the attendant back while the attendant is still on the property, as many times as they need. Without a callback option, a missed bag sits until the next service night or ends up in a hallway.",
  },
  {
    q: "Does valet trash work in buildings with trash chutes?",
    a: "It can, but the attendant should carry bags to the dumpster or compactor, not drop them down the chute. Attendants using the chutes is one of the most common complaints we hear about other providers, because it leads to backups and odor.",
  },
  {
    q: "How long does it take to set up valet trash?",
    a: "About 30 days from the property walk-through. That covers planning the route, delivering a lidded bin to every unit and sending residents a welcome letter with the rules.",
  },
  {
    q: "Why do valet trash programs fail?",
    a: "From what managers have told us: no bins, so bags leak and sit out; missed or late routes; high attendant turnover; reports that don't match what happened; attendants using the chutes or leaving bags by the dumpster; and service residents never see working.",
  },
];

const jsonLd = postJsonLd(post, faqs, ["Valet trash", "Doorstep trash pickup", "Apartment amenities", "Apartment waste management"]);

// place: the neighborhood and city of the reviewed community (from its address).
function Quote({ text, place }: { text: string; place: string }) {
  return (
    <blockquote className="my-5 border-l-4 border-teal pl-4 text-lg text-ink">
      &ldquo;{text}&rdquo;
      <span className="block mt-1 text-sm text-muted">Resident, Google review of a community in {place}</span>
    </blockquote>
  );
}

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <article className="px-4 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto">
          <PostHeader
            post={post}
            lede="Valet trash is doorstep trash pickup for apartments. Here's how it works, why the property managers we talk to ask for it, and what separates a program residents love from one that gets cancelled."
          />

          <div className="article mt-8">
            <aside className="key-points">
              <p className="font-bold text-ink">Key points</p>
              <ul>
                <li>Residents set a lidded bin outside their door in the evening, and an attendant carries it to the dumpster.</li>
                <li>Managers want it most at three-story communities without elevators or chutes, at 55+ communities, and where porters clean the dumpster pad every morning.</li>
                <li>Residents call it a top amenity when it works and complain when it doesn&apos;t.</li>
                <li>Programs fail for the same few reasons: no bins, missed routes, bad reports and attendants who use the chutes.</li>
              </ul>
            </aside>

            <h2>What is valet trash?</h2>
            <p>
              Valet trash, also called doorstep trash pickup or trash valet service, is an amenity for apartment
              communities. Each unit gets a lidded bin. On service nights, residents put a tied bag in the bin and set it
              outside their door in the early evening. An attendant walks every floor, collects every bin, carries the
              bags to the community&apos;s dumpster or compactor and leaves the bin at the door for the next night.
            </p>
            <p>
              Most programs run 3 to 5 nights a week, priced as a flat monthly fee per unit, often called a per-door fee.
            </p>

            <h2>How a service night works</h2>
            <ul>
              <li><strong>Early evening:</strong> residents set their bin outside the door.</li>
              <li><strong>7 PM:</strong> the attendant checks in on the property.</li>
              <li><strong>7 to 10 PM:</strong> every door, every floor. Bags go into the dumpster, not beside it.</li>
              <li><strong>11 PM:</strong> the manager gets a report with doors serviced and photos of the dumpster pad.</li>
            </ul>

            <h2>Why both property managers and residents want it</h2>
            <p>
              We&apos;ve walked dozens of apartment communities across San Diego County this year. The managers who ask for
              valet trash tend to describe the same handful of problems.
            </p>

            <h3>Residents on the third floor, with no elevator and no chute</h3>
            <p>
              At garden-style communities, residents carry every bag down the stairs and across the property. Managers
              told us about bags left on third-floor landings overnight, spills on stairs and breezeways, and one
              412-unit community without elevators that pressure washes its breezeways constantly because of it. At a
              three-story community we visited, residents leave bags on the third floor overnight, sort into the wrong
              bins and dump trash offsite. The manager there wants the service and is working to get it approved.
            </p>

            <h3>Pests that keep coming back to the dumpsters</h3>
            <p>
              At a garden community we visited this fall, pests keep coming back around the dumpsters because they
              overfill and residents don&apos;t always get their trash inside. A porter comes three times a week and spends
              30 to 45 minutes each visit cleaning the dumpster pads, and the problem is still there. A member of the
              office team told us she would personally benefit from valet trash. What they want to see is simple: a proactive approach to waste
              management, not a reactive one. Right now they&apos;re fighting pests that settle in before the porters
              can tidy the pads.
            </p>

            <h3>Older residents and heavy bags</h3>
            <p>
              At an Escondido 55+ community with three floors and no chutes, the staff described sorting problems and
              bins left outside. For older residents, not carrying a heavy bag down the stairs every night is the whole point.
            </p>

            <h3>Porters who start every day at the dumpster pad</h3>
            <p>
              Staff at one community clean 22 dumpsters every morning. Another has porters working 16 dumpster pads.
              At a 284-unit community with 13 dumpster areas, porters spend about three hours every morning sorting
              trash. We broke down what that time really costs in{" "}
              <Link href="/blog/is-valet-trash-worth-it">Is valet trash worth it?</Link>
            </p>

            <h3>Contamination fines</h3>
            <p>
              Contamination fines came up again and again: ten recycling violations in one month at $150 each at one
              property, and about $700 a month in fines at another after a hauler change. One manager said valet trash
              would have helped when the city was fining them for residents putting the wrong trash in the dumpsters.
            </p>
            <figure className="my-8 max-w-md mx-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/blog/what-is-valet-trash/recycling-overflow-boxes.webp"
                alt="Recycling dumpster in a garage trash room piled high with boxes that were not broken down"
                width={1200}
                height={1600}
                loading="lazy"
                className="w-full h-auto rounded-2xl"
              />
              <figcaption className="mt-2 text-sm text-muted">
                A recycling dumpster at an Encinitas community, buried in boxes nobody broke down.
              </figcaption>
            </figure>

            <h3>Chutes that back up</h3>
            <p>
              Mid-rise properties told us about chutes clogging every weekend with oversized items, and cardboard jamming
              them until trash backs up and the smell reaches the hallways. Carrying bags straight to the dumpster
              takes that load off the chutes.
            </p>

            <h3>People going through the dumpsters at night</h3>
            <p>
              Several managers mentioned people rummaging through dumpsters after dark. Once collection is handled by an
              attendant, the dumpster enclosure can stay locked.
            </p>

            <h3>Bulky items left at the pad</h3>
            <p>
              Couches and mattresses dumped by the dumpsters were a common complaint. One community pays $1,500 to
              $3,000 a load to haul them away about every three months. A valet company that also takes bulky item
              requests catches those items before they pile up.
            </p>

            <h3>Trash bags on the tour route</h3>
            <p>
              A leasing agent told us prospects see trash bags during tours. When residents leave bags outside their doors
              for porters to collect, that&apos;s what a prospect walks past on the way to the model unit.
            </p>

            <h2>What residents say about it</h2>
            <p>When it works, residents notice. A few lines from public reviews of San Diego County communities:</p>
            <Quote text="absolutely the #1 amenity is the service that comes to take your trash out from your front door 4x/week" place="San Diego" />
            <Quote text="the trash valet service is a bonus!" place="the College Area, San Diego" />
            <Quote text="the only luxury is a trash valet" place="El Cajon" />
            <p>
              Demand also comes from inside the property. At one community, residents had already asked whether the
              property offered a service like this. A manager we met had run valet trash at a previous community, said it
              worked well and was interested in bringing it to her current one. Another property manager uses a similar service at her own
              home and called it convenient.
            </p>

            <h2>Why some valet trash programs fail</h2>
            <p>
              Not every property that tried valet trash kept it. Managers were candid with us about why programs got
              cancelled:
            </p>
            <ul>
              <li><strong>No bins.</strong> Loose bags leak, smell and sit in hallways. One community cancelled its program because no bins were provided and residents made a mess.</li>
              <li><strong>Missed and late routes.</strong> Skipped nights, attendants arriving hours late, and in one case a staff member expected to take the trash out himself when the service didn&apos;t show.</li>
              <li><strong>Reports that don&apos;t match reality.</strong> One property cancelled its vendor because of high attendant turnover and inaccurate nightly reports.</li>
              <li><strong>Bags in the chutes or beside the dumpster.</strong> Attendants who drop bags down the chute or leave them by the pad create the backups the service was supposed to prevent.</li>
              <li><strong>Noise.</strong> Residents complained about loud rounds late at night.</li>
              <li><strong>No accountability.</strong> A missed night is easy to point to in a contract. Units or whole buildings that keep getting skipped are just as real a failure, so the contract has to count them too, or the vendor is never held to account.</li>
              <li><strong>Residents penalized for missing the window.</strong> A manager&apos;s first question is often what happens when someone gets home late.</li>
            </ul>
            <p>
              If you&apos;re comparing providers, ask how they handle each of those. Ask for the contract term and renewal
              date up front, too.
            </p>
            <p>
              Then make sure the contract spells out what counts as a breach and what you can do about it. A missed night
              is clear. But what happens when a provider keeps skipping the same units, or the same section of a building?
              Your contract should give you a clear way out when that happens and isn&apos;t resolved.
            </p>

            <h2>Common concerns, and how a good program answers them</h2>
            <h3>&ldquo;We don&apos;t want trash bins sitting in our hallways.&rdquo;</h3>
            <p>
              Bins only go out during a short evening window, and every one is collected the same night. Lids stay closed, so
              nothing is on display during the day or on a tour.
            </p>
            <h3>&ldquo;Won&apos;t bins attract rodents?&rdquo;</h3>
            <p>
              Not when they have lids and nothing sits overnight. Trash that waits on a third-floor landing or beside an
              overfilled dumpster is what draws pests.
            </p>
            <h3>&ldquo;Our hallways will smell.&rdquo;</h3>
            <p>
              That happens when loose bags sit in an enclosed hallway for hours. Lidded bins, a set-out window that starts
              shortly before pickup, and collection the same evening keep it from happening. Communities with interior,
              carpeted hallways should ask about this specifically.
            </p>
            <h3>&ldquo;What if residents miss the pickup?&rdquo;</h3>
            <p>
              A resident who gets home late can call the attendant back while they&apos;re still on the property, instead of
              leaving the bag out until the next service night.
            </p>

            <h2>What valet trash service should offer in 2027</h2>
            <ul>
              <li>Lidded bins for every unit, so bags never sit loose in a hallway.</li>
              <li>A nightly report sent to management, not just to residents, showing doors serviced and photos of the dumpster pad.</li>
              <li>Bags carried to the dumpster or compactor, never the chute, and the pad tidied and leveled.</li>
              <li>An app for residents to call the attendant back if they forget or come home late.</li>
              <li>Violation notices with a photo, so residents know exactly what went wrong.</li>
              <li>Uniformed, background-checked attendants who are W-2 employees, so you know who is walking your hallways every night.</li>
              <li>Recycling picked up along with trash, and trash spread evenly across all your dumpsters instead of piled into the closest one.</li>
              <li>Quiet rounds and a set finish time.</li>
              <li>Clear, fair breach-of-contract terms, so you&apos;re never locked into bad service you can&apos;t cancel, especially on a multi-year contract.</li>
            </ul>
            <figure className="my-8 max-w-md mx-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/blog/porter-time/leveled-dumpsters-report-sample.jpg"
                alt="Sample nightly report for one trash enclosure showing two leveled dumpsters with closed lids"
                width={722}
                height={852}
                loading="lazy"
                className="w-full h-auto rounded-2xl"
              />
              <figcaption className="mt-2 text-sm text-muted">An example of the nightly dumpster pad report managers receive.</figcaption>
            </figure>

            <h2>How to set up valet trash at your community</h2>
            <ol className="mt-4 list-decimal pl-5 space-y-3">
              <li>
                <strong>Walk the property with the provider.</strong> Buildings, floors, stairs and elevators, chutes and
                every dumpster pad. This is how the route and the per-door price get set.
              </li>
              <li>
                <strong>Decide the schedule.</strong> Most communities choose 3 to 5 nights a week.
              </li>
              <li>
                <strong>Set the rules.</strong> The set-out window, tied bags inside the lidded bin, boxes broken down, and
                how residents request a bulky item pickup or a late callback.
              </li>
              <li>
                <strong>Tell residents.</strong> A welcome letter with the rules, and a lidded bin delivered to every
                door before the first night.
              </li>
              <li>
                <strong>Start, then check the reports.</strong> Service usually starts about 30 days after the walk-through.
                For the first few weeks, read the nightly reports closely: doors serviced, pad photos and any violations.
                We start new communities with a 60-day trial, so you can judge the service on results.
              </li>
            </ol>

            <h2>Is valet trash right for your property?</h2>
            <p>
              It fits best at three-story garden communities without elevators or chutes, at 55+ and independent-living
              communities, at family-heavy properties and anywhere porters spend their mornings at the dumpster pad.
              Smaller properties with easy-to-reach dumpsters and no complaints often don&apos;t need it, and a good provider
              will tell you so.
            </p>

            <PostFaqs faqs={faqs} />
          </div>

          <div className="mt-12 rounded-3xl bg-navy p-8 sm:p-10 text-white">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-soft">Free 15-minute pad walk</p>
            <h2 className="font-heading text-2xl sm:text-3xl mt-2">See how valet trash would work at your property</h2>
            <p className="mt-3 text-white/85">
              We&apos;ll walk your dumpster pads and buildings, map the route and send a per-door quote. Service can be running
              in about 30 days.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/#contact" className="btn-primary rounded-full px-5 py-2.5 text-sm font-semibold text-white">
                Book a pad walk
              </Link>
              <a href="tel:+16193248875" className="rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:border-white">
                Call or text 619-324-8875
              </a>
            </div>
          </div>
        </div>
      </article>
      <Footer />
    </>
  );
}
