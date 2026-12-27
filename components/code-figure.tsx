import type { Figure } from "@/content/projects";

type CodeFigureData = Extract<Figure, { kind: "code" }>;

const TOKEN = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\/.*$)/;

/** Minimal highlighting: comments and string literals only. Zero client JS. */
function renderLine(line: string) {
  const parts = line.split(TOKEN).filter((p) => p !== "");
  if (parts.length === 0) return " ";
  return parts.map((part, i) => {
    if (part.startsWith("//")) return <span key={i} className="tok-c">{part}</span>;
    if (part.startsWith('"') || part.startsWith("'")) return <span key={i} className="tok-s">{part}</span>;
    return part;
  });
}

export function CodeFigure({ figure }: { figure: CodeFigureData }) {
  const lines = figure.code.replace(/^\n/, "").split("\n");
  // Remove the common indentation so excerpts read cleanly.
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)?.[0].length ?? 0));
  const trimmed = lines.map((l) => l.slice(indent));
  const isText = figure.language === "text";
  const fileName = figure.file.split("/").pop();

  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card" data-reveal>
      <div className="flex items-center justify-between gap-4 border-b border-line bg-surface-2 px-3">
        <span className="-mb-px inline-flex items-center gap-2 border-b-2 border-accent-fill bg-surface px-3 py-2.5 font-mono text-[0.76rem] text-fg">
          {fileName}
        </span>
        <span className="label hidden truncate sm:block">{isText ? "structure" : figure.file}</span>
      </div>
      <pre
        className={`code-block py-4 text-fg-2 ${isText ? "pl-5" : ""}`}
        style={{ ["--start" as string]: figure.startLine }}
        tabIndex={0}
        aria-label={`Source excerpt from ${figure.file}`}
      >
        <code>
          {trimmed.map((line, i) =>
            isText ? (
              <span key={i} className="block whitespace-pre pr-5">
                {line || " "}
              </span>
            ) : (
              <span key={i} className="ln">
                {renderLine(line)}
              </span>
            ),
          )}
        </code>
      </pre>
      <figcaption className="border-t border-line px-5 py-3 text-sm text-muted">{figure.caption}</figcaption>
    </figure>
  );
}
