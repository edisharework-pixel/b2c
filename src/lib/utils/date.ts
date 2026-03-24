import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, subWeeks, subMonths, format } from "date-fns";
import { ko } from "date-fns/locale";

export function getWeekRange(date: Date) {
  return {
    start: startOfWeek(date, { weekStartsOn: 1 }),
    end: endOfWeek(date, { weekStartsOn: 1 }),
  };
}

export function getMonthRange(date: Date) {
  return {
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
}

export function getPreviousWeekRange(date: Date) {
  const prev = subWeeks(date, 1);
  return getWeekRange(prev);
}

export function getPreviousMonthRange(date: Date) {
  const prev = subMonths(date, 1);
  return getMonthRange(prev);
}

export function formatDateKR(date: Date): string {
  return format(date, "yyyy.MM.dd", { locale: ko });
}

export function formatDateRange(start: Date, end: Date): string {
  return `${formatDateKR(start)} ~ ${formatDateKR(end)}`;
}
