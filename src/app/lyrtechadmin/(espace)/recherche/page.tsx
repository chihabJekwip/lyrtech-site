import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Empty, Money, PageHeader, Table, buttonClass, inputClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { searchAll, type SearchResult } from "@/lib/admin/data.ts";
import { ATTACHMENT_CATEGORY_LABELS, type AttachmentCategory } from "@/lib/admin/documents.ts";
import { formatDate } from "@/lib/admin/format.ts";
import { searchAmount } from "@/lib/admin/search.ts";

export const metadata: Metadata = { title: "Recherche" };

const KIND_LABELS: Record<SearchResult["kind"], string> = {
  client: "Client",
  chantier: "Chantier",
  document: "Document",
  paiement: "Paiement",
  piece: "Pièce jointe",
};

function href(r: SearchResult): string {
  switch (r.kind) {
    case "client":
      return `/lyrtechadmin/clients/${r.id}`;
    case "chantier":
      return `/lyrtechadmin/chantiers/${r.id}`;
    case "piece":
      return `/lyrtechadmin/pieces/${r.id}`;
    default:
      return `/lyrtechadmin/documents/${r.target_id ?? r.id}`;
  }
}

/** Recherche globale : client, numéro, objet, montant, référence ou BC client, paiement, pièce jointe */
export default async function SearchPage({ searchParams }: PageProps<"/lyrtechadmin/recherche">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const amount = q ? searchAmount(q) : null;
  const results = q.trim().length >= 2 || amount ? await searchAll(supabase, q, amount) : [];
  return (
    <>
      <PageHeader title="Recherche" subtitle="Client, ICE, numéro de document, objet, montant, référence ou bon de commande du client, référence de paiement, pièce jointe." />
      <form action="/lyrtechadmin/recherche" className="mb-5 flex max-w-2xl gap-2" role="search">
        <input name="q" defaultValue={q} className={inputClass} placeholder="Ex. : FAC-2026-0012, Atlas, 12 500,00, BC-4521" aria-label="Rechercher" autoFocus />
        <button type="submit" className={buttonClass.primary}>
          Rechercher
        </button>
      </form>
      {q ? (
        results.length ? (
          <Table>
            <thead>
              <tr>
                <th>Nature</th>
                <th>Libellé</th>
                <th>Détail</th>
                <th>Date</th>
                <th className="text-right">Montant</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={`${r.kind}:${r.id}`}>
                  <td>
                    <Badge>{KIND_LABELS[r.kind]}</Badge>
                  </td>
                  <td className="font-medium">
                    <Link href={href(r)} className="hover:text-lime">
                      {r.label}
                    </Link>
                  </td>
                  <td className="text-encre-2">
                    {r.kind === "piece" && r.detail ? (ATTACHMENT_CATEGORY_LABELS[r.detail.split(" · ")[0] as AttachmentCategory] ?? r.detail) : r.detail}
                  </td>
                  <td className="tabular-nums">{formatDate(r.on_date)}</td>
                  <td className="text-right">{r.amount_cents !== null ? <Money cents={r.amount_cents} /> : null}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <Empty>Aucun résultat.</Empty>
        )
      ) : null}
    </>
  );
}
