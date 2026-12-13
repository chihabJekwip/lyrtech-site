import type { Block } from "@/content/types";
import { RichText } from "./RichText";

/** Rendu des blocs de contenu d'une section (paragraphes, listes, tableaux, encadrés, définitions) */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (typeof b === "string")
          return (
            <p key={i}>
              <RichText text={b} />
            </p>
          );
        if ("h3" in b) return <h3 key={i}>{b.h3}</h3>;
        if ("list" in b)
          return (
            <ul key={i}>
              {b.list.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          );
        if ("ol" in b)
          return (
            <ol key={i}>
              {b.ol.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ol>
          );
        if ("note" in b)
          return (
            <p key={i} className="prose-note">
              <RichText text={b.note} />
            </p>
          );
        if ("defs" in b)
          return (
            <dl key={i} className="prose-defs">
              {b.defs.map((d) => (
                <div key={d.term}>
                  <dt>{d.term}</dt>
                  <dd>
                    <RichText text={d.text} />
                  </dd>
                </div>
              ))}
            </dl>
          );
        return (
          <figure key={i} className="prose-figure">
            <figcaption>{b.table.caption}</figcaption>
            <div className="prose-table" role="region" aria-label={b.table.caption} tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {b.table.head.map((h) => (
                      <th key={h} scope="col">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.table.rows.map((row) => (
                    <tr key={row.join("|")}>
                      {row.map((cell, j) =>
                        j === 0 ? (
                          <th key={j} scope="row">
                            <RichText text={cell} />
                          </th>
                        ) : (
                          <td key={j} data-label={b.table.head[j]}>
                            <RichText text={cell} />
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </figure>
        );
      })}
    </>
  );
}
