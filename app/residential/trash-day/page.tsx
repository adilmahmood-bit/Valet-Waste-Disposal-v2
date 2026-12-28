import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { IconCheck, IconChevronDown, IconExternalLink } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import { cityPages } from "@/components/residential/cities";
import HolidayAlertForm from "@/components/residential/HolidayAlertForm";
import { alertAreaGroups } from "@/components/residential/holidayAlertAreas";
import { trashCollectors, holidayNames, sanDiegoAtAGlance, type Holiday } from "@/components/residential/trashDay";
import { otherAreas, type OtherArea } from "@/components/residential/trashDayLookup";
import TrashDayFinder from "@/components/residential/TrashDayFinder";
import {
  addDays,
  formatHolidayDate,
  guideYear,
  holidayDate,
  isWeekend,
  joinNames,
  nextHolidayDelay,
  sanDiegoToday,
  shortHolidayDate,
  trashDayUpdated,
} from "@/components/residential/holidayDates";
import JsonLd from "@/components/JsonLd";
import { BulkyTable, perCityBulky } from "@/components/residential/BulkyTable";
import { SITE, faqPage, breadcrumbs } from "@/components/residential/schema";

// Rebuild daily so the holiday schedule year and dates roll over on their own after Christmas.
export const revalidate = 86400;

const shareImage = { url: "/residential/og/trash-day.jpg", width: 1200, height: 630, alt: "Downtown San Diego skyline across the harbor at sunset" };

// The title and heading lead with "San Diego trash pickup schedule", the most-searched wording (about 9,900
// a month), and keep "trash day". The year matches searches like "trash day San Diego 2026" and rolls
// over on its own (the page rebuilds daily).
export function generateMetadata(): Metadata {
  const year = guideYear();
  return {
    // Title under 60 and description under 160 characters, so Google doesn't cut them.
    title: { absolute: `San Diego Trash Pickup Schedule ${year}: Trash Day & Holidays` },
    description: `San Diego trash pickup schedule for ${year}: trash and recycling days, holiday delays and collection rules. Enter your city or ZIP to find your trash day.`,
    alternates: { canonical: "/residential/trash-day" },
    openGraph: {
      title: `San Diego trash pickup schedule: when is trash day? Updated ${year}`,
      description: `Find your trash pickup day, collection rules and ${year} holiday schedule anywhere in San Diego County.`,
      url: "/residential/trash-day",
      siteName: "Doorstep Disposal",
      locale: "en_US",
      type: "website",
      images: [shareImage],
    },
    twitter: { card: "summary_large_image", images: [shareImage] },
  };
}

