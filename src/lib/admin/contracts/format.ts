import { dateInSaoPaulo, daysBetween, formatDate, todayInSaoPaulo } from "@/lib/admin/driver-compliance/format";
import { interpolate, t } from "@/lib/l10n";

import type { Contract, ContractItem, IsoDateTime, OperationShift, RouteLeg, ScheduleSlot, Weekday } from "./types";

const messages = t("admin").contracts;
const { time, terms, schedule } = messages;

const TIME_ZONE = "America/Sao_Paulo";
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const wholeMoney = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const dayMonth = new Intl.DateTimeFormat("pt-BR", { timeZone: TIME_ZONE, day: "2-digit", month: "2-digit" });
const dayMonthYear = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const hourMinute = new Intl.DateTimeFormat("pt-BR", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });

const WEEKDAYS: readonly Weekday[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];
const LEGS: readonly RouteLeg[] = ["OUTBOUND", "RETURN"];
const SHIFTS: readonly OperationShift[] = ["MORNING", "AFTERNOON", "NIGHT"];

/** "a", "a e b", "a, b e c". */
export function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${messages.and} ${items[items.length - 1]}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Sempre com centavos: "R$ 3.600,00". */
export function formatMoney(value: number): string {
  return money.format(value);
}

/** Sem centavos quando o valor é inteiro: "R$ 3.600", "R$ 3.612,50" (a lista). */
export function formatShortMoney(value: number): string {
  return Number.isInteger(value) ? wholeMoney.format(value) : money.format(value);
}

type Installments = Pick<Contract, "installments" | "installmentAmount" | "lastInstallmentAmount">;

/** "12x de R$ 300,00", ou "11x de R$ 300,00 + 1x de R$ 290,00" quando a última é diferente. */
export function formatInstallments(contract: Installments): string {
  const { installments, installmentAmount, lastInstallmentAmount } = contract;
  if (installments > 1 && lastInstallmentAmount !== installmentAmount) {
    return interpolate(terms.installmentsWithLast, {
      count: installments - 1,
      amount: formatMoney(installmentAmount),
      last: formatMoney(lastInstallmentAmount),
    });
  }
  return interpolate(terms.installments, { count: installments, amount: formatMoney(installmentAmount) });
}

/** "12x de R$ 300", na lista. */
export function formatShortInstallments(contract: Installments): string {
  return interpolate(terms.installments, {
    count: contract.installments,
    amount: formatShortMoney(contract.installmentAmount),
  });
}

export function formatDueDay(dueDay: number): string {
  return interpolate(terms.dueDay, { day: dueDay });
}

export function formatPeriod(contract: Pick<Contract, "startsOn" | "endsOn">): string {
  return interpolate(terms.period, { from: formatDate(contract.startsOn), to: formatDate(contract.endsOn) });
}

/** Os 8 primeiros caracteres do token, o nº curto da lista. */
export function shortContractNumber(token: string): string {
  return token.slice(0, 8);
}

/** "agora", "há 12 min", "há 5 h", "ontem" ou "há 3 dias" (dias do calendário de São Paulo). */
export function formatRelativeUpdate(instant: IsoDateTime, now: Date): string {
  const elapsed = now.getTime() - new Date(instant).getTime();
  if (elapsed < MINUTE_MS) return time.now;
  if (elapsed < HOUR_MS) return interpolate(time.minutesAgo, { count: Math.floor(elapsed / MINUTE_MS) });
  if (elapsed < 24 * HOUR_MS) return interpolate(time.hoursAgo, { count: Math.floor(elapsed / HOUR_MS) });
  const days = Math.max(1, daysBetween(dateInSaoPaulo(instant), todayInSaoPaulo(now)));
  if (days === 1) return time.yesterday;
  return interpolate(time.daysAgo, { count: days });
}

/** "02/12 às 14:31", com o ano quando o evento é de outro ano. */
export function formatEventDateTime(instant: IsoDateTime, now: Date): string {
  const date = new Date(instant);
  const sameYear = dateInSaoPaulo(instant).slice(0, 4) === todayInSaoPaulo(now).slice(0, 4);
  return interpolate(time.at, {
    date: (sameYear ? dayMonth : dayMonthYear).format(date),
    time: hourMinute.format(date),
  });
}

/** "faltam 23 h", "falta 1 h", "falta menos de 1 h" ou "prazo vencido". */
export function formatTimeLeft(deadline: IsoDateTime, now: Date): string {
  const left = new Date(deadline).getTime() - now.getTime();
  if (left <= 0) return time.deadlinePassed;
  const hours = Math.floor(left / HOUR_MS);
  if (hours === 0) return time.lessThanOneHourLeft;
  if (hours === 1) return time.oneHourLeft;
  return interpolate(time.hoursLeft, { count: hours });
}

/** "{rua}, {número}, {complemento} · {bairro}, {cidade}"; uma parte vazia sai com o separador. */
export function formatPickupAddress(item: ContractItem): string {
  const street = [item.pickupStreet, item.pickupNumber, item.pickupComplement].filter(Boolean).join(", ");
  const place = [item.pickupNeighborhood, item.pickupCityName].filter(Boolean).join(", ");
  return [street, place].filter(Boolean).join(" · ");
}

/** Os dias, de segunda a domingo: 3 ou mais seguidos viram faixa ("Seg a sex"), o resto lista. */
export function formatWeekdays(weekdays: Iterable<Weekday>): string {
  const present = new Set(weekdays);
  const runs: Weekday[][] = [];
  for (const day of WEEKDAYS) {
    if (!present.has(day)) continue;
    const last = runs[runs.length - 1];
    const previous = WEEKDAYS[WEEKDAYS.indexOf(day) - 1];
    if (last && last[last.length - 1] === previous) last.push(day);
    else runs.push([day]);
  }
  const parts = runs.flatMap((run) =>
    run.length >= 3
      ? [interpolate(schedule.range, { from: schedule.weekdays[run[0]], to: schedule.weekdays[run[run.length - 1]] })]
      : run.map((day) => schedule.weekdays[day]),
  );
  return capitalize(joinList(parts));
}

function hourOf(pickupTime: string): string {
  return pickupTime.slice(0, 5);
}

/** "Seg a sex · ida 06:40 · volta 12:30"; horas diferentes no mesmo trecho com " / ". */
export function formatSchedule(slots: readonly ScheduleSlot[]): string {
  if (slots.length === 0) return "";
  const parts = [formatWeekdays(slots.map((slot) => slot.weekday))];
  for (const leg of LEGS) {
    const hours = [...new Set(slots.filter((slot) => slot.leg === leg).map((slot) => hourOf(slot.pickupTime)))].sort();
    if (hours.length > 0) parts.push(interpolate(schedule.legs[leg], { times: hours.join(" / ") }));
  }
  return parts.join(" · ");
}

/** "Colégio Delta · manhã" ou "Colégio Delta · manhã e tarde". */
export function formatSchoolAndShifts(item: ContractItem): string {
  const used = new Set(item.slots.map((slot) => slot.shift));
  const shifts = SHIFTS.filter((shift) => used.has(shift)).map((shift) => schedule.shifts[shift]);
  return shifts.length > 0 ? `${item.schoolName} · ${joinList(shifts)}` : item.schoolName;
}
