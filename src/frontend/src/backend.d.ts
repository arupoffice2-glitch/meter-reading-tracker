import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type MeterReadingId = bigint;
export interface MeterReading {
    id: MeterReadingId;
    htClose: number;
    ltOpen: number;
    ampB: number;
    ampR: number;
    ampY: number;
    date: string;
    htOpen: number;
    voltageB: number;
    voltageR: number;
    voltageY: number;
    ltClose: number;
    powerFactor: number;
}
export interface BoppingReport {
    id: BoppingReportId;
    remark: string;
    date: string;
    reportSubmittedBy: string;
    itemName: string;
    quantityUsed: number;
}
export type BoppingReportId = bigint;
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addBoppingReport(date: string, itemName: string, quantityUsed: number, remark: string, reportSubmittedBy: string): Promise<BoppingReportId>;
    addMeterReading(date: string, voltageR: number, voltageY: number, voltageB: number, ampR: number, ampY: number, ampB: number, powerFactor: number, ltOpen: number, ltClose: number, htOpen: number, htClose: number): Promise<MeterReadingId>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteBoppingReport(id: BoppingReportId): Promise<boolean>;
    deleteMeterReading(id: MeterReadingId): Promise<boolean>;
    getAllBoppingReports(): Promise<Array<BoppingReport>>;
    getAllMeterReadings(): Promise<Array<MeterReading>>;
    getBoppingReport(id: BoppingReportId): Promise<BoppingReport | null>;
    getCallerUserRole(): Promise<UserRole>;
    getMeterReading(id: MeterReadingId): Promise<MeterReading | null>;
    isCallerAdmin(): Promise<boolean>;
    updateBoppingReport(id: BoppingReportId, date: string, itemName: string, quantityUsed: number, remark: string, reportSubmittedBy: string): Promise<boolean>;
    updateMeterReading(id: MeterReadingId, date: string, voltageR: number, voltageY: number, voltageB: number, ampR: number, ampY: number, ampB: number, powerFactor: number, ltOpen: number, ltClose: number, htOpen: number, htClose: number): Promise<boolean>;
}
