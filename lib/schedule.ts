/**
 * Horario semanal — persistido en Settings (Supabase).
 */

import { prisma } from "@/lib/prisma";
import {
  ALL_MENU_IDS,
  dayOfWeekFromDateKey,
  defaultWeeklySchedule,
  getEnabledMenuIds,
  type DaySchedule,
} from "@/lib/schedule-types";

export type { DaySchedule, ScheduleSlot } from "@/lib/schedule-types";
export {
  DAY_NAMES,
  ALL_MENU_IDS,
  defaultWeeklySchedule,
  getDaySchedule,
  getOpenDayNumbers,
  getActiveSlotsForDay,
  getEnabledMenuIds,
  dayOfWeekFromDateKey,
} from "@/lib/schedule-types";

export async function getWeeklySchedule(): Promise<DaySchedule[]> {
  try {
    const setting = await prisma.settings.findUnique({
      where: { key: "weekly_schedule" },
    });

    if (!setting?.value) return defaultWeeklySchedule();

    const parsed = JSON.parse(setting.value) as DaySchedule[];
    if (!Array.isArray(parsed) || parsed.length !== 7) return defaultWeeklySchedule();

    // Garantizar que maxPeople nunca supere 4, aunque el valor guardado sea mayor
    return parsed.map((day) => ({
      ...day,
      slots: day.slots.map((s) => ({
        ...s,
        maxPeople: Math.min(4, s.maxPeople || 4),
      })),
    }));
  } catch {
    return defaultWeeklySchedule();
  }
}

export async function saveWeeklySchedule(schedule: DaySchedule[]): Promise<DaySchedule[]> {
  const normalized = schedule.map((day) => ({
    ...day,
    ...(Array.isArray(day.menus)
      ? { menus: ALL_MENU_IDS.filter((id) => day.menus!.includes(id)) }
      : {}),
    slots: day.slots
      .map((s) => ({
        ...s,
        time: s.time.trim(),
        maxPeople: Math.max(1, Math.min(4, s.maxPeople || 4)),
      }))
      .filter((s) => /^\d{2}:\d{2}$/.test(s.time))
      .sort((a, b) => a.time.localeCompare(b.time)),
  }));

  await prisma.settings.upsert({
    where: { key: "weekly_schedule" },
    update: { value: JSON.stringify(normalized) },
    create: {
      key: "weekly_schedule",
      value: JSON.stringify(normalized),
      description: "Horario semanal de franjas horarias para reservas",
    },
  });

  return normalized;
}

/** Menús que se pueden reservar en una fecha concreta (YYYY-MM-DD). */
export async function getEnabledMenuIdsForDate(dateKey: string): Promise<string[]> {
  const schedule = await getWeeklySchedule();
  return getEnabledMenuIds(schedule, dayOfWeekFromDateKey(dateKey));
}
