import { company, metiers } from "@/content/site";

/**
 * Réception des demandes de devis.
 * Envoi par e-mail via l'API Resend si RESEND_API_KEY est défini (voir README).
 */

const BUILDINGS = { villa: "Villa ou résidence", pro: "Bureaux ou commerce", autre: "Autre" } as const;

interface Payload {
  kind: "particulier" | "societe";
  company: string;
  role: string;
  ice: string;
  name: string;
  phone: string;
  email: string;
  building: keyof typeof BUILDINGS | "";
  metiers: string[];
  city: string;
  message: string;
  website: string;
}

function text(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function parse(body: unknown): { data: Payload; errors: string[] } {
  const b = (body ?? {}) as Record<string, unknown>;
  const data: Payload = {
    kind: b.kind === "societe" ? "societe" : "particulier",
    company: text(b.company, 160),
    role: text(b.role, 120),
    ice: text(b.ice, 30),
    name: text(b.name, 120),
    phone: text(b.phone, 30),
    email: text(b.email, 160),
    building: (["villa", "pro", "autre"].includes(String(b.building)) ? b.building : "") as Payload["building"],
    metiers: Array.isArray(b.metiers) ? b.metiers.filter((m): m is string => metiers.some((x) => x.slug === m)) : [],
    city: text(b.city, 120),
    message: text(b.message, 4000),
    website: text(b.website, 200),
  };
  const errors: string[] = [];
  if (data.kind === "societe" && data.company.length < 2) errors.push("company");
  if (data.name.length < 2) errors.push("name");
  if ((data.phone.match(/\d/g) ?? []).length < 9) errors.push("phone");
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push("email");
  if (data.message.length < 10) errors.push("message");
  return { data, errors };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const { data, errors } = parse(body);
  // Champ piège invisible : rempli uniquement par les robots
  if (data.website) return Response.json({ ok: true });
  if (errors.length) return Response.json({ ok: false, error: "validation", fields: errors }, { status: 422 });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });

  const metierNames = data.metiers.map((slug) => metiers.find((m) => m.slug === slug)?.name).filter(Boolean);
  const isCompany = data.kind === "societe";
  const lines = [
    `Demandeur : ${isCompany ? "Société" : "Particulier"}`,
    ...(isCompany
      ? [`Société : ${data.company}`, `Fonction : ${data.role || "non renseignée"}`, `ICE : ${data.ice || "non renseigné"}`]
      : []),
    `${isCompany ? "Contact" : "Nom"} : ${data.name}`,
    `Téléphone : ${data.phone}`,
    `E-mail : ${data.email || "non renseigné"}`,
    `Bâtiment : ${data.building ? BUILDINGS[data.building] : "non précisé"}`,
    `Métiers : ${metierNames.length ? metierNames.join(", ") : "non précisés"}`,
    `Ville ou quartier : ${data.city || "non renseigné"}`,
    "",
    data.message,
  ];

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL ?? "Site Lyrtech <onboarding@resend.dev>",
        to: [process.env.CONTACT_TO_EMAIL ?? company.email],
        reply_to: data.email || undefined,
        subject: `Demande de devis : ${isCompany ? `${data.company} (${data.name})` : data.name}`,
        text: lines.join("\n"),
      }),
    });
    if (!res.ok) return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  } catch {
    return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  }

  return Response.json({ ok: true });
}