// The first question matches how people search ("what day is trash day in San Diego"). It is shown
// on the page and marked up as an FAQ so search engines and AI tools can quote the answer.
const faqs = [
  {
    q: "What day is trash day in San Diego?",
    a: "There's no single trash day in San Diego. Each street has its own collection day, Monday through Friday, and a holiday can push it one day later that week. Enter your city, neighborhood or ZIP code above to find your day, or use the City of San Diego's collection lookup if you live in the city.",
  },
  // Questions from Google's "People also ask" for San Diego trash searches (2026-11-23). Facts come from
  // the City of San Diego's and the haulers' own pages; sources are noted in trashDay.ts.
  {
    q: "My trash wasn't picked up in San Diego. What should I do?",
    a: "First check whether it's a holiday week, since pickup moves one day later after most holidays. In the City of San Diego, also check that your trash is in a City-provided gray bin: since July 1, 2026 the City doesn't empty black or store-bought bins. If your carts were out by 6 a.m. and still weren't emptied, report it. In the City of San Diego, check the City's missed collections map, then submit a Missed Collection Request through Get It Done. In Oceanside, report it to WM, which says collection will be finished by the next business day. In cities served by EDCO or Republic Services, use the service request form on the hauler's website.",
  },
  // From the City of San Diego's trash service FAQ (sandiego.gov/environmental-services/trash-service-updates/faq,
  // checked 2026-12-14). "What is the new trash pickup schedule" is in Google's "People also ask".
  {
    q: "What is the new trash pickup schedule for San Diego?",
    a: "Pickup days didn't change. The City of San Diego says regular trash, recycling and organics pickup continues as normal: trash and organics every week, recycling every other week. What changed is the bins and the billing. Since July 1, 2026 the City only empties City-provided gray trash bins, so old black bins and store-bought bins aren't collected. New light blue recycling bins were scheduled for delivery through early fall 2026, and old dark blue bins aren't emptied once your new one arrives. The City's plans for weekly recycling and bulky item pickup are on hold until further notice, and trash service is now paid through a Solid Waste Management Fee on the property tax bill.",
  },
  // From the City's collection schedule lookup page (getitdone.sandiego.gov/CollectionMapLookup, checked 2026-12-14).
  {
    q: "How do I know if it's my recycling week in San Diego?",
    a: "In the City of San Diego, recycling is picked up every other week on your trash day. Enter your address in the City's collection schedule lookup: it shows your next collection date and links to a calendar you can download and a page for your address you can bookmark. If you miss a recycling week, the next pickup is two weeks later.",
  },
  {
    q: "What if I forget to take the trash out on trash day?",
    a: "Haulers collect on a set weekly schedule, and carts need to be at the curb by 6 a.m. If yours weren't out in time, plan on your next pickup day. Don't leave them at the curb until then: the City of San Diego requires carts back in by 6 p.m. on collection day. Keep lids closed until next week, because overfilled and overweight carts can be skipped.",
  },
  {
    q: "Can I put leaves in the trash?",
    a: "No. Leaves and other yard trimmings go in your green organics cart, not the gray trash cart. California's organics law, SB 1383, requires yard waste to be kept out of the trash, and the City of San Diego and EDCO both tell residents to put it in the green cart. Put it in loose: the City of San Diego doesn't accept plastic bags in the organics cart, even compostable ones.",
  },
  {
    q: "How do I keep trash cans from blowing over?",
    a: "Close the lid all the way and don't overfill the cart, since an open lid catches the wind. Put heavier bags at the bottom. Keep carts about 2 to 3 feet apart so one falling doesn't knock over the next. When Santa Ana winds are forecast, set carts out as close to pickup time as you can and bring them back in soon after the truck comes.",
  },
  {
    q: "What time do trash cans need to be out?",
    a: "In most of San Diego County, carts need to be at the curb by 6 a.m. on collection day. Some cities also set a time to bring them back in. Check your city's page for its rules.",
  },
];

// Bulky item pickup. The heading is the question people search ("free bulky item pickup San Diego").
// The summary answer under it was removed (Adil, 2026-11-23): the table and the per-city answers
// below it cover the same ground, straight from the bulky data in trashDay.ts.
const bulkyFaq = { q: "Is there free bulky item pickup in San Diego?" };

const holidays = Object.keys(holidayNames) as Holiday[];

// Holiday table rows. San Diego neighborhood pages share one row (same City rules), and
// Cardiff is part of Encinitas, so it's listed under Encinitas. Other county cities are in
// extraHolidayRows, behind "Show more cities".
type HolidayRow = { key: string; label: string; href?: string; areas?: { slug: string; name: string }[]; observed: Holiday[] };
const holidayRows: HolidayRow[] = (() => {
  const rows: HolidayRow[] = [];
  const sdLookup = trashCollectors["pacific-beach"]?.lookupUrl;
  for (const c of cityPages) {
    const col = trashCollectors[c.slug];
    if (!col || c.slug === "cardiff-by-the-sea") continue;
    if (col.lookupUrl === sdLookup) {
      let sd = rows.find((r) => r.key === "san-diego");
      if (!sd) rows.push((sd = { key: "san-diego", label: "San Diego", areas: [], observed: col.holidaysObserved }));
      // The San Diego city page is the row's own link; its neighborhoods are listed under it.
      if (c.slug === "san-diego") sd.href = `/residential/${c.slug}#trash-day`;
      else sd.areas!.push({ slug: c.slug, name: c.name });
      continue;
    }
    rows.push({ key: c.slug, label: c.name, href: `/residential/${c.slug}#trash-day`, observed: col.holidaysObserved });
  }
  // San Diego first (Adil, 2026-11-23), then A to Z.
  return rows.sort((a, b) => Number(b.key === "san-diego") - Number(a.key === "san-diego") || a.label.localeCompare(b.label));
})();
const extraHolidayRows: HolidayRow[] = otherAreas
  .filter((a) => a.holidaysObserved)
  .map((a) => ({ key: a.name, label: a.name, observed: a.holidaysObserved! }))
  .sort((a, b) => a.label.localeCompare(b.label));

