export default function Stars({ n }: { n: number }) {
  return <span className="text-amber-500" aria-label={`${n} star hotel`}>{"★".repeat(n)}<span className="text-slate-300">{"★".repeat(5 - n)}</span></span>;
}
