import { formatDate } from "@/lib/date";

type Story = { key: string; date?: string; text: React.ReactNode };

/** News in the order it happened, newest first, with the dates down the side. A plain list on paper. */
export function Timeline({ stories }: { stories: Story[] }) {
  const newestFirst = [...stories].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  return (
    <ol className="timeline">
      {newestFirst.map(({ key, date, text }) => (
        <li key={key}>
          {date ? <time dateTime={date}>{formatDate(new Date(date), "short")}</time> : null}
          <div>{text}</div>
        </li>
      ))}
    </ol>
  );
}
