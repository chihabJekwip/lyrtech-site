import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/ActionButton";
import { Badge, Empty, Money, PageHeader, Table, buttonClass } from "@/components/admin/ui";
import { setCatalogItemActive } from "@/lib/admin/actions/catalog.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { listCatalog } from "@/lib/admin/data.ts";
import { TRADE_LABELS } from "@/lib/admin/documents.ts";
import { formatRate } from "@/lib/admin/money.ts";

export const metadata: Metadata = { title: "Catalogue" };

export default async function CatalogPage() {
  const { supabase } = await requireAdmin();
  const items = await listCatalog(supabase);
  return (
    <>
      <PageHeader
        title="Catalogue"
        subtitle="Articles et prestations réutilisables dans les devis et factures. Modifier un prix ici ne change pas les documents existants."
        actions={
          <Link href="/lyrtechadmin/catalogue/nouveau" className={buttonClass.primary}>
            Nouvel article
          </Link>
        }
      />
      {items.length ? (
        <Table>
          <thead>
            <tr>
              <th>Désignation</th>
              <th>Métier</th>
              <th>Unité</th>
              <th className="text-right">PU HT</th>
              <th className="text-right">TVA</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className={item.active ? "" : "opacity-60"}>
                <td>
                  <Link href={`/lyrtechadmin/catalogue/${item.id}`} className="font-medium hover:text-lime">
                    {item.designation}
                  </Link>{" "}
                  {item.active ? null : <Badge>Inactif</Badge>}
                  {item.description ? <p className="line-clamp-1 text-xs text-encre-2">{item.description}</p> : null}
                </td>
                <td className="text-encre-2">{item.trade ? TRADE_LABELS[item.trade] : ""}</td>
                <td>{item.unit}</td>
                <td className="text-right">
                  <Money cents={item.unit_price_cents} />
                </td>
                <td className="text-right tabular-nums">{formatRate(item.vat_rate)}</td>
                <td className="text-right">
                  <ActionButton action={setCatalogItemActive.bind(null, item.id, !item.active)} variant="ghost">
                    {item.active ? "Désactiver" : "Activer"}
                  </ActionButton>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>Le catalogue est vide.</Empty>
      )}
    </>
  );
}
