/**
 * Gabarit PDF PROVISOIRE des devis, bons de commande, factures et avoirs.
 * Lyrtech fournira ses propres modèles : remplacer ce fichier (ou en créer un autre et le brancher dans render.tsx).
 * Le gabarit ne fait aucun calcul : il affiche PdfData (voir data.ts), déjà calculé et formaté.
 * Polices : Helvetica intégrée au PDF (accents français pris en charge).
 * V2 : lignes de déduction, tableau d'avancement des situations, échéancier, retenue de garantie et net à payer.
 */
import { Document, G, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { BASE, BRAIN, BULB, HANDS, WORDMARK } from "@/components/brand/Logo";
import type { PdfData, PdfLine } from "./data";

const GREEN = "#0B4F3A";
const LIME = "#B5D334";
const INK = "#1d2420";
const MUTED = "#5d6b64";
const RULE = "#d5ddd8";
const ZEBRA = "#f4f7f5";

const s = StyleSheet.create({
  // Pas de lineHeight au niveau de la page : react-pdf n'affiche plus alors le numéro de page (texte dynamique)
  page: { paddingTop: 36, paddingBottom: 64, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 9, color: INK },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  companyBlock: { width: "52%" },
  companyName: { fontFamily: "Helvetica-Bold", fontSize: 10, marginTop: 6 },
  small: { fontSize: 8, color: MUTED },
  docBlock: { width: "44%", alignItems: "flex-end" },
  heading: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.15, color: GREEN, letterSpacing: 1 },
  number: { fontFamily: "Helvetica-Bold", fontSize: 11, marginTop: 4, marginBottom: 4 },
  metaRow: { flexDirection: "row", marginTop: 2 },
  metaLabel: { color: MUTED, marginRight: 4 },
  draft: { marginTop: 10, padding: 6, borderWidth: 1, borderColor: "#c47b00", color: "#8a5600", fontSize: 8.5, textAlign: "center" },
  parties: { flexDirection: "row", justifyContent: "flex-end", marginTop: 18 },
  clientBox: { width: "48%", borderWidth: 1, borderColor: RULE, borderLeftWidth: 3, borderLeftColor: LIME, padding: 10 },
  clientLabel: { fontSize: 7.5, color: MUTED, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 3 },
  clientName: { fontFamily: "Helvetica-Bold", fontSize: 10.5 },
  subject: { marginTop: 16, fontSize: 10 },
  bold: { fontFamily: "Helvetica-Bold" },
  intro: { marginTop: 6, lineHeight: 1.35 },
  table: { marginTop: 14 },
  thead: { flexDirection: "row", backgroundColor: GREEN, color: "#ffffff", fontFamily: "Helvetica-Bold", fontSize: 8, paddingVertical: 5 },
  row: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: RULE },
  sectionRow: { flexDirection: "row", paddingVertical: 5, marginTop: 4, backgroundColor: ZEBRA, fontFamily: "Helvetica-Bold" },
  subtotalRow: { flexDirection: "row", paddingVertical: 4, fontFamily: "Helvetica-Bold", color: GREEN, borderBottomWidth: 0.5, borderBottomColor: RULE },
  cDesignation: { flexGrow: 1, flexBasis: 0, paddingHorizontal: 5 },
  cQty: { width: 40, textAlign: "right", paddingHorizontal: 4 },
  cUnit: { width: 36, paddingHorizontal: 4 },
  cPrice: { width: 64, textAlign: "right", paddingHorizontal: 4 },
  cDiscount: { width: 40, textAlign: "right", paddingHorizontal: 4 },
  cVat: { width: 36, textAlign: "right", paddingHorizontal: 4 },
  cTotal: { width: 70, textAlign: "right", paddingHorizontal: 5 },
  description: { fontSize: 8, color: MUTED, marginTop: 1, lineHeight: 1.3 },
  summary: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  words: { width: "50%", paddingRight: 12 },
  totals: { width: "46%" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, borderBottomWidth: 0.5, borderBottomColor: RULE },
  ttcRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, paddingHorizontal: 6, marginTop: 4, backgroundColor: GREEN, color: "#ffffff", fontFamily: "Helvetica-Bold", fontSize: 10.5 },
  block: { marginTop: 12 },
  blockTitle: { fontFamily: "Helvetica-Bold", fontSize: 8.5, color: GREEN, marginBottom: 2 },
  blockText: { lineHeight: 1.35 },
  signatures: { flexDirection: "row", justifyContent: "space-between", marginTop: 22 },
  signatureBox: { width: "46%", height: 70, borderWidth: 1, borderColor: RULE, padding: 6, fontSize: 8, color: MUTED },
  footer: { position: "absolute", left: 40, right: 40, bottom: 30, borderTopWidth: 0.5, borderTopColor: RULE, paddingTop: 5, fontSize: 7, color: MUTED, textAlign: "center" },
  scheduleRow: { flexDirection: "row", paddingVertical: 2, borderBottomWidth: 0.5, borderBottomColor: RULE },
  schedulePct: { width: 50, textAlign: "right", paddingRight: 8 },
  scheduleLabel: { flexGrow: 1, flexBasis: 0 },
  scheduleAmount: { width: 110, textAlign: "right" },
  sitHead: { flexDirection: "row", backgroundColor: GREEN, color: "#ffffff", fontFamily: "Helvetica-Bold", fontSize: 7.5, paddingVertical: 4 },
  sitRow: { flexDirection: "row", paddingVertical: 3, borderBottomWidth: 0.5, borderBottomColor: RULE, fontSize: 8 },
  sitNum: { width: 62, textAlign: "right", paddingHorizontal: 3 },
  sitPct: { width: 40, textAlign: "right", paddingHorizontal: 3 },
  pageNumber: { position: "absolute", left: 40, right: 40, bottom: 18, fontSize: 7, color: MUTED, textAlign: "center" },
});

