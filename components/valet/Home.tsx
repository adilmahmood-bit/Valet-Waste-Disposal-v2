import Image from "next/image";
import Link from "next/link";
import QuoteForm from "@/components/QuoteForm";
import s from "./home.module.css";
import { homeFaqs } from "@/lib/valetHome";

export { homeFaqs };

// valetwastedisposal.com homepage, built from the redesign mockup in design/valet-home (December 2026).
// Section ids that other pages link to are kept: #services, #how-it-works, #why-us, #contact.
// Who pays for the service (resident fees, pass-through) stays off this page on purpose (Adil,
// 2026-12-03), because of the moving parts around the junk fee ordinance.

const PHONE = "619-324-8875";
const PHONE_HREF = "tel:+16193248875";
const EMAIL = "contact@valetwastedisposal.com";


const steps = [
  { time: "6 PM", title: "Set-out", text: "Residents put their lidded bin, bag tied, outside the door." },
  { time: "7 PM", title: "Check-in", text: "A uniformed attendant logs a GPS check-in, so you know service started on time." },
  { time: "7–10 PM", title: "Every door", text: "Every floor, every bin, quietly. No skipped units." },
  { time: "11 PM", title: "Report", text: "Doors serviced, pad photos and notes, ready to forward to your regional." },
  { time: "7 AM", title: "Your team arrives", text: "The pad is already clean, so porter time goes to make-readies." },
];

const handled = [
  { title: "Resident onboarding", text: "Welcome letters, lidded bins and program rules, so your office fields no setup questions." },
  { title: "SB 1383 sorting", text: "Recycling and organics checked at disposal, picked up twice a week." },
  { title: "A clean pad every morning", text: "Bags in the dumpster, dumpsters leveled, the enclosure swept each night." },
  { title: "Spills handled", text: "Leakproof containers and on-site cleanup. Protective mats under bins are optional." },
  { title: "Issues closed fast", text: "Resident questions come to us, not your office, and are handled in under 2 hours." },
  { title: "Bulky item pickups", text: "Send a photo of a couch or mattress left at the pad and get a quote before anything is removed." },
];

const compare = [
  ["You need a person, fast", "The owner's cell, no hold music", "A district manager covering 30+ properties"],
  ["A resident has a complaint", "They reach us directly, and we handle it", "It's pushed back to your office"],
  ["An attendant doesn't show", "The owner runs the route, and you hear from us", "Service is skipped, and a resident tells you"],
  ["A violation needs a paper trail", "Time-stamped photos in one email", "A verbal \"all good\""],
  ["Your regional asks for proof", "It's already in your inbox", "Request, wait, follow up"],
];

const areas = ["San Diego", "Chula Vista", "National City", "La Mesa", "El Cajon", "Santee", "Escondido", "San Marcos", "Vista", "Oceanside", "Carlsbad", "Encinitas"];

// Membership and vendor logos. In the hero: site blue (#1B4F72) on a white panel. The blue comes from
// a CSS mask over the white logo files, so it matches exactly with no extra image files. At the bottom
// of the contact section: the white logos on the blue background, like the previous homepage.
function Badges({ onNavy = false }: { onNavy?: boolean }) {
  if (!onNavy) {
    return (
      <div className={s.badges}>
        <span className={s.scrhaBlue} role="img" aria-label="Southern California Rental Housing Association 2026 member" />
        <div className={s.gsBlue}>
          <span className={s.greystarBlue} role="img" aria-label="Greystar" />
          <span>Greystar NetVendor compliant</span>
        </div>
      </div>
    );
  }
  return (
    <div className={s.badgesFlat}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.scrhaWhite} src="/logo/scrha-2026-member-white.png" alt="Southern California Rental Housing Association 2026 member" width={304} height={134} />
      <div className={s.gsWhite}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo/greystar-white.svg" alt="Greystar" width={895} height={200} />
        <span>Greystar NetVendor compliant</span>
      </div>
    </div>
  );
}

