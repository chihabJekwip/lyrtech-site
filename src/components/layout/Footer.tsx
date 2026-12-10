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
    <footer data-stage="off" className="border-t border-white/10 bg-profond text-white">
      <div className="container-site grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo className="h-11 w-auto text-white" />
          <p className="mt-6 max-w-sm text-brume">{company.description}</p>
        </div>

        <nav aria-labelledby="footer-metiers" className="lg:col-span-3">
          <h2 id="footer-metiers" className="text-label text-brume">
            Métiers
          </h2>
          <ul className="mt-4 grid gap-2.5">
            {metiers.map((m) => (
              <li key={m.slug}>
                <Link href={`/metiers/${m.slug}`} className="hover:text-lime">
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-lyrtech" className="lg:col-span-2">
          <h2 id="footer-lyrtech" className="text-label text-brume">
            Lyrtech
          </h2>
          <ul className="mt-4 grid gap-2.5">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-lime">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/mentions-legales" className="hover:text-lime">
                Mentions légales
              </Link>
            </li>
          </ul>
        </nav>

        <div className="lg:col-span-3">
          <h2 className="text-label text-brume">Contact</h2>
          <address className="mt-4 grid gap-2.5 not-italic">
            <a href={company.phoneHref} className="tabular-nums hover:text-lime">
              {company.phoneDisplay}
            </a>
            <a href={whatsappLink()} className="hover:text-lime">
              WhatsApp
            </a>
            <a href={`mailto:${company.email}`} className="break-all hover:text-lime">
              {company.email}
            </a>
            <span className="text-brume">
              {company.address.street}, {company.address.locality}
              <br />
              {company.address.postalCode} {company.address.city}
            </span>
            <a href={company.facebookUrl} className="hover:text-lime" rel="noopener" target="_blank">
              Facebook
            </a>
          </address>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-wrap justify-between gap-3 py-6 text-sm text-brume">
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
