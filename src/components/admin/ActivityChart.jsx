// Grouped bars: uploads and downloads per day. Hover or tab onto a day to read the numbers.
import { useState } from 'react';

const SERIES = [['uploads', 'Uploads'], ['downloads', 'Downloads']];
const label = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString([], { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function ActivityChart({ days }) {
  const [hover, setHover] = useState(null);
  const top = Math.max(4, ...days.flatMap((d) => [d.uploads, d.downloads]));

  return (
    <div className="chart">
      <div className="legend">
        {SERIES.map(([key, name]) => <span key={key}><i className={key} /> {name}</span>)}
        <span className="muted readout" aria-live="polite">
          {hover ? `${label(hover.day)}: ${hover.uploads} uploads, ${hover.downloads} downloads` : 'Last 14 days (UTC)'}
        </span>
      </div>
      <div className="plot">
        <span className="scale muted">{top}</span>
        {days.map((day, i) => (
          <button type="button" key={day.day} className="day" onMouseEnter={() => setHover(day)} onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(day)} onBlur={() => setHover(null)}
            aria-label={`${label(day.day)}: ${day.uploads} uploads, ${day.downloads} downloads`}>
            <span className="bars">
              {SERIES.map(([key]) => <span key={key} className={key} style={{ height: `${(day[key] / top) * 100}%` }} />)}
            </span>
            <small className="muted">{i % 2 ? '' : label(day.day)}</small>
          </button>
        ))}
      </div>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th>Day</th><th>Uploads</th><th>Downloads</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.day}><td>{label(d.day)}</td><td>{d.uploads}</td><td>{d.downloads}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}
