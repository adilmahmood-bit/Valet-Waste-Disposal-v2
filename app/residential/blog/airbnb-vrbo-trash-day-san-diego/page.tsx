import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { HomesCta, InlineCta, PostFaqs, PostHeader } from "@/components/blog/PostParts";
import { getPost, postMetadata, postJsonLd } from "@/lib/blogPage";
import { planById, money } from "@/config/residential";

// Sources (read 2026-12-05):
// - Airbnb house rules policy: airbnb.com/help/article/4168 (bookings on or after Nov 20, 2026).
// - Vrbo Cleaning Tasks Policy: help.vrbo.com/articles/About-the-Cleaning-Tasks-Policy ("removing trash
//   from the property" is a reasonable task; tasks must be disclosed in the listing from June 30, 2025),
//   and help.vrbo.com/articles/Add-a-property-s-cleaning-tasks (California listings).
// - City of San Diego STRO Good Neighbor Guidelines: sandiego.gov/sites/default/files/stro-good-neighbor-guidelines.pdf
//   (containers out of the street except at the curb on collection days; guests should know the schedule).
// - Encinitas Municipal Code 9.38 (H) and (M), via ecode360: trash out of public view except from sunset the day
//   before pickup to midnight on pickup day; trash requirements in the rental information given to renters.
// - Cart set-out and bring-in times match components/residential/trashDay.ts.
// The price comes from config/residential.ts like the /hosts page.
const post = getPost("airbnb-vrbo-trash-day-san-diego");
export const metadata = postMetadata(post);

const AIRBNB = "https://www.airbnb.com/help/article/4168";
const VRBO = "https://help.vrbo.com/articles/About-the-Cleaning-Tasks-Policy";
const STRO = "https://www.sandiego.gov/sites/default/files/stro-good-neighbor-guidelines.pdf";
const weekly = planById("weekly")!;
const price = `${money(weekly.basePrice)} a month per property for up to ${weekly.includedBins} cans`;

const faqs = [
  {
    q: "How do Airbnb hosts in San Diego handle trash day?",
    a: "Most handle it themselves or hand it to someone local: a cleaner, a neighbor or a valet trash service that rolls the cans to the curb the evening before pickup and back after. Guests are a poor fit, because Airbnb now limits trash chores at checkout and stays rarely line up with trash day.",
  },
  {
    q: "Can Vrbo hosts ask guests to take out the trash?",
    a: "Yes, within limits. Vrbo's Cleaning Tasks Policy lists removing trash from the property as a reasonable task, and California listings have to show any required cleaning tasks in the listing before booking. That covers bagging trash and putting it in the cart. Getting carts to the curb by 6 a.m. on trash day is a different job, and a guest who checked out two days earlier can't do it.",
  },
  {
    q: "Can Airbnb hosts make guests take out the trash?",
    a: "For bookings made on or after November 20, 2026, Airbnb's house rules policy says hosts generally can't ask guests to do tasks that take significant effort or time or that a cleaner would normally do, and it names taking trash offsite as one of them.",
  },
  {
    q: "What does the City of San Diego require of short-term rental hosts about trash?",
    a: "Hosts must give every guest the City's Good Neighbor notice, which says trash containers stay out of the street except when they're at the curb on collection day, and that guests should know the neighborhood collection schedule. City carts must be at the curb by 6 a.m. on collection day and back in by 6 p.m., stored out of view from the street.",
  },
  {
    q: "What happens if trash cans are left at the curb at a rental?",
    a: "In the City of San Diego, carts left out past 6 p.m. on collection day break the City's rules, and neighbors of short-term rentals tend to notice. It can lead to complaints to code enforcement against the host's license, and full carts that miss pickup mean a week of overflowing trash before the next guest arrives.",
  },
  {
    q: "How much does a trash can valet cost for a San Diego Airbnb or Vrbo?",
    a: `With Doorstep Disposal, short-term rentals pay the same as homeowners: from ${price}. We roll cans out the evening before pickup and back after, whether the home is booked or empty, with a photo each time.`,
  },
];

