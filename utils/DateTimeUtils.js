const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * DateTimeUtils.js
 * Provides consistent IST (Asia/Kolkata) date and execution Run ID formatting
 * shared across sequential, cross-browser, and parallel executions.
 */
class DateTimeUtils {
  /**
   * Extracts numeric date/time components in IST (Asia/Kolkata).
   */
  static getIstParts(date = new Date()) {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });

    const parts = {};
    for (const part of formatter.formatToParts(date)) {
      if (part.type !== 'literal') {
        parts[part.type] = part.value;
      }
    }

    return {
      day: parts.day,
      monthIndex: Number(parts.month) - 1,
      year: parts.year,
      hour: parts.hour,
      minute: parts.minute,
      second: parts.second,
      millisecond: String(date.getMilliseconds()).padStart(3, '0'),
    };
  }

  /**
   * Formats date as "DD MMM YYYY" in IST (e.g., "16 Dec 2026").
   */
  static formatIstDateFolder(date = new Date()) {
    const p = DateTimeUtils.getIstParts(date);
    return `${p.day} ${MONTHS[p.monthIndex]} ${p.year}`;
  }

  /**
   * Formats Run ID as "Run_HH-mm-ss-SSS" in IST (e.g., "Run_11-30-45-125").
   */
  static formatIstRunId(date = new Date()) {
    const p = DateTimeUtils.getIstParts(date);
    return `Run_${p.hour}-${p.minute}-${p.second}-${p.millisecond}`;
  }

  /**
   * Formats time as "HH-mm-ss" in IST for readable log/report timestamps.
   */
  static formatIstTime(date = new Date()) {
    const p = DateTimeUtils.getIstParts(date);
    return `${p.hour}-${p.minute}-${p.second}`;
  }

  /**
   * Formats filename-safe IST date+time timestamp (e.g., "16-Dec-2026_12-45-30").
   */
  static formatIstFileTimestamp(date = new Date()) {
    const p = DateTimeUtils.getIstParts(date);
    return `${p.day}-${MONTHS[p.monthIndex]}-${p.year}_${p.hour}-${p.minute}-${p.second}`;
  }

  /**
   * Formats full ISO-like IST timestamp string for report metadata.
   */
  static formatIstDisplayTimestamp(date = new Date()) {
    const p = DateTimeUtils.getIstParts(date);
    return `${p.day} ${MONTHS[p.monthIndex]} ${p.year} ${p.hour}:${p.minute}:${p.second}.${p.millisecond} IST`;
  }
}

module.exports = DateTimeUtils;
