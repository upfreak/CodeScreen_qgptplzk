import { fetchAllPages } from "./api-client";

const ACTIVE_STATUS = 0;
const TOP_N = 3;

interface WorkplaceDTO {
  id: number;
  name: string;
  status: number;
  location: string;
}

interface ShiftDTO {
  id: number;
  workplaceId: number;
  workerId: number | null;
  cancelledAt: string | null;
  endAt: string;
}

async function main(): Promise<void> {
  const [workplaces, shifts] = await Promise.all([
    fetchAllPages<WorkplaceDTO>("/workplaces"),
    fetchAllPages<ShiftDTO>("/shifts"),
  ]);

  const activeWorkplaces = workplaces.filter((w) => w.status === ACTIVE_STATUS);
  const activeWorkplaceIds = new Set(activeWorkplaces.map((w) => w.id));
  const now = new Date();

  // A shift is "completed" when a worker was assigned, the work was not
  // cancelled, and the shift's end time has passed.
  const completedCountByWorkplace = shifts
    .filter(
      (s) =>
        s.workerId !== null &&
        s.cancelledAt === null &&
        new Date(s.endAt) < now &&
        activeWorkplaceIds.has(s.workplaceId),
    )
    .reduce<Record<number, number>>((acc, s) => {
      acc[s.workplaceId] = (acc[s.workplaceId] ?? 0) + 1;
      return acc;
    }, {});

  const top = activeWorkplaces
    .map((w) => ({ name: w.name, shifts: completedCountByWorkplace[w.id] ?? 0 }))
    .sort((a, b) => b.shifts - a.shifts)
    .slice(0, TOP_N);

  process.stdout.write(JSON.stringify(top, null, 2) + "\n");
}

main().catch((err) => {
  process.stderr.write(String(err) + "\n");
  process.exit(1);
});
