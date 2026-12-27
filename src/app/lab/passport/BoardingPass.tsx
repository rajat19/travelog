import type { City } from '@/data/travel';

/** Real IATA codes where the city has an airport; anything else gets its first three letters. */
// prettier-ignore
const IATA: Record<string, string> = {
  bangkok: 'BKK', 'chiang-rai': 'CEI', 'chiang-mai': 'CNX', phuket: 'HKT', pattaya: 'UTP',
  singapore: 'SIN', 'kuala-lumpur': 'KUL', langkawi: 'LGK', bali: 'DPS', taipei: 'TPE',
  sydney: 'SYD', melbourne: 'MEL', 'da-nang': 'DAD', 'ho-chi-minh': 'SGN', hanoi: 'HAN',
  haiphong: 'HPH', tokyo: 'HND', osaka: 'KIX', austin: 'AUS', 'los-angeles': 'LAX',
  delhi: 'DEL', cochi: 'COK', shimla: 'SLV', manali: 'KUU', jaipur: 'JAI', lucknow: 'LKO',
  kanpur: 'KNU', chandigarh: 'IXC', mumbai: 'BOM', hyderabad: 'HYD', pondicherry: 'PNY',
  bangalore: 'BLR', almaty: 'ALA',
};

export const airportCode = (city: City) =>
  IATA[city.slug] ??
  city.name
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();

interface BoardingPassProps {
  /** Previous stop in the order of travel. */
  from?: City;
  to: City;
  /** Label/value pairs printed along the bottom of the pass. */
  fields: [string, string][];
  /** Flight-number style reference, e.g. "TL 0226". */
  flight: string;
  /** Small lines on the tear-off stub. */
  stub: string[];
  /** Optional photo panel on the left (the shared-element source on the homepage). */
  photo?: React.ReactNode;
  className?: string;
}

/** Deterministic barcode: bar widths derived from the text, so each pass has its own. */
function Barcode({ text }: { text: string }) {
  const bars = Array.from(
    text.repeat(4).slice(0, 34),
    (ch, i) => 1 + ((ch.charCodeAt(0) + i * 7) % 4)
  );
  return (
    <span className="pp-barcode" aria-hidden="true">
      {bars.map((w, i) => (
        <i key={i} style={{ width: `${w}px` }} />
      ))}
    </span>
  );
}

export function BoardingPass({
  from,
  to,
  fields,
  flight,
  stub,
  photo,
  className,
}: BoardingPassProps) {
  const code = airportCode(to);
  return (
    <span className={`pp-pass-wrap ${className ?? ''}`}>
      <span className="pp-pass pp-paper">
        <span className="pp-pass__main">
          <span className="pp-pass__head">
            <span>Travelog Air</span>
            <span>Boarding pass · {flight}</span>
          </span>
          <span className="pp-pass__body">
            {photo}
            <span className="pp-pass__route">
              <span>
                <small>From</small>
                <b>{from ? airportCode(from) : '···'}</b>
                <span>{from?.name ?? 'Home'}</span>
              </span>
              <span className="pp-pass__plane" aria-hidden="true">
                ✈
              </span>
              <span>
                <small>To</small>
                <b className="text-secondary">{code}</b>
                <span>
                  {to.name}, {to.country}
                </span>
              </span>
            </span>
          </span>
          <span className="pp-pass__fields">
            {fields.map(([label, value]) => (
              <span key={label}>
                <small>{label}</small>
                <span>{value}</span>
              </span>
            ))}
          </span>
        </span>
        <span className="pp-pass__stub">
          <b>{code}</b>
          {stub.map((line) => (
            <span key={line}>{line}</span>
          ))}
          <Barcode text={`${code}${flight}${to.slug}`} />
        </span>
      </span>
    </span>
  );
}
