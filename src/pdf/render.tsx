import "server-only";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { DocumentTemplate } from "./DocumentTemplate";
import type { PdfData } from "./data";

// Pas de césure automatique des mots (désignations techniques, références)
Font.registerHyphenationCallback((word) => [word]);

/** Produit le PDF d'un document. Pour brancher un autre gabarit, remplacer DocumentTemplate ici. */
export async function renderDocumentPdf(data: PdfData): Promise<Buffer> {
  return renderToBuffer(<DocumentTemplate data={data} />);
}