// One question per holiday ("Is there trash pickup on Christmas in San Diego?"), built from the same
// data as the table. Shown collapsed on the page and included in the FAQ markup for search and AI.
function holidayFaqs(today: Date) {
  const all = [...holidayRows, ...extraHolidayRows];
  return holidays.map((h) => {
    const name = holidayNames[h];
    // The next one: in late December, "New Year's Day" means the one coming up.
    const thisYear = today.getUTCFullYear();
    const year = holidayDate(h, thisYear) < today ? thisYear + 1 : thisYear;
    const date = holidayDate(h, year);
    const when = `In ${year}, ${name} is ${formatHolidayDate(date)}.`;
    const off = all.filter((r) => r.observed.includes(h)).map((r) => r.label);
    const on = all.filter((r) => !r.observed.includes(h)).map((r) => r.label);
    const shift = isWeekend(date)
      ? `Because it falls on a weekend in ${year}, pickup that week isn't delayed in most areas.`
      : "Pickups later that week move one day later.";
    let a: string;
    if (!off.length) a = `Yes. ${name} is a regular trash pickup day across San Diego County. ${when}`;
    else if (!on.length) a = `No. San Diego and the other cities in San Diego County don't collect trash on ${name}. ${shift} ${when}`;
    else
      a = `It depends on your city. There's no trash pickup on ${name} in ${joinNames(off)}. ${shift} ${joinNames(on)} ${
        on.length > 1 ? "have" : "has"
      } regular pickup. ${when}`;
    return { q: `Is there trash pickup on ${name} in San Diego?`, a };
  });
}

// "Is trash pickup delayed this week?" for homes the City of San Diego collects, worked out from the
// City's holidays and today's date. The page rebuilds daily, and the answer names the dates it covers.
const weekdayName = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long" }).format(d);
const monthDay = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric" }).format(d);

function delayFaq(today: Date) {
  const q = "Is trash pickup delayed this week in San Diego?";
  const next = nextHolidayDelay(trashCollectors["san-diego"].holidaysObserved, today);
  const sunday = addDays(today, -today.getUTCDay());
  const noHoliday = `There's no City holiday this week (${monthDay(sunday)} to ${monthDay(addDays(sunday, 6))}), so pickup is on your usual day.`;
  if (!next) return { q, a: `No, not for homes the City of San Diego collects. ${noHoliday}` };
  const name = holidayNames[next.holiday];
  const day = weekdayName(next.date);
  const shift =
    day === "Friday"
      ? `Friday pickup moves to Saturday, ${monthDay(next.saturday)}`
      : `${day} pickup moves to ${weekdayName(addDays(next.date, 1))}, and so on through Friday pickup, which moves to Saturday, ${monthDay(next.saturday)}`;
  if (next.thisWeek) {
    const earlier = day === "Monday" ? "" : " Pickups earlier in the week aren't affected.";
    return {
      q,
      a: `Yes, for homes the City of San Diego collects. There's no pickup on ${name}, ${formatHolidayDate(next.date)}. Starting that day, pickup is one day later for the rest of the week: ${shift}.${earlier}`,
    };
  }
  const nextYear = next.date.getUTCFullYear() !== today.getUTCFullYear() ? `, ${next.date.getUTCFullYear()}` : "";
  return {
    q,
    a: `No, not for homes the City of San Diego collects. ${noHoliday} The next holiday that moves pickup is ${name}, ${formatHolidayDate(next.date)}${nextYear}: ${shift}.`,
  };
}

