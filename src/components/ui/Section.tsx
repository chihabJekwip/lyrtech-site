interface HeadProps {
  id?: string;
  title: string;
  intro?: string;
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHead({ id, title, intro, as: Heading = "h2", className = "" }: HeadProps) {
  return (
    <div className={`max-w-3xl ${className}`}>
      <Heading id={id} className="text-title">
        {title}
      </Heading>
      {intro ? <p className={`text-lead mt-6 max-w-2xl text-encre-2`}>{intro}</p> : null}
    </div>
  );
}
