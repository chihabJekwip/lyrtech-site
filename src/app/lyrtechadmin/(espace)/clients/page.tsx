import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Empty, PageHeader, Table, buttonClass, inputClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { listClients } from "@/lib/admin/data.ts";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: PageProps<"/lyrtechadmin/clients">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const archived = params.archives === "1";
  const clients = await listClients(supabase, { q, includeArchived: archived });
  return (
    <>
      <PageHeader
        title="Clients"
        actions={
          <Link href="/lyrtechadmin/clients/nouveau" className={buttonClass.primary}>
            Nouveau client
          </Link>
        }
      />
      <form className="mb-3 flex flex-wrap items-center gap-3" role="search">
        <input name="q" defaultValue={q} placeholder="Rechercher (nom, contact, ICE, ville, e-mail)" className={`${inputClass} max-w-sm`} />
        <label className="flex items-center gap-2 text-encre-2">
          <input type="checkbox" name="archives" value="1" defaultChecked={archived} className="accent-lime" /> Inclure les archivés
        </label>
        <button type="submit" className={buttonClass.secondary}>
          Filtrer
        </button>
      </form>
      {clients.length ? (
        <Table>
          <thead>
            <tr>
              <th>Nom / raison sociale</th>
              <th>Type</th>
              <th>Contact</th>
              <th>Téléphone</th>
              <th>Ville</th>
              <th>ICE</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id}>
                <td className="font-medium">
                  <Link href={`/lyrtechadmin/clients/${c.id}`} className="hover:text-lime">
                    {c.name}
                  </Link>{" "}
                  {c.archived ? <Badge>Archivé</Badge> : null}
                </td>
                <td className="text-encre-2">{c.kind === "societe" ? "Société" : "Particulier"}</td>
                <td>{c.contact_name}</td>
                <td className="whitespace-nowrap">{c.phone}</td>
                <td>{c.city}</td>
                <td className="tabular-nums text-encre-2">{c.ice}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>{q ? "Aucun client ne correspond." : "Aucun client pour l'instant."}</Empty>
      )}
    </>
  );
}
