type Props = {
  code: string;
  label: string;
  title: React.ReactNode;
  id?: string;
  aside?: React.ReactNode;
};

/** Section header: a code-comment index, a rule that draws in, and the title. */
export function SectionHeading({ code, label, title, id, aside }: Props) {
  return (
    <div data-reveal>
      <div className="flex items-center gap-3">
        <span className="label text-accent">{`// ${code}`}</span>
        <span className="label">{label}</span>
        <span aria-hidden="true" className="rule-draw h-px flex-1 bg-line" />
      </div>
      <div className="mt-6 grid gap-x-10 gap-y-4 md:grid-cols-12 md:items-end">
        <h2 id={id} className="display text-[clamp(2.4rem,5.2vw,4.4rem)] md:col-span-7">
          {title}
        </h2>
        {aside ? <div className="text-[1.05rem] leading-relaxed text-fg-2 md:col-span-5 md:pb-1">{aside}</div> : null}
      </div>
    </div>
  );
}
