import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Lock, RefreshCw } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { MathMazeCanvas, THEME_OPTIONS } from './components/MathMazeCanvas';
import type { HostContext, HostTier, PaperSize, ThemeId, ToastNotice } from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';
import {
  DIFFICULTY_SPECS,
  formatRuleSummary,
  generateMazePack,
  getPreviewSequence,
  type HintCount,
  type MathOperation,
  type MazeDifficulty,
  type MazePackCount,
} from './utils/mazeGenerator';

interface MathMazeFormState extends Record<string, unknown> {
  title: string;
  subtitle: string;
  operation: MathOperation;
  stepValue: number;
  startNumber: number;
  difficulty: MazeDifficulty;
  hintCount: HintCount;
  mazeCount: MazePackCount;
  includeAnswerKey: boolean;
  showNameLine: boolean;
  mazeSeed: number;
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'math-maze-generator';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

const DEFAULT_FORM_STATE: MathMazeFormState = {
  title: 'Math Maze',
  subtitle: '',
  operation: 'add',
  stepValue: 2,
  startNumber: 1,
  difficulty: 'medium',
  hintCount: 3,
  mazeCount: 1,
  includeAnswerKey: true,
  showNameLine: true,
  mazeSeed: 202604,
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));
const VALID_OPERATIONS: ReadonlyArray<{ id: MathOperation; label: string; symbol: string }> = [
  { id: 'add', label: 'Add', symbol: '+' },
  { id: 'subtract', label: 'Subtract', symbol: '−' },
  { id: 'multiply', label: 'Multiples', symbol: '×' },
];
const VALID_DIFFICULTIES: ReadonlyArray<MazeDifficulty> = ['easy', 'medium', 'hard'];
const VALID_HINT_COUNTS: ReadonlyArray<{ value: HintCount; label: string }> = [
  { value: 0, label: 'Off' },
  { value: 2, label: '2 Steps' },
  { value: 3, label: '3 Steps' },
];
const VALID_MAZE_COUNTS: ReadonlyArray<MazePackCount> = [1, 2, 3, 4, 5];

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(raw)));
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: MathMazeFormState
): MathMazeFormState {
  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 48) : defaults.title;
  const subtitle =
    typeof raw.subtitle === 'string' ? raw.subtitle.slice(0, 90) : defaults.subtitle;
  const operation: MathOperation =
    raw.operation === 'add' ||
    raw.operation === 'subtract' ||
    raw.operation === 'multiply'
      ? raw.operation
      : defaults.operation;

  const minStep = operation === 'multiply' ? 2 : 1;
  const stepValue = clampInt(raw.stepValue, minStep, 12, defaults.stepValue);
  const maxStart = operation === 'multiply' ? 20 : 200;
  const startNumber = clampInt(raw.startNumber, 1, maxStart, defaults.startNumber);

  const difficulty: MazeDifficulty =
    raw.difficulty === 'easy' ||
    raw.difficulty === 'medium' ||
    raw.difficulty === 'hard'
      ? raw.difficulty
      : defaults.difficulty;

  const hintCount: HintCount =
    raw.hintCount === 0 || raw.hintCount === 2 || raw.hintCount === 3
      ? raw.hintCount
      : defaults.hintCount;

  const mazeCount: MazePackCount =
    raw.mazeCount === 1 ||
    raw.mazeCount === 2 ||
    raw.mazeCount === 3 ||
    raw.mazeCount === 4 ||
    raw.mazeCount === 5
      ? raw.mazeCount
      : defaults.mazeCount;

  const includeAnswerKey =
    typeof raw.includeAnswerKey === 'boolean'
      ? raw.includeAnswerKey
      : defaults.includeAnswerKey;

  const showNameLine =
    typeof raw.showNameLine === 'boolean'
      ? raw.showNameLine
      : defaults.showNameLine;

  const mazeSeed =
    typeof raw.mazeSeed === 'number' &&
    Number.isFinite(raw.mazeSeed) &&
    raw.mazeSeed > 0
      ? Math.floor(raw.mazeSeed)
      : defaults.mazeSeed;

  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;

  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    title,
    subtitle,
    operation,
    stepValue,
    startNumber,
    difficulty,
    hintCount,
    mazeCount,
    includeAnswerKey,
    showNameLine,
    mazeSeed,
    paperSize,
    themeId,
  };
}

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
    title,
    subtitle,
    operation,
    stepValue,
    startNumber,
    difficulty,
    hintCount,
    mazeCount,
    includeAnswerKey,
    showNameLine,
    mazeSeed,
    paperSize,
    themeId,
  } = formState;

  const pageCount = mazeCount * (includeAnswerKey ? 2 : 1);

  const updateFormField = useCallback(
    <K extends keyof MathMazeFormState>(field: K, value: MathMazeFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const handleOperationChange = useCallback(
    (nextOp: MathOperation) => {
      setFormState((prev) => {
        if (prev.operation === nextOp) return prev;
        let nextStep = prev.stepValue;
        let nextStart = prev.startNumber;
        if (nextOp === 'multiply') {
          nextStep = Math.max(2, Math.min(12, nextStep));
          nextStart = Math.max(1, Math.min(10, nextStart > 10 ? 1 : nextStart));
        } else if (nextOp === 'subtract') {
          if (nextStart < 40) {
            nextStart = 60;
          }
        } else {
          if (nextStart > 50) {
            nextStart = 1;
          }
        }
        return {
          ...prev,
          operation: nextOp,
          stepValue: nextStep,
          startNumber: nextStart,
        };
      });
    },
    [setFormState]
  );

  const mazes = useMemo(
    () =>
      generateMazePack(
        {
          operation,
          stepValue,
          startNumber,
          difficulty,
          seed: mazeSeed,
        },
        mazeCount
      ),
    [operation, stepValue, startNumber, difficulty, mazeSeed, mazeCount]
  );

  const previewSeq = useMemo(
    () =>
      getPreviewSequence({
        operation,
        stepValue,
        startNumber,
        difficulty,
      }),
    [operation, stepValue, startNumber, difficulty]
  );

  const autoSubtitlePlaceholder = useMemo(
    () => formatRuleSummary(operation, stepValue, mazes[0]?.effectiveStart ?? previewSeq.effectiveStart),
    [operation, stepValue, mazes, previewSeq.effectiveStart]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  // Keep ref array trimmed cleanly when pageCount changes (null-filtering also guards export)
  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleShuffleMazes = useCallback(() => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    updateFormField('mazeSeed', nextSeed);
    const word = mazeCount === 1 ? 'maze' : 'mazes';
    showToast({
      tone: 'info',
      title: 'New mazes generated',
      detail: `Created ${mazeCount} unique ${DIFFICULTY_SPECS[difficulty].label.toLowerCase()} ${word}${includeAnswerKey ? ' with matching answer keys' : ''}.`,
    });
  }, [updateFormField, mazeCount, difficulty, includeAnswerKey, showToast]);

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_FORM_STATE);
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored default +2 addition maze, Medium difficulty, US Letter, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(title);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector (top bar across desktop & mobile) */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const stepOptions = operation === 'multiply'
    ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const firstMazeSeq = mazes[0]?.sampleSequence ?? previewSeq.values;
  const startLabel =
    operation === 'multiply' ? 'Starting Multiple' : 'Starting Number';

  const controls = (
    <>
      {/* 1. Maze Rules & Difficulty */}
      <section aria-labelledby="section-rules" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-rules" className="text-xs font-semibold text-slate-900">
            1. Maze Rules &amp; Difficulty
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        {/* Operation Segmented Selector */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-700">
            Math Operation
          </span>
          <div
            role="group"
            aria-label="Math operation"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {VALID_OPERATIONS.map((op) => {
              const isSelected = operation === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleOperationChange(op.id)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-[0_1px_2px_rgba(15,23,42,0.14)]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  {`${op.label} (${op.symbol})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Value & Starting Number */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="maze-step" className="block text-xs font-medium text-slate-700">
              {operation === 'multiply' ? 'Factor (×)' : 'Step Value'}
            </label>
            <select
              id="maze-step"
              value={stepValue}
              onChange={(e) =>
                updateFormField(
                  'stepValue',
                  clampInt(Number(e.target.value), operation === 'multiply' ? 2 : 1, 12, 2)
                )
              }
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors cursor-pointer"
            >
              {stepOptions.map((val) => (
                <option key={val} value={val}>
                  {operation === 'add'
                    ? `+${val}`
                    : operation === 'subtract'
                      ? `−${val}`
                      : `×${val} (multiples of ${val})`}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="maze-start" className="block text-xs font-medium text-slate-700">
              {startLabel}
            </label>
            <input
              id="maze-start"
              type="number"
              inputMode="numeric"
              min={1}
              max={operation === 'multiply' ? 20 : 200}
              value={startNumber}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                if (!Number.isNaN(parsed)) {
                  updateFormField(
                    'startNumber',
                    clampInt(parsed, 1, operation === 'multiply' ? 20 : 200, 1)
                  );
                }
              }}
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Live Unboxed Sequence Readout */}
        <div className="text-[11px] text-slate-500 leading-relaxed font-tabular space-y-0.5">
          <div>
            <span className="font-medium text-slate-700">Path preview:</span>{' '}
            <span className="font-mono text-slate-700">
              {firstMazeSeq.join(' → ')} → ...
            </span>
          </div>
          {operation === 'subtract' &&
          mazes[0] &&
          mazes[0].effectiveStart > startNumber ? (
            <p className="text-slate-500">
              Start raised to {mazes[0].effectiveStart} so all path numbers stay positive.
            </p>
          ) : null}
        </div>

        {/* Difficulty Presets */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Difficulty</span>
            <span className="text-[11px] text-slate-400 font-tabular">
              {DIFFICULTY_SPECS[difficulty].gradeHint}
            </span>
          </div>
          <div
            role="group"
            aria-label="Maze difficulty"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {VALID_DIFFICULTIES.map((diffId) => {
              const spec = DIFFICULTY_SPECS[diffId];
              const isSelected = difficulty === diffId;
              return (
                <button
                  key={diffId}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('difficulty', diffId)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {spec.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Starter Hints */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Starter Hints</span>
            <span className="text-[11px] text-slate-400">Shaded opening steps</span>
          </div>
          <div
            role="group"
            aria-label="Starter hint steps"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {VALID_HINT_COUNTS.map((opt) => {
              const isSelected = hintCount === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('hintCount', opt.value)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Maze Pack Count + Answer Key Toggle */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Unique Mazes</span>
            <span className="text-[11px] text-slate-500 font-tabular">
              {pageCount} {pageCount === 1 ? 'page' : 'pages'} total
            </span>
          </div>
          <div
            role="group"
            aria-label="Number of unique mazes"
            className="grid grid-cols-5 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {VALID_MAZE_COUNTS.map((count) => {
              const isSelected = mazeCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('mazeCount', count)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>

          <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer select-none">
            <span className="text-xs font-medium text-slate-700">
              Include Answer Key Pages
            </span>
            <input
              type="checkbox"
              checked={includeAnswerKey}
              onChange={(e) => updateFormField('includeAnswerKey', e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
            />
          </label>
        </div>

        {/* Generate New Mazes Button */}
        <button
          type="button"
          onClick={handleShuffleMazes}
          className="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-white text-slate-900 border border-slate-300 hover:border-slate-900 hover:bg-slate-50 active:bg-slate-100 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{mazeCount === 1 ? 'Generate New Maze' : `Generate ${mazeCount} New Mazes`}</span>
        </button>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Worksheet Details */}
      <section aria-labelledby="section-details" className="space-y-3.5">
        <h2 id="section-details" className="text-xs font-semibold text-slate-900">
          2. Worksheet Details
        </h2>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-title" className="text-xs font-medium text-slate-700">
              Sheet Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/48
            </span>
          </div>
          <input
            id="sheet-title"
            type="text"
            value={title}
            maxLength={48}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Math Maze"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-subtitle" className="text-xs font-medium text-slate-700">
              Directions
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {subtitle.length}/90
            </span>
          </div>
          <input
            id="sheet-subtitle"
            type="text"
            value={subtitle}
            maxLength={90}
            onChange={(e) => updateFormField('subtitle', e.target.value)}
            placeholder={autoSubtitlePlaceholder}
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <label className="flex items-center justify-between gap-3 pt-0.5 cursor-pointer select-none">
          <span className="text-xs font-medium text-slate-700">
            Show Student Name &amp; Date Line
          </span>
          <input
            type="checkbox"
            checked={showNameLine}
            onChange={(e) => updateFormField('showNameLine', e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
          />
        </label>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            3. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Classroom Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 20–32 lb (75–120 gsm) paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; so number circles remain perfectly round and the
          36 pt (0.5 in) safe margin prevents edge clipping on school copiers.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Separate Answer Keys
          </strong>
          Student mazes appear first (Pages 1–{mazeCount}), followed by full-size teacher
          answer keys—print only the student range for class handouts.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Reusable Math Centers
          </strong>
          Slip color-printed sheets into dry-erase pockets or laminate them for repeated
          practice, or print Ink Saver pages so kids can color the sun mascot.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Math Maze Generator"
      toolSubtitle="Customize math rules, difficulty, hints, pages & themes"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <MathMazeCanvas
          title={title}
          subtitle={subtitle}
          mazes={mazes}
          difficulty={difficulty}
          hintCount={hintCount}
          includeAnswerKey={includeAnswerKey}
          showNameLine={showNameLine}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
