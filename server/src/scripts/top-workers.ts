import { fetchAllPages } from "./api-client";

const ACTIVE_STATUS = 0;
const TOP_N = 3;

interface WorkerDTO {
  id: number;
  name: string;
  status: number;
}

interface ShiftDTO {
  id: number;
  workerId: number | null;
  cancelledAt: string | null;
  endAt: string;
}

async function main(): Promise<void> {
  const [workers, shifts] = await Promise.all([
    fetchAllPages<WorkerDTO>("/workers"),
    fetchAllPages<ShiftDTO>("/shifts"),
  ]);

  const activeWorkers = workers.filter((w) => w.status === ACTIVE_STATUS);
  const activeWorkerIds = new Set(activeWorkers.map((w) => w.id));
  const now = new Date();

  // A shift is "completed" when a worker was assigned, the work was not
  // cancelled, and the shift's end time has passed.
  const completedCountByWorker = shifts
    .filter(
      (s) =>
        s.workerId !== null &&
        s.cancelledAt === null &&
        new Date(s.endAt) < now &&
        activeWorkerIds.has(s.workerId!),
    )
    .reduce<Record<number, number>>((acc, s) => {
      acc[s.workerId!] = (acc[s.workerId!] ?? 0) + 1;
      return acc;
    }, {});

  const top = activeWorkers
    .map((w) => ({ name: w.name, shifts: completedCountByWorker[w.id] ?? 0 }))
    .sort((a, b) => b.shifts - a.shifts)
    .slice(0, TOP_N);

  process.stdout.write(JSON.stringify(top, null, 2) + "\n");
}

main().catch((err) => {
  process.stderr.write(String(err) + "\n");
  process.exit(1);
});