// A check means the holiday moves pickup in the guide's year, so weekend holidays get none.
function HolidayCells({ observed, year }: { observed: Holiday[]; year: number }) {
  return holidays.map((h) => (
    <td key={h} className="px-1 py-2 text-center">
      {observed.includes(h) && !isWeekend(holidayDate(h, year)) ? (
        <>
          <IconCheck size={20} stroke={3} className="mx-auto text-green-600" aria-hidden="true" />
          <span className="sr-only">Yes</span>
        </>
      ) : (
        <>
          <span className="text-slate-300" aria-hidden="true">–</span>
          <span className="sr-only">No</span>
        </>
      )}
    </td>
  ));
}

// Same column widths in both tables, so the hidden rows line up with the ones above.
const holidayCols = (
  <colgroup>
    <col className="w-[180px]" />
    {holidays.map((h) => (
      <col key={h} />
    ))}
  </colgroup>
);

// City pages grouped by who collects the trash, for the list under the finder.
const byHauler = cityPages.reduce<Record<string, typeof cityPages>>((acc, c) => {
  const name = trashCollectors[c.slug]?.name ?? "Other";
  (acc[name] ??= []).push(c);
  return acc;
}, {});

// Rows shown before "Show more areas": San Diego, Escondido and Poway.
const SHOWN = 3;

function AreaRow({ a }: { a: OtherArea }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
      <span>
        <span className="font-semibold">{a.name === "San Diego" ? "Other City of San Diego neighborhoods" : a.name}</span>
        <span className="block text-sm text-slate-600">{a.name.startsWith("Unincorporated") ? "Several haulers, by community" : a.hauler}</span>
      </span>
      <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-res-teal-dark hover:underline">
        Look up <IconExternalLink size={15} aria-hidden="true" />
        <span className="sr-only">trash day: {a.linkLabel}</span>
      </a>
    </li>
  );
}

