type ApplicationPageHeaderProps = {
  title: string;
  description: string;
};

export function ApplicationPageHeader({
  title,
  description,
}: ApplicationPageHeaderProps) {
  return (
    <header className="min-w-0 border-b border-(--blue) px-4 pt-6 pb-5 md:px-8 md:pt-8 md:pb-6">
      <h1 className="text-3xl md:text-4xl">{title}</h1>
      <p className="mt-2">{description}</p>
    </header>
  );
}
