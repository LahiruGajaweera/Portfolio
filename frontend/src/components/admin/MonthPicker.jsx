import { MONTHS } from '../../utils/experience';
import { inputClass, labelClass } from './formStyles';

const LAST_YEAR = new Date().getFullYear() + 1;
const YEARS = Array.from({ length: 60 }, (_, i) => String(LAST_YEAR - i));

/**
 * Picks a month and a year. The value is "YYYY-MM"; a part that is not chosen yet is empty, as in "2025-".
 */
export default function MonthPicker({ label, value, onChange }) {
  const [year = '', month = ''] = value.split('-');
  const years = year && !YEARS.includes(year) ? [...YEARS, year] : YEARS;

  return (
    <div>
      <span className={labelClass}>
        {label} <span className="text-red">*</span>
      </span>
      <div className="grid grid-cols-2 gap-2">
        <select
          required
          aria-label={`${label} month`}
          value={month}
          onChange={(e) => onChange(`${year}-${e.target.value}`)}
          className={inputClass}
        >
          <option value="">Month</option>
          {MONTHS.map((name, i) => (
            <option key={name} value={String(i + 1).padStart(2, '0')}>
              {name}
            </option>
          ))}
        </select>
        <select
          required
          aria-label={`${label} year`}
          value={year}
          onChange={(e) => onChange(`${e.target.value}-${month}`)}
          className={inputClass}
        >
          <option value="">Year</option>
          {years.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
