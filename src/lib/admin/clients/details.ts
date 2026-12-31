import { joinList } from "@/lib/admin/contracts/format";
import { formatDate, formatInstantDate } from "@/lib/admin/driver-compliance/format";
import type { ChipTone } from "@/lib/admin/driver-compliance/tone";
import { interpolate, plural, t } from "@/lib/l10n";

import { firstName, formatCity } from "./row";
import {
  type ClientAddress,
  type ClientDependent,
  type ClientDetails,
  type ClientDriver,
  type Gender,
  type MissingField,
  WEEKDAYS,
} from "./types";

const page = t("admin").clients.page;

export function clientSubtitle(client: Pick<ClientDetails, "createdAt" | "address">): string {
  const since = interpolate(page.since, { date: formatInstantDate(client.createdAt) });
  const city = formatCity(client.address?.cityName ?? null, client.address?.stateUf ?? null);
  return city ? `${since} · ${city}` : since;
}

export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

export function formatBirthDate(birthDate: string, today: string): string {
  const age = ageOn(birthDate, today);
  const text = age < 1 ? page.newborn : plural(page.age, age);
  return `${formatDate(birthDate)} · ${text}`;
}

export function genderLabel(gender: Gender | null): string | null {
  return gender && page.genders[gender];
}

function formatZipCode(zipCode: string | null): string | null {
  const digits = (zipCode ?? "").replace(/\D/g, "");
  return digits.length === 8 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : zipCode;
}

export function addressLines(address: ClientAddress): string[] {
  const street = [address.street, address.number, address.complement].filter(Boolean).join(", ");
  const place = [address.neighborhood, address.cityName, address.stateUf].filter(Boolean).join(", ");
  return [street, [place, formatZipCode(address.zipCode)].filter(Boolean).join(" · ")].filter(Boolean);
}

export function schoolAddress(address: ClientAddress | null): string | null {
  if (!address) return null;
  const street = [address.street, address.number].filter(Boolean).join(", ");
  const place = [address.neighborhood ?? address.cityName, address.stateUf].filter(Boolean).join(", ");
  return [street, place].filter(Boolean).join(" · ") || null;
}

export function isClientMissing(client: ClientDetails, field: MissingField): boolean {
  return client.missing.some((item) => item.subject === "CLIENT" && item.field === field);
}

export function isDependentMissing(client: ClientDetails, dependentToken: string, field: MissingField): boolean {
  return client.missing.some((item) => item.dependentToken === dependentToken && item.field === field);
}

function listFields(fields: readonly string[]): string {
  return fields.some((field) => field.includes(` ${page.missing.and} `)) ? fields.join(", ") : joinList(fields);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type MissingNotice = { title: string; body: string };

export function missingNotice(client: ClientDetails): MissingNotice | null {
  const ofClient = client.missing.filter((item) => item.subject === "CLIENT").map((item) => page.missing.fields[item.field]);
  const noDependents = client.dependents.length === 0;
  const count = client.missing.length + (noDependents ? 1 : 0);
  if (count === 0) return null;

  const title = plural(page.missing.title, count);
  if (noDependents) {
    return { title, body: `${capitalize(listFields([...ofClient, page.missing.dependent]))}. ${page.missing.hint}` };
  }

  const people = [
    { name: client.name, fields: ofClient },
    ...client.dependents.map((dependent) => ({
      name: dependent.name,
      fields: client.missing
        .filter((item) => item.dependentToken === dependent.token)
        .map((item) => page.missing.fields[item.field]),
    })),
  ].filter(({ fields }) => fields.length > 0);
  const sentences = people.map(({ name, fields }) => `${firstName(name)}: ${listFields(fields)}.`);
  return { title, body: [...sentences, page.missing.hint].join(" ") };
}

export type SchoolWeekDay = { weekday: string; shift: string | null };

export function schoolWeek(schoolDays: ClientDependent["schoolDays"]): SchoolWeekDay[] {
  return WEEKDAYS.map((weekday) => {
    const day = schoolDays.find((current) => current.weekday === weekday);
    return { weekday: page.weekdays[weekday], shift: day ? page.shifts[day.schoolShift] : null };
  });
}

export function driverOrigin(driver: Pick<ClientDriver, "origin" | "createdAt">): string {
  return interpolate(page.drivers.origin[driver.origin], { date: formatInstantDate(driver.createdAt) });
}

const DRIVER_TONES: Record<ClientDriver["status"], ChipTone> = {
  PENDING: "brand",
  ACTIVE: "success",
  INACTIVE: "neutral",
  BLOCKED: "danger",
};

export function driverStatus(driver: Pick<ClientDriver, "status" | "blockedAt">): { label: string; tone: ChipTone } {
  const tone = DRIVER_TONES[driver.status];
  if (driver.status === "BLOCKED" && driver.blockedAt) {
    return { label: interpolate(page.drivers.blockedOn, { date: formatInstantDate(driver.blockedAt) }), tone };
  }
  return { label: page.drivers.status[driver.status], tone };
}
