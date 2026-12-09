import { MasterDataRecord } from '../domain/master-data';

const firstDemoTagNumber = 102012452388984983630001n;
const lastDemoTagNumber = 999999999999999999999999n;

export function nextDemoTagNumber(
  records: readonly MasterDataRecord[],
  lastIssued?: string,
): string {
  let greatest = firstDemoTagNumber - 1n;
  for (const value of [lastIssued, ...records.map((record) => record.fields['tagId'])]) {
    if (value === undefined) continue;
    if (typeof value !== 'string' || !/^\d{24}$/.test(value)) {
      throw new Error('Invalid demo tag number; expected 24 digits.');
    }
    const number = BigInt(value);
    if (number > greatest) greatest = number;
  }
  if (greatest >= lastDemoTagNumber) {
    throw new Error('No more 24-digit demo tag numbers are available.');
  }
  return String(greatest + 1n).padStart(24, '0');
}

export function seededDemoTagNumber(sequence: number): string {
  return String(firstDemoTagNumber + BigInt(sequence - 1));
}