function LogoMark() {
  return (
    <Svg viewBox="0 0 379.5 146" style={{ width: 150, height: 58 }}>
      <Path d={BULB} fill={LIME} />
      <G>
        {BRAIN.map((d) => (
          <Path key={d} d={d} fill="none" stroke={GREEN} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </G>
      {HANDS.map((d) => (
        <Path key={d} d={d} fill={GREEN} />
      ))}
      {BASE.map((d) => (
        <Path key={d} d={d} fill="none" stroke={GREEN} strokeWidth={5} strokeLinecap="round" />
      ))}
      <Path d={WORDMARK} fill={GREEN} />
    </Svg>
  );
}

function LineRow({ line, showDiscount, index }: { line: PdfLine; showDiscount: boolean; index: number }) {
  if (line.kind === "section") {
    return (
      <View style={s.sectionRow} wrap={false} minPresenceAhead={30}>
        <Text style={s.cDesignation}>{line.designation}</Text>
      </View>
    );
  }
  if (line.kind === "sous-total") {
    return (
      <View style={s.subtotalRow} wrap={false}>
        <Text style={[s.cDesignation, { textAlign: "right" }]}>{line.designation}</Text>
        <Text style={s.cTotal}>{line.total}</Text>
      </View>
    );
  }
  if (line.kind === "deduction") {
    return (
      <View style={s.row} wrap={false}>
        <View style={s.cDesignation}>
          <Text style={{ fontFamily: "Helvetica-Oblique" }}>{line.designation}</Text>
          {line.description ? <Text style={s.description}>{line.description}</Text> : null}
        </View>
        <Text style={s.cVat}>{line.vat}</Text>
        <Text style={s.cTotal}>{line.total}</Text>
      </View>
    );
  }
  if (line.kind === "texte") {
    return (
      <View style={s.row} wrap={false}>
        <View style={s.cDesignation}>
          {line.designation ? <Text>{line.designation}</Text> : null}
          {line.description ? <Text style={s.description}>{line.description}</Text> : null}
        </View>
      </View>
    );
  }
  return (
    <View style={[s.row, index % 2 === 1 ? { backgroundColor: ZEBRA } : {}]} wrap={false}>
      <View style={s.cDesignation}>
        <Text>{line.designation}</Text>
        {line.description ? <Text style={s.description}>{line.description}</Text> : null}
      </View>
      <Text style={s.cQty}>{line.quantity}</Text>
      <Text style={s.cUnit}>{line.unit}</Text>
      <Text style={s.cPrice}>{line.unitPrice}</Text>
      {showDiscount ? <Text style={s.cDiscount}>{line.discount}</Text> : null}
      <Text style={s.cVat}>{line.vat}</Text>
      <Text style={s.cTotal}>{line.total}</Text>
    </View>
  );
}

/** Facture de situation : avancement cumulé ligne par ligne, puis récapitulatif */
function SituationTable({ situation }: { situation: NonNullable<PdfData["situation"]> }) {
  return (
    <View style={s.table}>
      <Text style={s.blockTitle}>Avancement des travaux</Text>
      <View style={s.sitHead} fixed>
        <Text style={s.cDesignation}>Désignation</Text>
        <Text style={s.sitNum}>Marché HT</Text>
        <Text style={s.sitPct}>% cumulé</Text>
        <Text style={s.sitNum}>Cumul HT</Text>
        <Text style={s.sitNum}>Précédent HT</Text>
        <Text style={s.sitNum}>Période HT</Text>
      </View>
      {situation.rows.map((r, i) => (
        <View key={i} style={[s.sitRow, i % 2 === 1 ? { backgroundColor: ZEBRA } : {}]} wrap={false}>
          <Text style={s.cDesignation}>{r.designation}</Text>
          <Text style={s.sitNum}>{r.marche}</Text>
          <Text style={s.sitPct}>{r.progress}</Text>
          <Text style={s.sitNum}>{r.cumul}</Text>
          <Text style={s.sitNum}>{r.previous}</Text>
          <Text style={s.sitNum}>{r.period}</Text>
        </View>
      ))}
      <View style={{ marginTop: 6, marginLeft: "40%" }} wrap={false}>
        {situation.totals.map((t) => (
          <View key={t.label} style={s.totalRow}>
            <Text style={{ flexGrow: 1, flexBasis: 0, paddingRight: 6 }}>{t.label}</Text>
            <Text>{t.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function DocumentTemplate({ data }: { data: PdfData }) {
  const title = `${data.heading.charAt(0)}${data.heading.slice(1).toLowerCase()} ${data.number ?? "brouillon"}`;
  return (
    <Document title={title} author={data.company.name} creator="Lyrtech" producer="Lyrtech" language="fr-MA">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View style={s.companyBlock}>
            <LogoMark />
            <Text style={s.companyName}>{data.company.name}</Text>
            {data.company.tagline ? <Text style={s.small}>{data.company.tagline}</Text> : null}
            {data.company.address.length ? <Text>{data.company.address.join(", ")}</Text> : null}
            {data.company.contacts.length ? <Text>{data.company.contacts.join("  ·  ")}</Text> : null}
            {data.company.ids.length ? <Text style={s.small}>{data.company.ids.map((x) => `${x.label} : ${x.value}`).join("  ·  ")}</Text> : null}
          </View>
          <View style={s.docBlock}>
            <Text style={s.heading}>{data.heading}</Text>
            <Text style={s.number}>{data.number ? `N° ${data.number}` : "Non numéroté"}</Text>
            {data.meta.map((m) => (
              <View key={m.label} style={s.metaRow}>
                <Text style={s.metaLabel}>{m.label} :</Text>
                <Text>{m.value}</Text>
              </View>
            ))}
          </View>
        </View>

        {data.draftNotice ? <Text style={s.draft}>{data.draftNotice}</Text> : null}

        <View style={s.parties}>
          <View style={s.clientBox}>
            <Text style={s.clientLabel}>Client</Text>
            <Text style={s.clientName}>{data.client.name}</Text>
            {data.client.contact ? <Text>{data.client.contact}</Text> : null}
            {data.client.address.map((l) => (
              <Text key={l}>{l}</Text>
            ))}
            {data.client.contacts.length ? <Text>{data.client.contacts.join("  ·  ")}</Text> : null}
            {data.client.ids.map((x) => (
              <Text key={x.label}>
                {x.label} : {x.value}
              </Text>
            ))}
          </View>
        </View>

        {data.subject ? (
          <Text style={s.subject}>
            <Text style={s.bold}>Objet : </Text>
            {data.subject}
          </Text>
        ) : null}
        {data.intro ? <Text style={s.intro}>{data.intro}</Text> : null}

        {data.situation ? <SituationTable situation={data.situation} /> : null}

        <View style={s.table}>
          {data.situation ? <Text style={[s.blockTitle, { marginTop: 4 }]}>Montants facturés</Text> : null}
          <View style={s.thead} fixed>
            <Text style={s.cDesignation}>Désignation</Text>
            <Text style={s.cQty}>Qté</Text>
            <Text style={s.cUnit}>Unité</Text>
            <Text style={s.cPrice}>PU HT</Text>
            {data.showDiscount ? <Text style={s.cDiscount}>Remise</Text> : null}
            <Text style={s.cVat}>TVA</Text>
            <Text style={s.cTotal}>Total HT</Text>
          </View>
          {data.lines.map((line, i) => (
            <LineRow key={i} line={line} showDiscount={data.showDiscount} index={i} />
          ))}
        </View>

        <View style={s.summary} wrap={false}>
          <View style={s.words}>
            <Text>{data.amountSentence} :</Text>
            <Text style={[s.bold, { marginTop: 2 }]}>{data.amountWords}</Text>
          </View>
          <View style={s.totals}>
            <View style={s.totalRow}>
              <Text>Total HT</Text>
              <Text>{data.totals.ht}</Text>
            </View>
            {data.totals.vat.map((v) => (
              <View key={v.label} style={s.totalRow}>
                <Text>{v.label}</Text>
                <Text>{v.value}</Text>
              </View>
            ))}
            <View style={s.ttcRow}>
              <Text>{data.totals.ttcLabel}</Text>
              <Text>{data.totals.ttc}</Text>
            </View>
            {data.totals.retention ? (
              <View style={s.totalRow}>
                <Text>{data.totals.retention.label}</Text>
                <Text>{data.totals.retention.value}</Text>
              </View>
            ) : null}
            {data.totals.netToPay ? (
              <View style={[s.totalRow, s.bold]}>
                <Text>{data.totals.netToPay.label}</Text>
                <Text>{data.totals.netToPay.value}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {data.schedule ? (
          <View style={s.block} wrap={false}>
            <Text style={s.blockTitle}>{data.schedule.title}</Text>
            {data.schedule.rows.map((r, i) => (
              <View key={i} style={[s.scheduleRow, r.current ? { backgroundColor: ZEBRA, fontFamily: "Helvetica-Bold" } : {}]}>
                <Text style={s.schedulePct}>{r.percent}</Text>
                <Text style={s.scheduleLabel}>{r.label}</Text>
                {r.amount ? <Text style={s.scheduleAmount}>{r.amount}</Text> : null}
              </View>
            ))}
            {data.schedule.note ? <Text style={[s.small, { marginTop: 2 }]}>{data.schedule.note}</Text> : null}
          </View>
        ) : null}

        {data.blocks.map((b) => (
          <View key={b.title} style={s.block} wrap={false}>
            <Text style={s.blockTitle}>{b.title}</Text>
            <Text style={s.blockText}>{b.text}</Text>
          </View>
        ))}

        {data.company.bank.length ? (
          <View style={s.block} wrap={false}>
            <Text style={s.blockTitle}>Coordonnées bancaires</Text>
            <Text>{data.company.bank.map((x) => `${x.label} : ${x.value}`).join("  ·  ")}</Text>
          </View>
        ) : null}

        {data.type === "devis" || data.type === "bon_commande" ? (
          <View style={s.signatures} wrap={false}>
            <Text style={s.signatureBox}>Pour {data.company.name}</Text>
            <Text style={s.signatureBox}>Bon pour accord (date, cachet et signature du client)</Text>
          </View>
        ) : null}

        <View style={s.footer} fixed>
          {data.footerNote ? <Text>{data.footerNote}</Text> : null}
          <Text>{data.company.legalLine}</Text>
        </View>
        <Text style={s.pageNumber} fixed render={({ pageNumber, totalPages }) => `${data.number ?? "Brouillon"}  ·  Page ${pageNumber} / ${totalPages}`} />
      </Page>
    </Document>
  );
}