const jsonLd = postJsonLd(post, faqs, ["Short-term rental trash", "Airbnb house rules policy", "Vrbo cleaning tasks policy", "San Diego STRO Good Neighbor policy", "Trash can valet"]);

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <article className="px-4 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto">
          <PostHeader
            post={post}
            lede="Most San Diego Airbnb and Vrbo hosts don't leave trash day to guests. They roll the cans out themselves or have a cleaner, a neighbor or a trash can valet do it, because the carts have to be at the curb on one set morning every week, whether anyone is staying or not."
          />

          <div className="article mt-8">
            <aside className="key-points">
              <p className="font-bold text-ink">Key points</p>
              <ul>
                <li>Airbnb: for bookings from November 20, 2026, hosts generally can&apos;t ask guests to take trash offsite.</li>
                <li>Asking can be enough to cause trouble: one San Diego host told us Airbnb gave them a warning for asking, not requiring, guests to take out the trash.</li>
                <li>Vrbo: asking guests to remove trash from the home is allowed, but it has to be listed before booking, and it doesn&apos;t get carts to the curb on trash day.</li>
                <li>City of San Diego hosts must give guests a Good Neighbor notice that covers trash, and carts go back in by 6 p.m. on pickup day.</li>
                <li>Trash day comes every week, booked or empty, so someone local has to own it.</li>
              </ul>
            </aside>
            <InlineCta
              text="Host in San Diego or North County? We roll your cans out and back every trash day, with a photo each time."
              link={{ href: "/hosts", label: "See how it works for hosts" }}
            />

            <h2>Why trash day is the host&apos;s job</h2>
            <p>
              Trash day doesn&apos;t care about your booking calendar. A guest who checks out Sunday can&apos;t put the
              cans out for a Tuesday pickup, and a home that sits empty midweek still has a full cart from the last
              turnover. Miss one pickup and the next guests arrive to overflowing bins, which shows up in reviews.
            </p>
            <p>
              Carts also have to be out at specific times. In the City of San Diego they must be at the curb by 6 a.m. on
              collection day and back in by 6 p.m., stored out of view from the street. Other cities set their own times,
              covered below.
            </p>

            <h2>What Airbnb allows</h2>
            <p>
              Airbnb&apos;s <a href={AIRBNB} target="_blank" rel="noopener noreferrer">house rules policy</a>, for bookings
              made on or after November 20, 2026, says hosts generally can&apos;t ask guests to do tasks that take
              significant effort or time or that a cleaner would usually do. Taking trash offsite is one of its named
              examples. House rules also have to be on the listing when the guest books, so you can&apos;t add a trash
              rule later by message or sign.{" "}
              <Link href="/blog/airbnb-checkout-rules-trash">More on Airbnb&apos;s new checkout rules</Link>.
            </p>

            <p>
              Even a polite request can be a problem. We spoke with a San Diego host who got a warning from Airbnb just
              for asking if guests could take out the trash. It wasn&apos;t a requirement, only a question. That&apos;s one
              host&apos;s experience, but the safest move is to leave trash day out of your guest messages altogether.
            </p>

            <h2>What Vrbo allows</h2>
            <p>
              Vrbo is looser. Its <a href={VRBO} target="_blank" rel="noopener noreferrer">Cleaning Tasks Policy</a> lists
              removing trash from the property as a reasonable thing to ask, next to loading the dishwasher and stripping
              beds. The catch: since June 30, 2025, required cleaning tasks have to be disclosed in the listing so guests
              see them before booking. California hosts add them in the Vrbo dashboard under Rules &amp; policies, House
              rules, Check-out instructions.
            </p>
            <p>
              Even on Vrbo, &quot;take the trash out to the cart&quot; isn&apos;t the same as trash day. A guest can bag the
              kitchen trash at checkout. Getting carts to the curb by 6 a.m. and back the same evening, often days later,
              still falls to you.
            </p>

            <h2>What your city requires</h2>
            <ul>
              <li>
                <strong>City of San Diego.</strong> Every short-term rental host has to give guests the City&apos;s{" "}
                <a href={STRO} target="_blank" rel="noopener noreferrer">Good Neighbor notice</a>. Its trash section says
                to keep the property clean, keep trash containers out of the street except at the curb on collection
                days, and make sure guests know the collection schedule. City carts go out by 6 a.m. and back in by 6
                p.m. on pickup day.
              </li>
              <li>
                <strong>Encinitas and Cardiff.</strong> The City&apos;s short-term rental rules keep trash out of public
                view except from sunset the day before pickup until midnight on pickup day, and say trash requirements
                belong in the rental information you give renters. EDCO wants carts out by 6 a.m.
              </li>
              <li>
                <strong>Oceanside.</strong> WM wants carts at the street by 6 a.m. and off the street by 11 p.m. that day.
              </li>
              <li>
                <strong>Carlsbad, Solana Beach and Del Mar.</strong> Carts out by 6 a.m. on your service day.
              </li>
            </ul>
            <p>
              Find your day, holiday shifts and hauler with our{" "}
              <Link href="/residential/trash-day">trash day finder for San Diego County</Link>. Rules change, so check your
              city&apos;s current short-term rental rules too.
            </p>

            <h2>Four ways hosts cover trash day</h2>
            <ul>
              <li>
                <strong>Do it yourself.</strong> Free, and fine if you live close and are home on trash day every week.
                It&apos;s two trips a week, holidays included.
              </li>
              <li>
                <strong>Your cleaner.</strong> Easy when turnovers land the day before pickup. When they don&apos;t,
                it&apos;s an extra paid trip, often two.
              </li>
              <li>
                <strong>A neighbor.</strong> Common and often reliable, until they travel, move or get tired of it.
                Have a backup.
              </li>
              <li>
                <strong>A trash can valet.</strong> A service rolls the cans to the curb the evening before pickup and
                back after, every week, booked or empty. That&apos;s our{" "}
                <Link href="/hosts">Airbnb and Vrbo trash service</Link>.
              </li>
            </ul>
            <InlineCta
              text="Doorstep Disposal handles trash day for San Diego short-term rentals: cans out and back every week, logged with a photo."
              link={{ href: "/hosts", label: "See host plans" }}
            />

            <h2>A trash checklist for hosts</h2>
            <ul>
              <li>Look up your collection day and your hauler&apos;s holiday schedule.</li>
              <li>Decide who owns trash day each week, and who covers when they can&apos;t.</li>
              <li>In the City of San Diego, make sure your Good Neighbor notice is posted and up to date.</li>
              <li>
                Put guest trash instructions where your platform wants them: Airbnb house rules, or Vrbo check-out
                instructions. Keep them to what guests do inside the home.
              </li>
              <li>Label indoor bins for trash and recycling so carts aren&apos;t contaminated.</li>
              <li>
                For a mattress or furniture a stay leaves behind, see{" "}
                <Link href="/blog/how-to-get-rid-of-a-mattress-san-diego">bulky item pickup in San Diego</Link>.
              </li>
            </ul>

            <PostFaqs faqs={faqs} />

            <p className="text-sm text-muted">
              This post summarizes Airbnb, Vrbo and city rules as published on December 5, 2026. Platforms and cities
              can change them, so check the current policies before you update your listing.
            </p>
          </div>

          <HomesCta
            eyebrow="For Airbnb and Vrbo hosts"
            title="Take trash day off your list"
            text={`We roll your cans to the curb the evening before pickup and back after, whoever is staying, with a GPS-logged photo each time. From ${price}.`}
            primary={{ href: "/hosts", label: "See host plans", dark: true }}
            secondary={{ href: "/residential/signup", label: "Sign up a property", filled: true }}
          />
          <p className="mt-4 text-center text-sm text-muted">
            More for hosts: <Link href="/hosts" className="font-semibold text-teal hover:underline">Airbnb and Vrbo trash service in San Diego</Link>
          </p>
        </div>
      </article>
    </>
  );
}