export default function ValetHome() {
  return (
    <div className={s.page}>
      {/* Hero: the building photo, washed out in light blue, behind the whole first section. */}
      <header id="hero" className={s.heroBand}>
        <Image src="/hero-building.jpg" alt="" fill loading="eager" fetchPriority="high" quality={50} sizes="100vw" className={s.heroBg} />
        <div className={s.heroVeil} aria-hidden="true" />
        <div className={`${s.wrap} ${s.hero}`}>
          <div>
            <h1>Valet trash for San Diego apartments</h1>
            <p className={s.lede} style={{ marginTop: 20 }}>
              Doorstep pickup 3 to 5 nights a week, a swept and leveled dumpster pad before your team clocks in, and a
              photo-verified report in your inbox by 11 p.m.
            </p>
            <div className={s.acts}>
              <a className={s.btnP} href="#contact">Book a free 15-minute pad walk</a>
              <a className={s.btnO} href="#report">See a sample report</a>
            </div>
            <Badges />
          </div>
          <div className={s.shot}>
            <div className={s.report}>
              <div className={s.reportHead}>
                <b>Tonight&apos;s service · Mesa Ridge Apartments</b>
                <small>10:52 PM</small>
              </div>
              <div className={s.big}>
                <strong>284 / 284</strong>
                <span>doors serviced, GPS-verified</span>
              </div>
              <div className={s.bar} />
              <ul className={s.checks}>
                {["Check-in 7:02 PM", "Bags in, not beside", "Dumpsters leveled", "Pad swept, lids closed", "Recycling checked", "12 photos attached"].map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </header>

      <section className={`${s.band} ${s.flush}`}>
        <div className={s.wrap}>
          <h2>What your dumpster pad looks like at 7 a.m.</h2>
          <p className={s.lede}>
            When residents carry their own trash down, your porters start the day cleaning up after them. Photos from San
            Diego County communities.
          </p>
          <div className={s.ba}>
            <figure>
              <Image className={s.baImg} src="/blog/porter-time/dumpster-lid-cannot-close.jpg" alt="Trash bags piled above the rim of a dumpster so the lid can't close" width={1600} height={424} sizes="(min-width: 860px) 33vw, 100vw" />
              <figcaption><span className={s.bad}>Self-hauled</span><b>Lids that won&apos;t close</b><span>Overflow, pests and litter on the pad by sunrise.</span></figcaption>
            </figure>
            <figure>
              <Image className={s.baImg} src="/blog/what-is-valet-trash/recycling-overflow-boxes.webp" alt="Recycling dumpster in a garage trash room piled high with boxes that were not broken down" width={1200} height={1600} sizes="(min-width: 860px) 33vw, 100vw" />
              <figcaption><span className={s.bad}>Self-hauled</span><b>Boxes nobody broke down</b><span>Recycling overflows before pickup, and loose cardboard ends up on the floor.</span></figcaption>
            </figure>
            <figure>
              <Image className={s.baImg} style={{ objectPosition: "top" }} src="/blog/porter-time/leveled-dumpsters-report-sample.jpg" alt="Report card showing two leveled dumpsters with closed lids" width={722} height={852} sizes="(min-width: 860px) 33vw, 100vw" />
              <figcaption><span className={s.good}>With valet trash</span><b>Leveled, swept, documented</b><span>Every bag goes in the dumpster, and the report shows it.</span></figcaption>
            </figure>
          </div>
          <p className={s.note} style={{ marginTop: 16 }}>
            What does that cost in porter time and fines?{" "}
            <Link href="/blog/is-valet-trash-worth-it" className="font-semibold underline underline-offset-2">Is valet trash worth it?</Link>
          </p>
        </div>
      </section>

      <section id="how-it-works" className={s.night}>
        <div className={s.wrap}>
          <h2>How a service night works</h2>
          <p className={s.lede}>
            You point us at the property and approve the welcome letter. We handle bins, resident onboarding and every
            night after that.
          </p>
          <ol className={s.steps}>
            {steps.map((st) => (
              <li key={st.time}>
                <time>{st.time}</time>
                <b>{st.title}</b>
                <span>{st.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="services" className={s.band}>
        <div className={`${s.wrap} ${s.handle}`}>
          <div>
            <h2>Everything on our side. Almost nothing on yours.</h2>
            <p className={s.lede}>One vendor, one invoice, and an owner who answers the phone.</p>
            <a className={s.btnO} style={{ marginTop: 24 }} href="#contact">Get a per-door quote</a>
          </div>
          <div className={s.list}>
            {handled.map((h) => (
              <div key={h.title}>
                <h3>{h.title}</h3>
                <p>{h.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="report" className={s.proof}>
        <div className={`${s.wrap} ${s.proofGrid}`}>
          <Image className={s.proofImg} src="/blog/porter-time/leveled-dumpsters-report-sample.jpg" alt="Sample nightly report for one trash enclosure with fill levels on arrival and after leveling" width={722} height={852} sizes="(min-width: 860px) 40vw, 100vw" />
          <div>
            <h2>The report your regional will ask for</h2>
            <p className={s.lede}>
              Every service night ends with a photo-verified report in your inbox. When a resident complains or a violation
              notice arrives, the paper trail is already there.
            </p>
            <ul className={s.proofList}>
              <li>Doors serviced, with GPS check-in and finish times</li>
              <li>Each dumpster&apos;s fill level on arrival and after leveling</li>
              <li>Pad swept and lids closed, with photos</li>
              <li>Anything unusual: bulky items, missorted loads, damaged bins</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="app" className={s.band}>
        <div className={s.wrap}>
          <div className={s.appHead}>
            <div>
              <h2>One app for residents, attendants and your office</h2>
              <p className={s.lede}>
                Problems get solved on the property, while the attendant is still there, instead of landing in your inbox
                the next morning.
              </p>
            </div>
            <Link className={s.btnO} href="/app">Try the live demo</Link>
          </div>
          <div className={s.feats}>
            <div className={s.feat}>
              <div className={s.ui}>
                <div className={s.card}><div className={s.row}><span className={s.live}>Attendant on property</span><small>Building C · 7:42 PM</small></div></div>
                <div className={s.card}>
                  <b>Call the attendant back</b>
                  <div className={s.chipRow}><span>Missed pickup</span><span className={s.on}>Got home late</span><span>Extra bag</span><span>Fixed my violation</span></div>
                  <span className={s.uiBtn}>Send callback</span>
                </div>
                <div className={s.card}><div className={s.row}><span>Picked up at your door</span><span className={s.pillOk}>8:05 PM</span></div></div>
              </div>
              <div>
                <span className={s.who}>For residents</span>
                <h3 style={{ marginTop: 4 }}>Attendant callback</h3>
                <p>Got home late or missed set-out? Residents call the attendant back while they&apos;re still on the property, as many times as they need. The missed bag never becomes a call to your office.</p>
              </div>
            </div>
            <div className={s.feat}>
              <div className={s.ui}>
                <div className={s.card}>
                  <div className={s.rowStart}>
                    <Image className={s.thumb} src="/blog/bulky/bulky-items-at-curb.webp" alt="Furniture and a box spring set out for pickup" width={128} height={96} />
                    <div><b>Couch, dresser, box spring</b><br /><small>Enclosure 2 · sent 9:14 AM</small></div>
                  </div>
                </div>
                <div className={s.card}>
                  <div className={s.row}><b>Quote from Valet Waste Disposal</b><span className={s.pillOk}>$145</span></div>
                  <small>Pickup Thursday, 7–10 PM</small>
                  <div className={s.duo}><span>Approve</span><span>Decline</span></div>
                </div>
              </div>
              <div>
                <span className={s.who}>For property managers</span>
                <h3 style={{ marginTop: 4 }}>Bulky item pickup requests</h3>
                <p>Snap a photo of the abandoned couch or mattress, get a quote back, and approve it in one tap. It&apos;s tracked through to removal and added to your invoice.</p>
              </div>
            </div>
            <div className={s.feat}>
              <div className={s.ui}>
                <div className={s.card}>
                  <div className={s.rowStart}>
                    <Image className={s.thumb} src="/blog/what-is-valet-trash/recycling-overflow-boxes.webp" alt="Boxes not broken down in a recycling dumpster" width={128} height={96} />
                    <div><b>Unit 3-214</b><br /><small>Boxes not broken down</small></div>
                  </div>
                </div>
                <div className={s.card}>
                  <div className={s.row}><span>Door QR scan</span><span className={s.pillOk}>8:14 PM</span></div>
                  <div className={s.row}><span>Photo, geofenced</span><span className={s.pillOk}>Verified</span></div>
                  <div className={s.row}><span>Resident notified</span><span className={s.pillWarn}>Violation</span></div>
                </div>
              </div>
              <div>
                <span className={s.who}>For your office</span>
                <h3 style={{ marginTop: 4 }}>Violation notices with photos</h3>
                <p>When a bag leaks or boxes aren&apos;t broken down, the resident gets a notice with the photo and the reason. You get a paper trail by unit and building for SB 1383 and lease enforcement.</p>
              </div>
            </div>
          </div>
          <p className={s.note} style={{ marginTop: 16 }}>Screens show sample data.</p>
        </div>
      </section>

      <section id="why-us" className={`${s.band} ${s.flush}`}>
        <div className={s.wrap}>
          <h2>Same service on paper. A different call when something goes wrong.</h2>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead>
                <tr><th>When this happens</th><th className={s.us}>Valet Waste Disposal</th><th>National operator</th></tr>
              </thead>
              <tbody>
                {compare.map(([when, us, them]) => (
                  <tr key={when}><td>{when}</td><td className={s.us}>{us}</td><td>{them}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className={s.band}>
        <div className={`${s.wrap} ${s.two}`}>
          <div>
            <h2>Who it&apos;s built for</h2>
            <ul className={s.fit}>
              <li><b>Garden-style communities without elevators or chutes</b>, where residents carry bags down stairs every day.</li>
              <li><b>55+ and independent-living communities</b>, where heavy bags on stairs are a real problem.</li>
              <li><b>Family-heavy properties</b>, where the bag doesn&apos;t always make it into the dumpster.</li>
            </ul>
            <p className={s.note} style={{ marginTop: 16 }}>Small properties with easy-to-reach dumpsters often don&apos;t need us, and we&apos;ll tell you so.</p>
          </div>
          <div>
            <h2>Serving San Diego County</h2>
            <p className={s.lede}>From the coast to East County. We walk every property before we quote.</p>
            <div className={s.chips}>
              {areas.map((a) => <span key={a}>{a}</span>)}
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className={`${s.band} ${s.flush}`}>
        <div className={s.wrap}>
          <h2>Questions managers ask</h2>
          <div className={s.faq}>
            {homeFaqs.map((f) => (
              <div key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>
          <p className={s.faqMore}>
            New to valet trash? Read{" "}
            <Link href="/blog/what-is-valet-trash">what valet trash is and how to set it up</Link>.
          </p>
        </div>
      </section>

      <section id="contact" className={s.cta}>
        <div className={`${s.wrap} ${s.ctaGrid}`}>
          <div>
            <h2>Give us 15 minutes at your dumpster pad</h2>
            <p className={s.lede}>We walk the property, build the route and send a per-door quote. Service can be running in about 30 days.</p>
            <p className={s.ownerLine}>The owner walks your property and answers your calls. That doesn&apos;t change after you sign.</p>
            <div className={s.contact}>
              <a href={PHONE_HREF}>{PHONE}</a>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </div>
            <Badges onNavy />
          </div>
          <div className={s.formCard}>
            <h3>Request a free pad walk</h3>
            <QuoteForm submitLabel="Book my pad walk" />
          </div>
        </div>
      </section>
    </div>
  );
}
