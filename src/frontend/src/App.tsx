import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  type AddBoppingReportInput,
  type AddMeterReadingInput,
  type BoppingReport,
  type BoppingReportId,
  type MeterReading,
  type MeterReadingId,
  useAddBoppingReport,
  useAddMeterReading,
  useDeleteBoppingReport,
  useDeleteMeterReading,
  useGetAllBoppingReports,
  useGetAllMeterReadings,
  useUpdateBoppingReport,
  useUpdateMeterReading,
} from "@/hooks/useQueries";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarRange,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Gauge,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Save,
  Settings,
  Trash2,
  TrendingDown,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

// ── CSV Export utility ────────────────────────────────────────────────────────
function downloadCSV(
  rows: Record<string, string | number>[],
  filename: string,
) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? "").replace(/"/g, '""');
          return val.includes(",") || val.includes('"') || val.includes("\n")
            ? `"${val}"`
            : val;
        })
        .join(","),
    ),
  ].join("\n");
  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Page type ─────────────────────────────────────────────────────────────────
type Page = "home" | "electric" | "bopping";

// ── Utils ────────────────────────────────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function f(v: string) {
  return Number.parseFloat(v) || 0;
}

const DEFAULT_PASSWORD = "1234";
const MASTER_RESET_PASSWORD = "Arup@123";
const LS_PASSWORD_KEY = "app_password";
const SS_UNLOCKED_KEY = "is_unlocked";

function getStoredPassword(): string {
  return localStorage.getItem(LS_PASSWORD_KEY) ?? DEFAULT_PASSWORD;
}

function isSessionUnlocked(): boolean {
  return sessionStorage.getItem(SS_UNLOCKED_KEY) === "true";
}

// ── Form state ────────────────────────────────────────────────────────────────
interface MeterFormState {
  date: string;
  voltageR: string;
  voltageY: string;
  voltageB: string;
  ampR: string;
  ampY: string;
  ampB: string;
  powerFactor: string;
  ltOpen: string;
  ltClose: string;
  htOpen: string;
  htClose: string;
}

function emptyMeterForm(): MeterFormState {
  return {
    date: todayStr(),
    voltageR: "",
    voltageY: "",
    voltageB: "",
    ampR: "",
    ampY: "",
    ampB: "",
    powerFactor: "",
    ltOpen: "",
    ltClose: "",
    htOpen: "",
    htClose: "",
  };
}

function meterFormFromReading(r: MeterReading): MeterFormState {
  return {
    date: r.date,
    voltageR: r.voltageR.toString(),
    voltageY: r.voltageY.toString(),
    voltageB: r.voltageB.toString(),
    ampR: r.ampR.toString(),
    ampY: r.ampY.toString(),
    ampB: r.ampB.toString(),
    powerFactor: r.powerFactor.toString(),
    ltOpen: r.ltOpen.toString(),
    ltClose: r.ltClose.toString(),
    htOpen: r.htOpen.toString(),
    htClose: r.htClose.toString(),
  };
}

function meterFormToInput(form: MeterFormState): AddMeterReadingInput {
  return {
    date: form.date,
    voltageR: f(form.voltageR),
    voltageY: f(form.voltageY),
    voltageB: f(form.voltageB),
    ampR: f(form.ampR),
    ampY: f(form.ampY),
    ampB: f(form.ampB),
    powerFactor: f(form.powerFactor),
    ltOpen: f(form.ltOpen),
    ltClose: f(form.ltClose),
    htOpen: f(form.htOpen),
    htClose: f(form.htClose),
  };
}

interface BoppingFormState {
  date: string;
  itemName: string;
  quantityUsed: string;
  remark: string;
  reportSubmittedBy: string;
}

function emptyBoppingForm(): BoppingFormState {
  return {
    date: todayStr(),
    itemName: "",
    quantityUsed: "",
    remark: "",
    reportSubmittedBy: "",
  };
}

function boppingFormFromRecord(r: BoppingReport): BoppingFormState {
  return {
    date: r.date,
    itemName: r.itemName,
    quantityUsed: r.quantityUsed.toString(),
    remark: r.remark,
    reportSubmittedBy: r.reportSubmittedBy,
  };
}

