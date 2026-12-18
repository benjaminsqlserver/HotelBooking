import { Fragment } from "react";

/** Minimal, safe markdown: paragraphs, "- " bullet lists and **bold**. */
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>);
}

export default function RichText({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={blocks.length} className="my-1 list-disc space-y-1 pl-5">{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>);
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const m = line.match(/^(?:[-*]|\d+\.)\s+(.*)/);
    if (m) { list.push(m[1]); continue; }
    flush();
    if (!line) continue;
    const h = line.match(/^#{1,4}\s+(.*)/);
    blocks.push(h ? <p key={blocks.length} className="mt-2 font-semibold">{inline(h[1])}</p> : <p key={blocks.length} className="my-1">{inline(line)}</p>);
  }
  flush();
  return <div className="text-sm leading-relaxed">{blocks}</div>;
}
