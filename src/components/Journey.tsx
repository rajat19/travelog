import { formatVisit } from '@/lib/format';

interface Pin {
  /** "YYYY-MM" */
  month: string;
  /** How many places that month (sizes the pin). */
  weight: number;
  draft?: boolean;
}

const yearOf = (month: string) => Number(month.slice(0, 4));
const decimal = (month: string) => yearOf(month) + (Number(month.slice(5, 7)) - 1) / 12;

/**
 * Time drawn the way an atlas draws distance: a ruled scale bar, one division per year,
 * with a pin where each trip falls. `labels` names the pins (use it when they are few).
 */
export function TimeScale({
  pins,
  labels = false,
  ticks = 9,
}: {
  pins: Pin[];
  labels?: boolean;
  /** Most year labels that fit under the bar (fewer in the narrow rail). */
  ticks?: number;
}) {
  const first = yearOf(pins[0].month);
  const last = yearOf(pins[pins.length - 1].month) + 1;
  const years = Array.from({ length: last - first }, (_, i) => first + i);
  const at = (month: string) =>
    `${(((decimal(month) + 1 / 24 - first) / (last - first)) * 100).toFixed(2)}%`;
  // Label only the boundary years that leave room: every year when few, sparser when many.
  const every = Math.ceil(years.length / ticks);

  return (
    <div
      className={`far-scale ${labels ? 'far-scale--labelled' : ''}`}
      role="img"
      aria-label={`Time scale from ${first} to ${last - 1}: ${pins.length} ${pins.length === 1 ? 'trip' : 'trips'}, ${pins
        .map((pin) => formatVisit(pin.month))
        .join(', ')}`}
    >
      <div className="far-scale__pins">
        {pins.map((pin, i) => (
          <span
            key={`${pin.month}-${i}`}
            className="far-scale__pin"
            data-draft={pin.draft || undefined}
            data-row={i % 2}
            style={{ left: at(pin.month), ['--weight' as string]: Math.min(4, pin.weight) }}
          >
            {labels && <b className="atlas-mono">{formatVisit(pin.month)}</b>}
          </span>
        ))}
      </div>
      <div className="far-scale__bar">
        {years.map((year) => (
          <span key={year} />
        ))}
      </div>
      <div className="far-scale__years atlas-mono">
        {[...years, last].map((year, i) => (
          <span key={year} style={{ left: `${(i / years.length) * 100}%` }}>
            {i % every === 0 ? year : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

interface TicketProps {
  /** "Trip 02" / "Visit 01" */
  label: string;
  /** Start of the trip or visit, "YYYY-MM" or "YYYY-MM-DD": the ticket prints its month. */
  from: string;
  /** Three-letter code printed on the stub. */
  code: string;
  /** A trip the content marks `confirmed: false`: a dashed edge and an "Unconfirmed" badge. */
  draft?: boolean;
  children: React.ReactNode;
}

/** Deterministic barcode: bar widths derived from the text, so each ticket has its own. */
function Barcode({ text }: { text: string }) {
  const bars = Array.from(
    text.repeat(5).slice(0, 26),
    (ch, i) => 1 + ((ch.charCodeAt(0) + i * 7) % 3)
  );
  return (
    <span className="far-barcode" aria-hidden="true">
      {bars.map((width, i) => (
        <i key={i} style={{ width }} />
      ))}
    </span>
  );
}

/**
 * One trip or visit, printed as a boarding-pass ticket with a tear-off stub.
 */
export function Ticket({ label, from, code, draft, children }: TicketProps) {
  const [mon, year] = formatVisit(from).split(' ');
  return (
    <li className="far-ticket-wrap">
      <div className="far-ticket" data-draft={draft || undefined}>
        <div className="far-ticket__main">
          <p className="far-ticket__head atlas-mono">
            <span>{label}</span>
            {draft && <span className="far-ticket__badge">Unconfirmed</span>}
          </p>
          <p className="far-ticket__date atlas-display">
            {mon} <em>{year}</em>
          </p>
          <div className="far-ticket__body">{children}</div>
        </div>
        <div className="far-ticket__stub atlas-mono">
          <b>{code}</b>
          <span>
            {mon} {year}
          </span>
          <Barcode text={`${code}${from}${label}`} />
        </div>
      </div>
    </li>
  );
}

/** Label/value rows on a ticket. Rows without a value are left out, never filled in. */
export function TicketFacts({ rows }: { rows: [label: string, value: React.ReactNode][] }) {
  const known = rows.filter(([, value]) => value);
  if (!known.length) return null;
  return (
    <dl className="far-ticket__facts">
      {known.map(([label, value]) => (
        <div key={label}>
          <dt className="atlas-mono">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
