import { cacheLife } from "next/cache";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { company, metiers, nav, whatsappLink } from "@/content/site";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function Footer() {
  return (
    <footer className="bg-forest text-cloud">
      <div className="container-site grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo className="h-12 w-auto text-white" />
          <p className="mt-5 max-w-sm text-mist">{company.description}</p>
        </div>

        <nav aria-labelledby="footer-metiers" className="lg:col-span-3">
          <h2 id="footer-metiers" className="font-semibold text-white">
            Métiers
          </h2>
          <ul className="mt-4 grid gap-2.5">
            {metiers.map((m) => (
              <li key={m.slug}>
                <Link href={`/metiers/${m.slug}`} className="inline-flex items-center gap-2.5 text-mist transition-colors hover:text-white">
                  <span className="size-2 rounded-full" style={{ backgroundColor: m.color }} aria-hidden="true" />
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-lyrtech" className="lg:col-span-2">
          <h2 id="footer-lyrtech" className="font-semibold text-white">
            Lyrtech
          </h2>
          <ul className="mt-4 grid gap-2.5">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-mist transition-colors hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/mentions-legales" className="text-mist transition-colors hover:text-white">
                Mentions légales
              </Link>
            </li>
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <h2 className="font-semibold text-white">Contact</h2>
          <address className="mt-4 grid gap-2.5 not-italic text-mist">
            <a href={company.phoneHref} className="transition-colors hover:text-white">
              {company.phoneDisplay}
            </a>
            <a href={whatsappLink()} className="transition-colors hover:text-white">
              WhatsApp
            </a>
            <a href={`mailto:${company.email}`} className="break-all transition-colors hover:text-white">
              {company.email}
            </a>
            <span>
              {company.address.street}, {company.address.locality}
              <br />
              {company.address.postalCode} {company.address.city}
            </span>
            <a href={company.facebookUrl} className="transition-colors hover:text-white" rel="noopener" target="_blank">
              Facebook
            </a>
          </address>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-wrap justify-between gap-3 py-6 text-sm text-mist">
          <p>
            © <CurrentYear /> {company.legalName}
          </p>
          <p>
            {company.address.locality}, {company.address.city}
          </p>
        </div>
      </div>
    </footer>
  );
}
