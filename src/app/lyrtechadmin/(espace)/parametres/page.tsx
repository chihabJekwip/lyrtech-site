import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/ActionButton";
import { AddAdminForm, SettingsForm } from "@/components/admin/forms";
import { Alert, Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { setAdminActive } from "@/lib/admin/actions/settings.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getSettings } from "@/lib/admin/data.ts";
import type { AdminUserRow } from "@/lib/admin/types.ts";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const { supabase, session } = await requireAdmin();
  const [settings, admins] = await Promise.all([getSettings(supabase), supabase.from("admin_users").select("*").order("email")]);
  const missing = settings ? [!settings.if_number && "IF", !settings.patente && "patente", !settings.ice && "ICE"].filter(Boolean) : [];
  return (
    <>
      <PageHeader title="Paramètres" subtitle="Informations imprimées sur les devis, bons de commande et factures, et accès à l'administration." />
      <div className="grid gap-5">
        {missing.length ? (
          <Alert tone="warning">
            À compléter avant d&apos;émettre des factures : {missing.join(", ")} (mentions exigées sur les factures, article 145 du CGI).
          </Alert>
        ) : null}
        <Card title="Entreprise">{settings ? <SettingsForm settings={settings} /> : <Alert>Paramètres introuvables : appliquez la migration de données initiales.</Alert>}</Card>
        <Card title="Accès à l'administration">
          <p className="mb-3 text-encre-2">
            Connexion par compte Google uniquement, réservée aux adresses @lyrtech.ma et @ekwip.ma inscrites ci-dessous.
          </p>
          <div className="mb-4">
            <Table>
              <thead>
                <tr>
                  <th>E-mail</th>
                  <th>Nom</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {((admins.data ?? []) as AdminUserRow[]).map((a) => (
                  <tr key={a.email}>
                    <td>{a.email}</td>
                    <td>{a.full_name}</td>
                    <td>{a.role === "admin" ? "Administrateur" : a.role}</td>
                    <td>{a.active ? <Badge tone="success">Actif</Badge> : <Badge>Désactivé</Badge>}</td>
                    <td className="text-right">
                      {a.email !== session.email ? (
                        <ActionButton action={setAdminActive.bind(null, a.email, !a.active)} variant="ghost" confirm={a.active ? `Retirer l'accès de ${a.email} ?` : undefined}>
                          {a.active ? "Désactiver" : "Réactiver"}
                        </ActionButton>
                      ) : (
                        <span className="text-xs text-encre-2">vous</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <AddAdminForm />
        </Card>
      </div>
    </>
  );
}
