// localStorage-based data storage — no backend needed
import { useCallback, useEffect, useState } from "react";

const LS_METER_KEY = "meter_readings";
const LS_BOPPING_KEY = "bopping_reports";

export interface MeterReading {
  id: bigint;
  date: string;
  voltageR: number;
  voltageY: number;
  voltageB: number;
  ampR: number;
  ampY: number;
  ampB: number;
  powerFactor: number;
  ltOpen: number;
  ltClose: number;
  htOpen: number;
  htClose: number;
}

export interface BoppingReport {
  id: bigint;
  date: string;
  itemName: string;
  quantityUsed: number;
  remark: string;
  reportSubmittedBy: string;
}

export type MeterReadingId = bigint;
export type BoppingReportId = bigint;

export interface AddMeterReadingInput {
  date: string;
  voltageR: number;
  voltageY: number;
  voltageB: number;
  ampR: number;
  ampY: number;
  ampB: number;
  powerFactor: number;
  ltOpen: number;
  ltClose: number;
  htOpen: number;
  htClose: number;
}

export interface AddBoppingReportInput {
  date: string;
  itemName: string;
  quantityUsed: number;
  remark: string;
  reportSubmittedBy: string;
}

// ── Storage helpers ──────────────────────────────────────────────────────────

function getMeterReadings(): MeterReading[] {
  try {
    const raw = localStorage.getItem(LS_METER_KEY);
    if (!raw) return [];
    return JSON.parse(raw).map((r: any) => ({ ...r, id: BigInt(r.id) }));
  } catch {
    return [];
  }
}

function saveMeterReadings(records: MeterReading[]) {
  localStorage.setItem(
    LS_METER_KEY,
    JSON.stringify(records.map((r) => ({ ...r, id: r.id.toString() }))),
  );
}

function getBoppingReports(): BoppingReport[] {
  try {
    const raw = localStorage.getItem(LS_BOPPING_KEY);
    if (!raw) return [];
    return JSON.parse(raw).map((r: any) => ({ ...r, id: BigInt(r.id) }));
  } catch {
    return [];
  }
}

function saveBoppingReports(records: BoppingReport[]) {
  localStorage.setItem(
    LS_BOPPING_KEY,
    JSON.stringify(records.map((r) => ({ ...r, id: r.id.toString() }))),
  );
}

function nextId(records: { id: bigint }[]): bigint {
  if (!records.length) return BigInt(1);
  return (
    records.reduce((max, r) => (r.id > max ? r.id : max), BigInt(0)) + BigInt(1)
  );
}

// ── Shared event bus so all hooks stay in sync ───────────────────────────────
const meterListeners = new Set<() => void>();
const boppingListeners = new Set<() => void>();

function notifyMeter() {
  for (const fn of meterListeners) fn();
}
function notifyBopping() {
  for (const fn of boppingListeners) fn();
}

// ── Meter Reading hooks ──────────────────────────────────────────────────────

export function useGetAllMeterReadings() {
  const [data, setData] = useState<MeterReading[]>(() => getMeterReadings());

  useEffect(() => {
    const refresh = () => setData(getMeterReadings());
    meterListeners.add(refresh);
    return () => {
      meterListeners.delete(refresh);
    };
  }, []);

  return { data, isLoading: false };
}

export function useAddMeterReading() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (input: AddMeterReadingInput) => {
    setIsPending(true);
    try {
      const records = getMeterReadings();
      const newRecord: MeterReading = { id: nextId(records), ...input };
      saveMeterReadings([...records, newRecord]);
      notifyMeter();
      return newRecord;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

export function useUpdateMeterReading() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(
    async (input: AddMeterReadingInput & { id: MeterReadingId }) => {
      setIsPending(true);
      try {
        const records = getMeterReadings().map((r) =>
          r.id === input.id ? { ...input } : r,
        );
        saveMeterReadings(records);
        notifyMeter();
      } finally {
        setIsPending(false);
      }
    },
    [],
  );

  return { mutateAsync, isPending };
}

export function useDeleteMeterReading() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (id: MeterReadingId) => {
    setIsPending(true);
    try {
      saveMeterReadings(getMeterReadings().filter((r) => r.id !== id));
      notifyMeter();
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

// ── Bopping Report hooks ─────────────────────────────────────────────────────

export function useGetAllBoppingReports() {
  const [data, setData] = useState<BoppingReport[]>(() => getBoppingReports());

  useEffect(() => {
    const refresh = () => setData(getBoppingReports());
    boppingListeners.add(refresh);
    return () => {
      boppingListeners.delete(refresh);
    };
  }, []);

  return { data, isLoading: false };
}

export function useAddBoppingReport() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (input: AddBoppingReportInput) => {
    setIsPending(true);
    try {
      const records = getBoppingReports();
      const newRecord: BoppingReport = { id: nextId(records), ...input };
      saveBoppingReports([...records, newRecord]);
      notifyBopping();
      return newRecord;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}

export function useUpdateBoppingReport() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(
    async (input: AddBoppingReportInput & { id: BoppingReportId }) => {
      setIsPending(true);
      try {
        const records = getBoppingReports().map((r) =>
          r.id === input.id ? { ...input } : r,
        );
        saveBoppingReports(records);
        notifyBopping();
      } finally {
        setIsPending(false);
      }
    },
    [],
  );

  return { mutateAsync, isPending };
}

export function useDeleteBoppingReport() {
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = useCallback(async (id: BoppingReportId) => {
    setIsPending(true);
    try {
      saveBoppingReports(getBoppingReports().filter((r) => r.id !== id));
      notifyBopping();
    } finally {
      setIsPending(false);
    }
  }, []);

  return { mutateAsync, isPending };
}
