import Link from 'next/link';
import { Bus, Car, Footprints, Motorbike, Plane, Ship, TrainFront } from 'lucide-react';
import type { TripLeg } from '@/data/travel';
import { formatArrival, formatVisit } from '@/lib/format';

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
 * with a pin where each trip or visit falls.
 */
export function TimeScale({
  pins,
  ticks = 9,
}: {
  pins: Pin[];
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
      className="far-scale"
      role="img"
      aria-label={`Time scale from ${first} to ${last - 1}: ${pins.map((pin) => formatVisit(pin.month)).join(', ')}`}
    >
      <div className="far-scale__pins">
        {pins.map((pin, i) => (
          <span
            key={`${pin.month}-${i}`}
            className="far-scale__pin"
            data-draft={pin.draft || undefined}
            style={{ left: at(pin.month), ['--weight' as string]: Math.min(4, pin.weight) }}
          />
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

type Transport = NonNullable<TripLeg['transport']>;

const ICONS = {
  flight: Plane,
  train: TrainFront,
  bus: Bus,
  car: Car,
  motorbike: Motorbike,
  ferry: Ship,
  walk: Footprints,
};

/** How a place was reached, as a small line icon in the ticket's ink. */
export function TransportIcon({ transport }: { transport: Transport }) {
  const Icon = ICONS[transport];
  return (
    <Icon
      className="far-transport"
      role="img"
      aria-label={formatArrival(transport)!}
      strokeWidth={1.5}
    />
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
  /** One more small line for the stub, e.g. the aircraft type. */
  stubNote?: string;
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
export function Ticket({ label, from, code, draft, stubNote, children }: TicketProps) {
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
          {stubNote && <span>{stubNote}</span>}
          <Barcode text={`${code}${from}${label}`} />
        </div>
      </div>
    </li>
  );
}

/**
 * Label/value rows on a ticket. Rows without a value are left out, never filled in. A row
 * flagged `draft` comes from a trip the content marks `confirmed: false` and says so.
 */
export function TicketFacts({
  rows,
}: {
  rows: [label: string, value: React.ReactNode, draft?: boolean][];
}) {
  const known = rows.filter(([, value]) => value);
  if (!known.length) return null;
  return (
    <dl className="far-ticket__facts">
      {known.map(([label, value, draft]) => (
        <div key={label}>
          <dt className="atlas-mono">
            {label}
            {draft && <span className="far-ticket__badge">Unconfirmed</span>}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface RouteEnd {
  /** Three-letter code, e.g. "KNU". */
  code: string;
  name: string;
}

/**
 * The line a boarding pass leads with: where from, how, where to ("KNU - plane - BKK", with the
 * city names under the codes). Render it only when the trip records both the origin and the
 * transport.
 */
export function TicketRoute({
  from,
  to,
  transport,
}: {
  from: RouteEnd;
  to: RouteEnd;
  transport: Transport;
}) {
  return (
    <p className="far-ticket__route">
      {[from, to].flatMap((end, i) => [
        i === 1 && (
          <span key="via" className="far-ticket__via">
            <TransportIcon transport={transport} />
          </span>
        ),
        <span key={i} className="far-ticket__end">
          <b>{end.code}</b>
          <small>{end.name}</small>
        </span>,
      ])}
    </p>
  );
}

/**
 * The stops of a trip in order, each a link. Between two stops sits the icon of how the later
 * one was reached, or a plain arrow when the trip does not record it.
 */
export function TicketStops({
  stops,
}: {
  stops: { name: string; href: string; transport?: Transport }[];
}) {
  return (
    <p className="far-ticket__stops">
      {stops.map((stop, i) => (
        <span key={`${stop.href} ${i}`} className="far-ticket__hop">
          {i > 0 &&
            (stop.transport ? (
              <TransportIcon transport={stop.transport} />
            ) : (
              <span aria-hidden="true">→</span>
            ))}
          <Link href={stop.href}>{stop.name}</Link>
        </span>
      ))}
    </p>
  );
}
