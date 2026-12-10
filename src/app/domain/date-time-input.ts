const pad = (value: number): string => String(value).padStart(2, '0');

// Converts an ISO timestamp to the local "YYYY-MM-DDTHH:mm" value used by datetime-local inputs.
export function toDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) {
    return '';
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Converts a datetime-local input value to an ISO timestamp, or '' when it is empty or invalid.
export function fromDateTimeInput(value: string): string {
  const date = new Date(value);
  return value.trim() !== '' && Number.isFinite(date.getTime()) ? date.toISOString() : '';
}