export default function TrashDayPage() {
  const year = guideYear();
  const perHoliday = holidayFaqs(sanDiegoToday());
  const updated = trashDayUpdated();
  // Holidays that would move pickup somewhere, but fall on a weekend this time.
  const weekendHolidays = holidays.filter(
    (h) => isWeekend(holidayDate(h, year)) && [...holidayRows, ...extraHolidayRows].some((r) => r.observed.includes(h)),
  );
  const delay = delayFaq(sanDiegoToday());
  const sd = trashCollectors["san-diego"];
  // The holiday chart comes right after the first question (Adil, 2026-11-23); the rest follow it.
  const topFaqs = faqs.slice(0, 1);
  const bottomFaqs = faqs.slice(1);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              name: `San Diego trash pickup schedule: when is trash day? Updated ${year}`,
              url: `${SITE}/residential/trash-day`,
              dateModified: updated,
            },
            faqPage([delay, ...topFaqs, ...bottomFaqs, ...perHoliday, ...perCityBulky]),
            breadcrumbs([
              { name: "For Homes", path: "/" },
              { name: "Trash day", path: "/residential/trash-day" },
            ]),
          ],
        }}
      />

      <section className="relative overflow-hidden bg-res-navy text-white">
        <Image
          src="/residential/cities/san-diego-bay-skyline.jpg"
          alt="Downtown San Diego skyline across the harbor at sunset"
          fill
          preload
          sizes="100vw"
          className="object-cover object-[50%_80%]"
        />
        <div className="absolute inset-0 bg-res-navy/70 md:bg-res-navy/55" aria-hidden="true" />
        <div className="relative max-w-3xl mx-auto px-4 pt-8 pb-10 md:py-20 text-shadow-md text-shadow-black/80">
          <nav aria-label="Breadcrumb" className="text-xs text-white/60">
            <Link href="/" className="hover:text-white">For Homes</Link> › <span className="text-white/80">Trash day</span>
          </nav>
          <h1 className="mt-3 text-[2rem] md:text-5xl font-bold leading-[1.15]">
            San Diego trash pickup schedule: when is trash day? Updated <time dateTime={updated}>{year}</time>
          </h1>
          <p className="mt-3 md:mt-4 md:text-lg text-white/85">
            Trash day in San Diego changes street by street. Enter your city, neighborhood or ZIP code to find your day, plus the set-out
            rules and holiday schedule where you live.
          </p>
          <div className="mt-6">
            <TrashDayFinder />
          </div>
          <a
            href="#holidays"
            className="text-shadow-none mt-5 inline-block rounded-full bg-res-teal-dark px-5 py-3 font-semibold text-white hover:bg-res-teal"
          >
            San Diego Trash Holiday Guide {year}
          </a>
        </div>
      </section>

      {/* City of San Diego schedule first: most "San Diego trash pickup schedule" searches are about City
          collection, and the official pages that rank lead with these facts. */}
      <section id="city-of-san-diego" className="scroll-mt-4 pt-10 md:pt-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold">City of San Diego trash collection schedule</h2>
          <p className="mt-3 text-slate-700">
            {sd.who} Your day depends on your street. Find it with the{" "}
            <a href={sd.lookupUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-res-teal-dark hover:underline">
              {sd.lookupLabel}
            </a>
            . Live somewhere else in the county?{" "}
            <a href="#by-area" className="font-semibold text-res-teal-dark hover:underline">Find your area below</a>.
          </p>
          <dl className="mt-5 divide-y divide-slate-200 rounded-xl ring-1 ring-slate-200">
            {[
              ...sanDiegoAtAGlance,
              [
                "Holidays",
                `No pickup on ${joinNames(sd.holidaysObserved.map((h) => holidayNames[h]))}. When one falls on a weekday, pickup is one day later for the rest of that week.`,
              ] as [string, string],
            ].map(([label, value]) => (
              <div key={label} className="grid gap-x-4 gap-y-0.5 px-4 py-2.5 sm:grid-cols-[200px_1fr]">
                <dt className="font-semibold">{label}</dt>
                <dd className="text-slate-700">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 rounded-2xl bg-res-mist p-5">
            <h3 className="font-semibold">{delay.q}</h3>
            <p className="mt-1.5 text-slate-700">{delay.a}</p>
            <a href="#holidays" className="mt-2 inline-block text-sm font-semibold text-res-teal-dark hover:underline">
              Holiday schedule for every city
            </a>
            <a href="#holiday-alerts" className="mt-2 ml-4 inline-block text-sm font-semibold text-res-teal-dark hover:underline">
              Get holiday alerts
            </a>
          </div>

          <h3 className="mt-8 text-xl font-bold">San Diego recycling schedule</h3>
          <p className="mt-2 text-slate-700">
            In the City of San Diego, recycling goes in the light blue bin and is picked up every other week, on the same day as your trash.
            Put it in dry and loose, not in a plastic bag. Trash and green organics are picked up every week. Not sure which week is yours?
            See <a href="#recycling-week" className="font-semibold text-res-teal-dark hover:underline">how to find your recycling week</a>.
          </p>
        </div>
      </section>

      <section className="py-10 md:py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 id="by-area" className="scroll-mt-4 text-2xl md:text-3xl font-bold">Trash day by area</h2>
          <p className="mt-3 text-slate-700">Each page has a link to look up your exact day, a pickup map where one is published, and local collection rules.</p>
          <div className="mt-6 space-y-6">
            {Object.entries(byHauler).map(([hauler, cities]) => (
              <div key={hauler}>
                <h3 className="font-semibold">Collected by {hauler}</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {cities.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/residential/${c.slug}#trash-day`} className="inline-block rounded-full bg-res-mist px-3 py-1.5 text-sm font-medium hover:bg-res-teal-dark hover:text-white">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <h2 className="mt-12 text-2xl md:text-3xl font-bold">Other San Diego County areas</h2>
          <p className="mt-3 text-slate-700">Look up your day on the collector&apos;s own site.</p>
          {/* The first few areas show; the rest open from "Show more areas". */}
          <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
            {otherAreas.slice(0, SHOWN).map((a) => <AreaRow key={a.name} a={a} />)}
          </ul>
          <details className="group border-y border-slate-200">
            <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-semibold text-res-teal-dark [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Show {otherAreas.length - SHOWN} more areas</span>
              <span className="hidden group-open:inline">Show fewer areas</span>
              <IconChevronDown size={20} className="transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ul className="divide-y divide-slate-200 border-t border-slate-200">
              {otherAreas.slice(SHOWN).map((a) => <AreaRow key={a.name} a={a} />)}
            </ul>
          </details>

          <div className="mt-12 rounded-2xl bg-res-mist p-6">
            <h2 className="text-xl md:text-2xl font-bold">Rather not think about trash day at all?</h2>
            <p className="mt-2 text-slate-700">
              We track your trash day, holiday weeks included, and roll your cans to the curb the evening before and back after pickup.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/residential/signup" className="rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy">Get started</Link>
              <Link href="/residential/pricing" className="rounded-full border-2 border-res-teal-dark bg-res-teal-dark px-6 py-3 font-semibold text-white hover:border-res-navy hover:bg-res-navy">See plans and pricing</Link>
            </div>
          </div>

          <p className="mt-5 text-slate-700">
            Host a short-term rental? See the{" "}
            <Link href="/blog/airbnb-checkout-rules-trash" className="font-semibold text-res-teal-dark hover:underline">Airbnb checkout rules for trash</Link> and our{" "}
            <Link href="/hosts" className="font-semibold text-res-teal-dark hover:underline">trash service for hosts</Link>.
          </p>

          <h2 className="mt-12 text-2xl md:text-3xl font-bold">Trash day questions</h2>
          <dl className="mt-4 divide-y divide-slate-200">
            {topFaqs.map((f) => (
              <div key={f.q} className="py-4">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1.5 text-slate-700">{f.a}</dd>
              </div>
            ))}
          </dl>

          {/* San Diego Trash Holiday Guide. A real table (not an image) so search engines and AI tools
              can read it. Checks come from holidaysObserved in trashDay.ts and trashDayLookup.ts. */}
          <div id="holidays" className="scroll-mt-4 border-t border-slate-200 py-4">
            <h3 className="font-semibold">San Diego Trash Holiday Schedule {year}: Is There Trash Pickup on Holidays?</h3>
            <p className="mt-1.5 text-slate-700">
              Covers {joinNames(holidays.map((h) => holidayNames[h]))}. A check means the holiday <strong>changes</strong> trash
              pickup that week in that area.
              {weekendHolidays.length > 0 &&
                ` In ${year}, ${joinNames(weekendHolidays.map((h) => `${holidayNames[h]} is on a ${weekdayName(holidayDate(h, year))}`))}, so pickup isn't delayed ${weekendHolidays.length > 1 ? "those weeks" : "that week"}.`}
            </p>
            <div className="relative mt-4 overflow-x-auto rounded-xl ring-1 ring-slate-200 lg:-mx-24">
              <table className="min-w-[900px] w-full text-sm table-fixed">
                <caption className="sr-only">Trash pickup holidays by city in San Diego County</caption>
                {holidayCols}
                <thead className="bg-slate-50">
                  <tr>
                    <th scope="col" className="sticky left-0 bg-slate-50 px-3 py-2 text-left font-semibold">City</th>
                    {holidays.map((h) => (
                      <th key={h} scope="col" className="px-1 py-2 text-center text-xs font-semibold leading-tight">
                        {holidayNames[h]}
                        <span className="mt-0.5 block font-normal text-slate-500">{shortHolidayDate(holidayDate(h, year))}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {holidayRows.map((r) => (
                    <tr key={r.key}>
                      <th scope="row" className="sticky left-0 bg-white px-3 py-2 text-left font-medium">
                        {r.href ? <Link href={r.href} className="hover:text-res-teal-dark hover:underline">{r.label}</Link> : r.label}
                        {r.areas && (
                          <span className="block text-xs font-normal text-slate-500 leading-snug">
                            {r.areas.map((a, i) => (
                              <span key={a.slug}>
                                {i > 0 && ", "}
                                <Link href={`/residential/${a.slug}#trash-day`} className="hover:text-res-teal-dark hover:underline">{a.name}</Link>
                              </span>
                            ))}
                          </span>
                        )}
                      </th>
                      <HolidayCells observed={r.observed} year={year} />
                    </tr>
                  ))}
                </tbody>
              </table>
              <details className="group min-w-[900px] border-t border-slate-200">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-semibold text-res-teal-dark [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">Show {extraHolidayRows.length} more San Diego County cities</span>
                  <span className="hidden group-open:inline">Show fewer cities</span>
                  <IconChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <table className="w-full text-sm table-fixed border-t border-slate-200">
                  <caption className="sr-only">Trash pickup holidays in other San Diego County cities</caption>
                  {holidayCols}
                  <tbody className="divide-y divide-slate-200">
                    {extraHolidayRows.map((r) => (
                      <tr key={r.key}>
                        <th scope="row" className="sticky left-0 bg-white px-3 py-2 text-left font-medium">{r.label}</th>
                        <HolidayCells observed={r.observed} year={year} />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </div>

            {/* Collapsed to keep the page short. The text is still in the page HTML (and the FAQ markup),
                so Google, Bing and AI tools read it. */}
            <details className="group/q mt-4 rounded-xl ring-1 ring-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-semibold text-res-teal-dark [&::-webkit-details-marker]:hidden">
                Is there trash pickup on a holiday? Answers by holiday
                <IconChevronDown size={18} className="shrink-0 transition-transform group-open/q:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="divide-y divide-slate-200 border-t border-slate-200 px-4">
                {perHoliday.map((f) => (
                  <div key={f.q} className="py-3">
                    <dt className="font-semibold">{f.q}</dt>
                    <dd className="mt-1 text-sm text-slate-700">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>
          <HolidayAlertForm groups={alertAreaGroups} />
          {/* Bulky items: the third question (Adil, 2026-11-23), with its table and per-city answers. */}
          <div id="bulky" className="scroll-mt-4 border-t border-slate-200 py-4">
            <h3 className="font-semibold">{bulkyFaq.q}</h3>
            <BulkyTable />
            <p className="mt-3 text-sm text-slate-700">
              Getting rid of a mattress? See{" "}
              <Link href="/blog/how-to-get-rid-of-a-mattress-san-diego" className="font-semibold text-res-teal-dark hover:underline">
                how to get rid of a mattress in San Diego
              </Link>
              , including free drop-off at the Miramar Landfill.
            </p>

            {/* Collapsed like the holiday answers. The text is still in the page HTML (and the FAQ markup). */}
            <details className="group/b mt-4 rounded-xl ring-1 ring-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-semibold text-res-teal-dark [&::-webkit-details-marker]:hidden">
                Is there free bulky item pickup in my city? Answers by city
                <IconChevronDown size={18} className="shrink-0 transition-transform group-open/b:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="divide-y divide-slate-200 border-t border-slate-200 px-4">
                {perCityBulky.map((f) => (
                  <div key={f.q} className="py-3">
                    <dt className="font-semibold">{f.q}</dt>
                    <dd className="mt-1 text-sm text-slate-700">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </div>


          <dl className="divide-y divide-slate-200 border-t border-slate-200">
            {bottomFaqs.map((f) => (
              <div key={f.q} id={f.q.startsWith("How do I know if it's my recycling week") ? "recycling-week" : undefined} className="scroll-mt-4 py-4">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1.5 text-slate-700">{f.a}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-10 text-center md:text-lg text-slate-700">
            Questions? Call or text us at{" "}
            <a href={`tel:${residential.contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{residential.contact.phone}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