// ── Password Lock Screen ──────────────────────────────────────────────────────
function PasswordLockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [shaking, setShaking] = useState(false);
  const [_resetDone, setResetDone] = useState(false);

  function handleEnter() {
    if (pw === MASTER_RESET_PASSWORD) {
      // Master reset: reset password to default and unlock
      localStorage.setItem(LS_PASSWORD_KEY, DEFAULT_PASSWORD);
      sessionStorage.setItem(SS_UNLOCKED_KEY, "true");
      setResetDone(true);
      onUnlock();
    } else if (pw === getStoredPassword()) {
      sessionStorage.setItem(SS_UNLOCKED_KEY, "true");
      onUnlock();
    } else {
      setError("Incorrect password");
      setShaking(true);
      setPw("");
      setTimeout(() => setShaking(false), 500);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-sm"
      >
        <div className="bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-primary via-primary/60 to-primary/20" />
          <div className="px-8 py-10 flex flex-col items-center gap-6">
            <div className="w-[100px] h-[100px] rounded-xl overflow-hidden border-2 border-primary/30">
              <img
                src="/assets/uploads/1773844788297-1.png"
                alt="Udor Feeds"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-center">
              <h1 className="text-xl font-bold text-foreground tracking-tight">
                Udor Feeds
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Admin Panel
              </p>
            </div>
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/15 border border-primary/30">
              <Lock className="w-5 h-5 text-primary" />
            </div>
            <motion.div
              animate={shaking ? { x: [-8, 8, -6, 6, -4, 4, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="w-full space-y-3"
            >
              <Label
                htmlFor="lock-pw"
                className="text-xs text-muted-foreground block text-center"
              >
                Enter password to continue
              </Label>
              <Input
                id="lock-pw"
                data-ocid="lock.input"
                type="password"
                placeholder="••••••••"
                value={pw}
                onChange={(e) => {
                  setPw(e.target.value);
                  setError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && handleEnter()}
                className="text-center font-mono text-lg tracking-widest bg-input border-border text-foreground"
              />
              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    data-ocid="lock.error_state"
                    className="text-xs text-destructive flex items-center gap-1.5 justify-center"
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
            <Button
              data-ocid="lock.primary_button"
              onClick={handleEnter}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <KeyRound className="w-4 h-4 mr-2" />
              Unlock
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ── Change Password Dialog ────────────────────────────────────────────────────
function ChangePasswordDialog({
  open,
  onClose,
}: { open: boolean; onClose: () => void }) {
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [error, setError] = useState("");

  function handleSave() {
    if (!currentPw || !newPw || !confirmPw) {
      setError("All fields are required");
      return;
    }
    if (currentPw !== getStoredPassword()) {
      setError("Current password is incorrect");
      return;
    }
    if (newPw.length < 4) {
      setError("New password must be at least 4 characters");
      return;
    }
    if (newPw !== confirmPw) {
      setError("New passwords do not match");
      return;
    }
    localStorage.setItem(LS_PASSWORD_KEY, newPw);
    toast.success("Password changed successfully");
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setError("");
    onClose();
  }

  function handleClose() {
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setError("");
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent
        data-ocid="changepw.dialog"
        className="max-w-sm bg-card border-border"
      >
        <DialogHeader>
          <DialogTitle className="text-foreground flex items-center gap-2">
            <Settings className="w-4 h-4 text-primary" />
            Change Password
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {[
            {
              id: "cpw-current",
              label: "Current Password",
              val: currentPw,
              set: setCurrentPw,
              ocid: "changepw.input",
            },
            {
              id: "cpw-new",
              label: "New Password",
              val: newPw,
              set: setNewPw,
              ocid: "changepw.textarea",
            },
            {
              id: "cpw-confirm",
              label: "Confirm New Password",
              val: confirmPw,
              set: setConfirmPw,
              ocid: "changepw.select",
            },
          ].map((field) => (
            <div key={field.id}>
              <Label
                htmlFor={field.id}
                className="text-xs text-muted-foreground mb-1.5 block"
              >
                {field.label}
              </Label>
              <Input
                id={field.id}
                data-ocid={field.ocid}
                type="password"
                placeholder="••••••••"
                value={field.val}
                onChange={(e) => {
                  field.set(e.target.value);
                  setError("");
                }}
                className="font-mono bg-input border-border text-foreground"
              />
            </div>
          ))}
          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                data-ocid="changepw.error_state"
                className="text-xs text-destructive flex items-center gap-1.5"
              >
                <AlertCircle className="w-3.5 h-3.5" />
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <DialogFooter className="gap-2">
          <Button
            data-ocid="changepw.cancel_button"
            variant="outline"
            onClick={handleClose}
            className="border-border text-foreground hover:bg-muted"
          >
            Cancel
          </Button>
          <Button
            data-ocid="changepw.save_button"
            onClick={handleSave}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Save Password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── App Header ────────────────────────────────────────────────────────────────
function AppHeader({
  page,
  onBack,
  onChangePassword,
}: {
  page: Page;
  onBack: () => void;
  onChangePassword: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-card border-b border-border shadow-sm">
      <div className="max-w-3xl mx-auto px-4 py-2 flex items-center gap-3">
        {page !== "home" && (
          <Button
            data-ocid="nav.secondary_button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="shrink-0 text-foreground hover:bg-muted"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#1565C0] flex items-center justify-center">
            <img
              src="/assets/uploads/1773844788297-1.png"
              alt="Udor Feeds"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-foreground truncate leading-tight">
              Udor Feeds
            </h1>
            <p className="text-[10px] text-muted-foreground truncate leading-tight">
              Admin Panel
            </p>
          </div>
        </div>
        <Button
          data-ocid="header.secondary_button"
          variant="ghost"
          size="icon"
          onClick={onChangePassword}
          title="Change Password"
          className="shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <Settings className="w-4 h-4" />
        </Button>
      </div>
    </header>
  );
}

// ── Home Page ─────────────────────────────────────────────────────────────────
function HomePage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35 }}
      className="max-w-3xl mx-auto px-4 py-10"
    >
      {/* Welcome banner */}
      <div className="mb-10 text-center">
        <div className="w-20 h-20 mx-auto rounded-2xl overflow-hidden border-2 border-primary/40 mb-4 bg-[#1565C0]">
          <img
            src="/assets/uploads/1773844788297-1.png"
            alt="Udor Feeds"
            className="w-full h-full object-cover"
          />
        </div>
        <h2 className="text-2xl font-bold text-foreground tracking-tight uppercase">
          Welcome to Udor Feeds Admin Panel
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Select a module to get started
        </p>
      </div>

      {/* Module cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <motion.button
          type="button"
          data-ocid="home.electric.button"
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigate("electric")}
          className="group relative bg-card border border-border rounded-2xl p-7 text-left shadow-sm hover:border-primary/50 hover:shadow-md transition-all"
        >
          <div className="w-14 h-14 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center mb-5 group-hover:bg-primary/25 transition-colors">
            <Zap className="w-7 h-7 text-primary" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">
            Electric Consumption
          </h3>

          <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-primary">
            Open module <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
          </div>
        </motion.button>

        <motion.button
          type="button"
          data-ocid="home.bopping.button"
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigate("bopping")}
          className="group relative bg-card border border-border rounded-2xl p-7 text-left shadow-sm hover:border-primary/50 hover:shadow-md transition-all"
        >
          <div className="w-14 h-14 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center mb-5 group-hover:bg-primary/25 transition-colors">
            <ClipboardList className="w-7 h-7 text-primary" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">
            Bopping Report
          </h3>

          <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-primary">
            Open module <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
          </div>
        </motion.button>
      </div>
    </motion.div>
  );
}

// ── Shared Section Card ───────────────────────────────────────────────────────
function SectionCard({
  icon,
  title,
  accentClass,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  accentClass: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
      <div
        className={`px-4 py-3 border-b border-border flex items-center gap-2.5 ${accentClass}`}
      >
        <span className="opacity-80">{icon}</span>
        <span className="text-sm font-semibold tracking-wide uppercase">
          {title}
        </span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

// ── Phase Input Row ───────────────────────────────────────────────────────────
function PhaseInputRow({
  unit,
  rVal,
  yVal,
  bVal,
  rId,
  yId,
  bId,
  onR,
  onY,
  onB,
  disabled,
}: {
  unit: string;
  rVal: string;
  yVal: string;
  bVal: string;
  rId: string;
  yId: string;
  bId: string;
  onR: (v: string) => void;
  onY: (v: string) => void;
  onB: (v: string) => void;
  disabled?: boolean;
}) {
  const phases = [
    {
      label: "R Phase",
      val: rVal,
      id: rId,
      color: "text-red-400",
      onChange: onR,
    },
    {
      label: "Y Phase",
      val: yVal,
      id: yId,
      color: "text-yellow-400",
      onChange: onY,
    },
    {
      label: "B Phase",
      val: bVal,
      id: bId,
      color: "text-blue-400",
      onChange: onB,
    },
  ] as const;
  return (
    <div className="grid grid-cols-3 gap-3">
      {phases.map((ph) => (
        <div key={ph.id}>
          <Label
            htmlFor={ph.id}
            className={`text-[11px] font-bold tracking-widest uppercase mb-1.5 block ${ph.color}`}
          >
            {ph.label}
          </Label>
          <div className="relative">
            <Input
              id={ph.id}
              data-ocid={ph.id}
              type="number"
              step="any"
              min="0"
              placeholder="0"
              value={ph.val}
              disabled={disabled}
              onChange={(e) => ph.onChange(e.target.value)}
              className="font-mono pr-8 bg-input border-border text-foreground"
            />
            <span
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold ${ph.color} opacity-70`}
            >
              {unit}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ConsumptionBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="mt-3 rounded-md bg-primary/10 border border-primary/25 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2 text-primary">
        <TrendingDown className="w-4 h-4" />
        <span className="text-xs font-semibold tracking-wide uppercase">
          {label}
        </span>
      </div>
      <span className="font-mono text-xl font-bold text-primary">
        {value >= 0 ? value.toFixed(2) : "—"}
        <span className="text-xs font-medium ml-1 opacity-70">kWh</span>
      </span>
    </div>
  );
}

// ── Electric Entry Form ───────────────────────────────────────────────────────
function ElectricEntryForm() {
  const [form, setForm] = useState<MeterFormState>(emptyMeterForm);
  const addMutation = useAddMeterReading();

  const ltConsumption = f(form.ltClose) - f(form.ltOpen);
  const htConsumption = f(form.htClose) - f(form.htOpen);

  function setField(key: keyof MeterFormState, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (!form.date) {
      toast.error("Date is required");
      return;
    }
    if (!form.voltageR || !form.voltageY || !form.voltageB) {
      toast.error("All voltage fields are required");
      return;
    }
    if (!form.ampR || !form.ampY || !form.ampB) {
      toast.error("All ampere fields are required");
      return;
    }
    if (!form.powerFactor) {
      toast.error("Power factor is required");
      return;
    }
    if (!form.ltOpen || !form.ltClose) {
      toast.error("LT reading fields are required");
      return;
    }
    if (!form.htOpen || !form.htClose) {
      toast.error("HT reading fields are required");
      return;
    }
    try {
      await addMutation.mutateAsync(meterFormToInput(form));
      toast.success("Meter reading saved successfully!");
      setForm(emptyMeterForm());
    } catch {
      toast.error("Failed to save reading. Please try again.");
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <SectionCard
        icon={<BookOpen className="w-4 h-4" />}
        title="Date"
        accentClass="text-muted-foreground bg-muted/50"
      >
        <div className="max-w-xs">
          <Label
            htmlFor="entry-date"
            className="text-xs text-muted-foreground mb-1.5 block"
          >
            Reading Date
          </Label>
          <Input
            id="entry-date"
            data-ocid="entry.date.input"
            type="date"
            value={form.date}
            onChange={(e) => setField("date", e.target.value)}
            className="font-mono bg-input border-border text-foreground"
          />
        </div>
      </SectionCard>

      <SectionCard
        icon={<Zap className="w-4 h-4" />}
        title="Voltage (3-Phase)"
        accentClass="text-yellow-400 bg-yellow-400/10"
      >
        <PhaseInputRow
          unit="V"
          rVal={form.voltageR}
          yVal={form.voltageY}
          bVal={form.voltageB}
          rId="volt-r"
          yId="volt-y"
          bId="volt-b"
          onR={(v) => setField("voltageR", v)}
          onY={(v) => setField("voltageY", v)}
          onB={(v) => setField("voltageB", v)}
        />
      </SectionCard>

      <SectionCard
        icon={<Activity className="w-4 h-4" />}
        title="Ampere (3-Phase)"
        accentClass="text-blue-400 bg-blue-400/10"
      >
        <PhaseInputRow
          unit="A"
          rVal={form.ampR}
          yVal={form.ampY}
          bVal={form.ampB}
          rId="amp-r"
          yId="amp-y"
          bId="amp-b"
          onR={(v) => setField("ampR", v)}
          onY={(v) => setField("ampY", v)}
          onB={(v) => setField("ampB", v)}
        />
      </SectionCard>

      <SectionCard
        icon={<Gauge className="w-4 h-4" />}
        title="Power Factor"
        accentClass="text-green-400 bg-green-400/10"
      >
        <div className="max-w-xs">
          <Label
            htmlFor="pf"
            className="text-xs text-muted-foreground mb-1.5 block"
          >
            PF (0.00 – 1.00)
          </Label>
          <Input
            id="pf"
            data-ocid="entry.pf.input"
            type="number"
            step="0.01"
            min="0"
            max="1"
            placeholder="0.95"
            value={form.powerFactor}
            onChange={(e) => setField("powerFactor", e.target.value)}
            className="font-mono bg-input border-border text-foreground"
          />
        </div>
      </SectionCard>

      <SectionCard
        icon={<TrendingDown className="w-4 h-4" />}
        title="LT Reading"
        accentClass="text-purple-400 bg-purple-400/10"
      >
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: "lt-open", label: "LT Open", key: "ltOpen" as const },
            { id: "lt-close", label: "LT Close", key: "ltClose" as const },
          ].map((fd) => (
            <div key={fd.id}>
              <Label
                htmlFor={fd.id}
                className="text-xs text-muted-foreground mb-1.5 block"
              >
                {fd.label}
              </Label>
              <Input
                id={fd.id}
                data-ocid={`entry.${fd.id}.input`}
                type="number"
                step="any"
                min="0"
                placeholder="0"
                value={form[fd.key]}
                onChange={(e) => setField(fd.key, e.target.value)}
                className="font-mono bg-input border-border text-foreground"
              />
            </div>
          ))}
        </div>
        <ConsumptionBox label="LT Daily Consumption" value={ltConsumption} />
      </SectionCard>

      <SectionCard
        icon={<TrendingDown className="w-4 h-4" />}
        title="HT Reading"
        accentClass="text-orange-400 bg-orange-400/10"
      >
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: "ht-open", label: "HT Open", key: "htOpen" as const },
            { id: "ht-close", label: "HT Close", key: "htClose" as const },
          ].map((fd) => (
            <div key={fd.id}>
              <Label
                htmlFor={fd.id}
                className="text-xs text-muted-foreground mb-1.5 block"
              >
                {fd.label}
              </Label>
              <Input
                id={fd.id}
                data-ocid={`entry.${fd.id}.input`}
                type="number"
                step="any"
                min="0"
                placeholder="0"
                value={form[fd.key]}
                onChange={(e) => setField(fd.key, e.target.value)}
                className="font-mono bg-input border-border text-foreground"
              />
            </div>
          ))}
        </div>
        <ConsumptionBox label="HT Daily Consumption" value={htConsumption} />
      </SectionCard>

      <Button
        data-ocid="entry.submit_button"
        onClick={handleSave}
        disabled={addMutation.isPending}
        className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-12 text-base font-semibold"
      >
        {addMutation.isPending ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="w-4 h-4 mr-2" />
            Save Reading
          </>
        )}
      </Button>
    </motion.div>
  );
}

// ── Electric Records ──────────────────────────────────────────────────────────
function ElectricRecords() {
  const { data: readings = [], isLoading } = useGetAllMeterReadings();
  const updateMutation = useUpdateMeterReading();
  const deleteMutation = useDeleteMeterReading();

  const [filterMonth, setFilterMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [editRecord, setEditRecord] = useState<MeterReading | null>(null);
  const [editForm, setEditForm] = useState<MeterFormState>(emptyMeterForm);
  const [deleteId, setDeleteId] = useState<MeterReadingId | null>(null);

  const filtered = useMemo(() => {
    return readings
      .filter((r) => r.date.startsWith(filterMonth))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [readings, filterMonth]);

  function openEdit(r: MeterReading) {
    setEditRecord(r);
    setEditForm(meterFormFromReading(r));
  }

  async function handleEditSave() {
    if (!editRecord) return;
    try {
      await updateMutation.mutateAsync({
        id: editRecord.id,
        ...meterFormToInput(editForm),
      });
      toast.success("Reading updated");
      setEditRecord(null);
    } catch {
      toast.error("Failed to update");
    }
  }

  async function handleDelete() {
    if (deleteId === null) return;
    try {
      await deleteMutation.mutateAsync(deleteId);
      toast.success("Reading deleted");
      setDeleteId(null);
    } catch {
      toast.error("Failed to delete");
    }
  }

  function downloadExcel() {
    if (!filtered.length) {
      toast.error("No records to export");
      return;
    }
    downloadCSV(
      filtered.map((r) => ({
        Date: r.date,
        "Voltage R": r.voltageR,
        "Voltage Y": r.voltageY,
        "Voltage B": r.voltageB,
        "Amp R": r.ampR,
        "Amp Y": r.ampY,
        "Amp B": r.ampB,
        "Power Factor": r.powerFactor,
        "LT Open": r.ltOpen,
        "LT Close": r.ltClose,
        "LT Consumption": r.ltClose - r.ltOpen,
        "HT Open": r.htOpen,
        "HT Close": r.htClose,
        "HT Consumption": r.htClose - r.htOpen,
      })),
      `electric-${filterMonth}.csv`,
    );
    toast.success("CSV downloaded (opens in Excel)");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[180px]">
          <Label
            htmlFor="filter-month"
            className="text-xs text-muted-foreground mb-1 block"
          >
            Filter by Month
          </Label>
          <Input
            id="filter-month"
            data-ocid="records.select"
            type="month"
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="font-mono bg-input border-border text-foreground"
          />
        </div>
        <div className="pt-5">
          <Button
            data-ocid="records.download.button"
            variant="outline"
            onClick={downloadExcel}
            className="border-primary/40 text-primary hover:bg-primary/10"
          >
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            Download Excel
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div data-ocid="records.loading_state" className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          data-ocid="records.empty_state"
          className="text-center py-12 text-muted-foreground"
        >
          <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No records found for {filterMonth}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">V R/Y/B</TableHead>
                <TableHead className="text-xs">A R/Y/B</TableHead>
                <TableHead className="text-xs">PF</TableHead>
                <TableHead className="text-xs">LT Cons.</TableHead>
                <TableHead className="text-xs">HT Cons.</TableHead>
                <TableHead className="text-xs">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r, idx) => (
                <TableRow
                  key={r.id.toString()}
                  data-ocid={`records.item.${idx + 1}`}
                >
                  <TableCell className="font-mono text-xs">{r.date}</TableCell>
                  <TableCell className="text-xs">
                    {r.voltageR}/{r.voltageY}/{r.voltageB}
                  </TableCell>
                  <TableCell className="text-xs">
                    {r.ampR}/{r.ampY}/{r.ampB}
                  </TableCell>
                  <TableCell className="text-xs">{r.powerFactor}</TableCell>
                  <TableCell className="font-mono text-xs text-green-400">
                    {(r.ltClose - r.ltOpen).toFixed(2)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-orange-400">
                    {(r.htClose - r.htOpen).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        data-ocid={`records.edit_button.${idx + 1}`}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-primary hover:bg-primary/10"
                        onClick={() => openEdit(r)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        data-ocid={`records.delete_button.${idx + 1}`}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteId(r.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog
        open={!!editRecord}
        onOpenChange={(o) => !o && setEditRecord(null)}
      >
        <DialogContent
          data-ocid="records.dialog"
          className="max-w-lg bg-card border-border max-h-[90vh] overflow-y-auto"
        >
          <DialogHeader>
            <DialogTitle className="text-foreground">
              Edit Reading — {editRecord?.date}
            </DialogTitle>
          </DialogHeader>
          {editRecord && (
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">
                  Date
                </Label>
                <Input
                  type="date"
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, date: e.target.value }))
                  }
                  className="font-mono bg-input border-border text-foreground"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-2 font-semibold uppercase tracking-wider">
                  Voltage (V)
                </p>
                <PhaseInputRow
                  unit="V"
                  rVal={editForm.voltageR}
                  yVal={editForm.voltageY}
                  bVal={editForm.voltageB}
                  rId="edit-volt-r"
                  yId="edit-volt-y"
                  bId="edit-volt-b"
                  onR={(v) => setEditForm((p) => ({ ...p, voltageR: v }))}
                  onY={(v) => setEditForm((p) => ({ ...p, voltageY: v }))}
                  onB={(v) => setEditForm((p) => ({ ...p, voltageB: v }))}
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-2 font-semibold uppercase tracking-wider">
                  Ampere (A)
                </p>
                <PhaseInputRow
                  unit="A"
                  rVal={editForm.ampR}
                  yVal={editForm.ampY}
                  bVal={editForm.ampB}
                  rId="edit-amp-r"
                  yId="edit-amp-y"
                  bId="edit-amp-b"
                  onR={(v) => setEditForm((p) => ({ ...p, ampR: v }))}
                  onY={(v) => setEditForm((p) => ({ ...p, ampY: v }))}
                  onB={(v) => setEditForm((p) => ({ ...p, ampB: v }))}
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">
                  Power Factor
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={editForm.powerFactor}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, powerFactor: e.target.value }))
                  }
                  className="font-mono bg-input border-border text-foreground max-w-[120px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { label: "LT Open", key: "ltOpen" as const },
                    { label: "LT Close", key: "ltClose" as const },
                    { label: "HT Open", key: "htOpen" as const },
                    { label: "HT Close", key: "htClose" as const },
                  ] as const
                ).map((fd) => (
                  <div key={fd.key}>
                    <Label className="text-xs text-muted-foreground mb-1.5 block">
                      {fd.label}
                    </Label>
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      value={editForm[fd.key]}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, [fd.key]: e.target.value }))
                      }
                      className="font-mono bg-input border-border text-foreground"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              data-ocid="records.cancel_button"
              variant="outline"
              onClick={() => setEditRecord(null)}
              className="border-border"
            >
              Cancel
            </Button>
            <Button
              data-ocid="records.save_button"
              onClick={handleEditSave}
              disabled={updateMutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {updateMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
      >
        <AlertDialogContent
          data-ocid="records.modal"
          className="bg-card border-border"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this reading?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="records.close_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="records.confirm_button"
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── Electric Page ─────────────────────────────────────────────────────────────
function ElectricPage() {
  const [activeTab, setActiveTab] = useState<"entry" | "records">("entry");
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.3 }}
      className="max-w-3xl mx-auto px-4 py-6 space-y-5"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
          <Zap className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Electric Consumption
          </h2>
          <p className="text-xs text-muted-foreground">
            R/Y/B voltage, ampere, PF, LT/HT readings
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-lg">
        <button
          type="button"
          data-ocid="electric.entry.tab"
          onClick={() => setActiveTab("entry")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === "entry"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          New Entry
        </button>
        <button
          type="button"
          data-ocid="electric.records.tab"
          onClick={() => setActiveTab("records")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === "records"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          See Records
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "entry" ? (
          <motion.div
            key="entry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ElectricEntryForm />
          </motion.div>
        ) : (
          <motion.div
            key="records"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ElectricRecords />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Bopping Entry Form ────────────────────────────────────────────────────────
function BoppingEntryForm() {
  const [form, setForm] = useState<BoppingFormState>(emptyBoppingForm);
  const addMutation = useAddBoppingReport();

  function setField(key: keyof BoppingFormState, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (!form.date) {
      toast.error("Date is required");
      return;
    }
    if (!form.itemName.trim()) {
      toast.error("Item name is required");
      return;
    }
    if (!form.quantityUsed) {
      toast.error("Quantity is required");
      return;
    }
    if (!form.reportSubmittedBy.trim()) {
      toast.error("Submitted by is required");
      return;
    }
    try {
      await addMutation.mutateAsync({
        date: form.date,
        itemName: form.itemName.trim(),
        quantityUsed: Number(form.quantityUsed) || 0,
        remark: form.remark.trim(),
        reportSubmittedBy: form.reportSubmittedBy.trim(),
      });
      toast.success("Bopping report saved!");
      setForm(emptyBoppingForm());
    } catch {
      toast.error("Failed to save. Please try again.");
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label
            htmlFor="bopping-date"
            className="text-xs text-muted-foreground mb-1.5 block"
          >
            Date
          </Label>
          <Input
            id="bopping-date"
            data-ocid="bopping.date.input"
            type="date"
            value={form.date}
            onChange={(e) => setField("date", e.target.value)}
            className="font-mono bg-input border-border text-foreground"
          />
        </div>
        <div>
          <Label
            htmlFor="bopping-item"
            className="text-xs text-muted-foreground mb-1.5 block"
          >
            Item Name
          </Label>
          <Input
            id="bopping-item"
            data-ocid="bopping.item.input"
            type="text"
            placeholder="e.g. Bopping Powder"
            value={form.itemName}
            onChange={(e) => setField("itemName", e.target.value)}
            className="bg-input border-border text-foreground"
          />
        </div>
        <div>
          <Label
            htmlFor="bopping-qty"
            className="text-xs text-muted-foreground mb-1.5 block"
          >
            Quantity Used
          </Label>
          <Input
            id="bopping-qty"
            data-ocid="bopping.qty.input"
            type="number"
            step="any"
            min="0"
            placeholder="0"
            value={form.quantityUsed}
            onChange={(e) => setField("quantityUsed", e.target.value)}
            className="font-mono bg-input border-border text-foreground"
          />
        </div>
        <div>
          <Label
            htmlFor="bopping-by"
            className="text-xs text-muted-foreground mb-1.5 block"
          >
            Report Submitted By
          </Label>
          <Input
            id="bopping-by"
            data-ocid="bopping.by.input"
            type="text"
            placeholder="Your name"
            value={form.reportSubmittedBy}
            onChange={(e) => setField("reportSubmittedBy", e.target.value)}
            className="bg-input border-border text-foreground"
          />
        </div>
      </div>
      <div>
        <Label
          htmlFor="bopping-remark"
          className="text-xs text-muted-foreground mb-1.5 block"
        >
          Remark
        </Label>
        <Textarea
          id="bopping-remark"
          data-ocid="bopping.remark.textarea"
          placeholder="Any notes or remarks..."
          value={form.remark}
          onChange={(e) => setField("remark", e.target.value)}
          className="bg-input border-border text-foreground resize-none"
          rows={3}
        />
      </div>
      <Button
        data-ocid="bopping.submit_button"
        onClick={handleSave}
        disabled={addMutation.isPending}
        className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-12 text-base font-semibold"
      >
        {addMutation.isPending ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="w-4 h-4 mr-2" />
            Save Report
          </>
        )}
      </Button>
    </motion.div>
  );
}

// ── Bopping Records ───────────────────────────────────────────────────────────
function BoppingRecords() {
  const { data: reports = [], isLoading } = useGetAllBoppingReports();
  const updateMutation = useUpdateBoppingReport();
  const deleteMutation = useDeleteBoppingReport();

  const today = todayStr();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filterMonth, setFilterMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [filterMode, setFilterMode] = useState<"month" | "range">("month");

  const [editRecord, setEditRecord] = useState<BoppingReport | null>(null);
  const [editForm, setEditForm] = useState<BoppingFormState>(emptyBoppingForm);
  const [deleteId, setDeleteId] = useState<BoppingReportId | null>(null);

  const filtered = useMemo(() => {
    let result = [...reports];
    if (filterMode === "month") {
      result = result.filter((r) => r.date.startsWith(filterMonth));
    } else {
      if (dateFrom) result = result.filter((r) => r.date >= dateFrom);
      if (dateTo) result = result.filter((r) => r.date <= dateTo);
    }
    return result.sort((a, b) => b.date.localeCompare(a.date));
  }, [reports, filterMode, filterMonth, dateFrom, dateTo]);

  function openEdit(r: BoppingReport) {
    setEditRecord(r);
    setEditForm(boppingFormFromRecord(r));
  }

  async function handleEditSave() {
    if (!editRecord) return;
    try {
      await updateMutation.mutateAsync({
        id: editRecord.id,
        date: editForm.date,
        itemName: editForm.itemName,
        quantityUsed: Number(editForm.quantityUsed) || 0,
        remark: editForm.remark,
        reportSubmittedBy: editForm.reportSubmittedBy,
      });
      toast.success("Report updated");
      setEditRecord(null);
    } catch {
      toast.error("Failed to update");
    }
  }

  async function handleDelete() {
    if (deleteId === null) return;
    try {
      await deleteMutation.mutateAsync(deleteId);
      toast.success("Report deleted");
      setDeleteId(null);
    } catch {
      toast.error("Failed to delete");
    }
  }

  function downloadExcel(mode: "range" | "monthly") {
    const data =
      mode === "monthly"
        ? reports
            .filter((r) => r.date.startsWith(filterMonth))
            .sort((a, b) => b.date.localeCompare(a.date))
        : filtered;
    if (!data.length) {
      toast.error("No records to export");
      return;
    }
    const filename =
      mode === "monthly"
        ? `bopping-${filterMonth}.csv`
        : `bopping-${dateFrom || "all"}-to-${dateTo || today}.csv`;
    downloadCSV(
      data.map((r) => ({
        Date: r.date,
        "Item Name": r.itemName,
        "Quantity Used": r.quantityUsed,
        Remark: r.remark,
        "Submitted By": r.reportSubmittedBy,
      })),
      filename,
    );
    toast.success("CSV downloaded (opens in Excel)");
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="bg-muted/30 rounded-lg border border-border p-3 space-y-3">
        {/* Mode toggle */}
        <div className="flex gap-1 bg-muted/50 p-1 rounded-md w-fit">
          <button
            type="button"
            data-ocid="bopping.records.month.tab"
            onClick={() => setFilterMode("month")}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
              filterMode === "month"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            data-ocid="bopping.records.range.tab"
            onClick={() => setFilterMode("range")}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
              filterMode === "range"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Date Range
          </button>
        </div>

        {filterMode === "month" ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[160px]">
              <Label
                htmlFor="bopping-filter-month"
                className="text-xs text-muted-foreground mb-1 block"
              >
                Month
              </Label>
              <Input
                id="bopping-filter-month"
                data-ocid="bopping.records.select"
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="font-mono bg-input border-border text-foreground"
              />
            </div>
            <Button
              data-ocid="bopping.records.monthly.button"
              variant="outline"
              onClick={() => downloadExcel("monthly")}
              className="border-primary/40 text-primary hover:bg-primary/10"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Monthly Excel
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[140px]">
              <Label
                htmlFor="bopping-from"
                className="text-xs text-muted-foreground mb-1 block"
              >
                From Date
              </Label>
              <Input
                id="bopping-from"
                data-ocid="bopping.records.date_from.input"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="font-mono bg-input border-border text-foreground"
              />
            </div>
            <div className="flex-1 min-w-[140px]">
              <Label
                htmlFor="bopping-to"
                className="text-xs text-muted-foreground mb-1 block"
              >
                To Date
              </Label>
              <Input
                id="bopping-to"
                data-ocid="bopping.records.date_to.input"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="font-mono bg-input border-border text-foreground"
              />
            </div>
            <Button
              data-ocid="bopping.records.range.button"
              variant="outline"
              onClick={() => downloadExcel("range")}
              className="border-primary/40 text-primary hover:bg-primary/10"
            >
              <CalendarRange className="w-4 h-4 mr-2" />
              Download Range
            </Button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div data-ocid="bopping.records.loading_state" className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          data-ocid="bopping.records.empty_state"
          className="text-center py-12 text-muted-foreground"
        >
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No reports found for the selected filter</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">Item Name</TableHead>
                <TableHead className="text-xs">Qty Used</TableHead>
                <TableHead className="text-xs">Remark</TableHead>
                <TableHead className="text-xs">Submitted By</TableHead>
                <TableHead className="text-xs">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r, idx) => (
                <TableRow
                  key={r.id.toString()}
                  data-ocid={`bopping.records.item.${idx + 1}`}
                >
                  <TableCell className="font-mono text-xs whitespace-nowrap">
                    {r.date}
                  </TableCell>
                  <TableCell className="text-xs font-medium">
                    {r.itemName}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {r.quantityUsed}
                  </TableCell>
                  <TableCell className="text-xs max-w-[150px] truncate">
                    {r.remark || "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {r.reportSubmittedBy}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        data-ocid={`bopping.records.edit_button.${idx + 1}`}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-primary hover:bg-primary/10"
                        onClick={() => openEdit(r)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        data-ocid={`bopping.records.delete_button.${idx + 1}`}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteId(r.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog
        open={!!editRecord}
        onOpenChange={(o) => !o && setEditRecord(null)}
      >
        <DialogContent
          data-ocid="bopping.records.dialog"
          className="max-w-md bg-card border-border"
        >
          <DialogHeader>
            <DialogTitle className="text-foreground">
              Edit Report — {editRecord?.date}
            </DialogTitle>
          </DialogHeader>
          {editRecord && (
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">
                  Date
                </Label>
                <Input
                  type="date"
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, date: e.target.value }))
                  }
                  className="font-mono bg-input border-border text-foreground"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">
                  Item Name
                </Label>
                <Input
                  value={editForm.itemName}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, itemName: e.target.value }))
                  }
                  className="bg-input border-border text-foreground"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">
                  Quantity Used
                </Label>
                <Input
                  type="number"
                  step="any"
                  min="0"
                  value={editForm.quantityUsed}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, quantityUsed: e.target.value }))
                  }
                  className="font-mono bg-input border-border text-foreground"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">
                  Remark
                </Label>
                <Textarea
                  value={editForm.remark}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, remark: e.target.value }))
                  }
                  className="bg-input border-border text-foreground resize-none"
                  rows={3}
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">
                  Submitted By
                </Label>
                <Input
                  value={editForm.reportSubmittedBy}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      reportSubmittedBy: e.target.value,
                    }))
                  }
                  className="bg-input border-border text-foreground"
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              data-ocid="bopping.records.cancel_button"
              variant="outline"
              onClick={() => setEditRecord(null)}
              className="border-border"
            >
              Cancel
            </Button>
            <Button
              data-ocid="bopping.records.save_button"
              onClick={handleEditSave}
              disabled={updateMutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {updateMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
      >
        <AlertDialogContent
          data-ocid="bopping.records.modal"
          className="bg-card border-border"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this report?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="bopping.records.close_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="bopping.records.confirm_button"
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ── Bopping Page ──────────────────────────────────────────────────────────────
function BoppingPage() {
  const [activeTab, setActiveTab] = useState<"entry" | "records">("entry");
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.3 }}
      className="max-w-3xl mx-auto px-4 py-6 space-y-5"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
          <ClipboardList className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Bopping Report</h2>
          <p className="text-xs text-muted-foreground">
            Daily item usage — name, quantity, remark, submitter
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-lg">
        <button
          type="button"
          data-ocid="bopping.entry.tab"
          onClick={() => setActiveTab("entry")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === "entry"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          New Entry
        </button>
        <button
          type="button"
          data-ocid="bopping.records.tab"
          onClick={() => setActiveTab("records")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === "records"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          See Records
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "entry" ? (
          <motion.div
            key="bentry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <BoppingEntryForm />
          </motion.div>
        ) : (
          <motion.div
            key="brecords"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <BoppingRecords />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [unlocked, setUnlocked] = useState(isSessionUnlocked());
  const [page, setPage] = useState<Page>("home");
  const [changePwOpen, setChangePwOpen] = useState(false);

  if (!unlocked) {
    return (
      <>
        <PasswordLockScreen onUnlock={() => setUnlocked(true)} />
        <Toaster richColors position="top-center" />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader
        page={page}
        onBack={() => setPage("home")}
        onChangePassword={() => setChangePwOpen(true)}
      />
      <main>
        <AnimatePresence mode="wait">
          {page === "home" && <HomePage key="home" onNavigate={setPage} />}
          {page === "electric" && <ElectricPage key="electric" />}
          {page === "bopping" && <BoppingPage key="bopping" />}
        </AnimatePresence>
      </main>
      <footer className="text-center py-6 text-xs text-muted-foreground/50 border-t border-border mt-8">
        © {new Date().getFullYear()}. Built with love using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-muted-foreground transition-colors"
        >
          caffeine.ai
        </a>
      </footer>
      <ChangePasswordDialog
        open={changePwOpen}
        onClose={() => setChangePwOpen(false)}
      />
      <Toaster richColors position="top-center" />
    </div>
  );
}
