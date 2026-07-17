import { create } from "zustand";
import type {
  Annotation,
  CustomDimensions,
  EditorTool,
  OutputRatio,
} from "@/types";

interface EditorState {
  padding: number;
  cornerRadius: number;
  shadowSize: number;
  backgroundColor: string;
  outputRatio: OutputRatio;
  customDimensions: CustomDimensions | null;
  activeTool: EditorTool;
  annotations: Annotation[];
  selectedId: string | null;
  strokeColor: string;
  strokeWidth: number;
  fontSize: number;
  history: Annotation[][];
  future: Annotation[][];
  setPadding: (n: number) => void;
  setCornerRadius: (n: number) => void;
  setShadowSize: (n: number) => void;
  setBackgroundColor: (c: string) => void;
  setOutputRatio: (r: OutputRatio) => void;
  setCustomDimensions: (d: CustomDimensions | null) => void;
  setActiveTool: (t: EditorTool) => void;
  setStrokeColor: (c: string) => void;
  setStrokeWidth: (n: number) => void;
  setFontSize: (n: number) => void;
  setSelectedId: (id: string | null) => void;
  addAnnotation: (a: Annotation) => void;
  updateAnnotation: (id: string, patch: Partial<Annotation>) => void;
  removeSelected: () => void;
  clearAnnotations: () => void;
  undo: () => void;
  redo: () => void;
  resetEditor: () => void;
}

const DEFAULTS = {
  padding: 48,
  cornerRadius: 14,
  shadowSize: 28,
  backgroundColor: "#12151c",
  outputRatio: "auto" as OutputRatio,
  customDimensions: null as CustomDimensions | null,
  activeTool: "select" as EditorTool,
  strokeColor: "#ff8a4c",
  strokeWidth: 3,
  fontSize: 28,
};

function pushHistory(annotations: Annotation[], history: Annotation[][]) {
  return [...history.slice(-40), annotations.map((a) => ({ ...a }))];
}

export const useEditorStore = create<EditorState>((set, get) => ({
  ...DEFAULTS,
  annotations: [],
  selectedId: null,
  history: [],
  future: [],
  setPadding: (padding) => set({ padding }),
  setCornerRadius: (cornerRadius) => set({ cornerRadius }),
  setShadowSize: (shadowSize) => set({ shadowSize }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setOutputRatio: (outputRatio) => set({ outputRatio, customDimensions: null }),
  setCustomDimensions: (customDimensions) => set({ customDimensions }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setStrokeColor: (strokeColor) => set({ strokeColor }),
  setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
  setFontSize: (fontSize) => set({ fontSize }),
  setSelectedId: (selectedId) => set({ selectedId }),
  addAnnotation: (a) => {
    const { annotations, history } = get();
    const next = [...annotations, a];
    set({
      annotations: next,
      history: pushHistory(annotations, history),
      future: [],
      selectedId: a.id,
      activeTool: "select",
    });
  },
  updateAnnotation: (id, patch) => {
    const { annotations, history } = get();
    set({
      history: pushHistory(annotations, history),
      future: [],
      annotations: annotations.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  },
  removeSelected: () => {
    const { selectedId, annotations, history } = get();
    if (!selectedId) return;
    set({
      history: pushHistory(annotations, history),
      future: [],
      annotations: annotations.filter((a) => a.id !== selectedId),
      selectedId: null,
    });
  },
  clearAnnotations: () => {
    const { annotations, history } = get();
    set({
      history: pushHistory(annotations, history),
      future: [],
      annotations: [],
      selectedId: null,
    });
  },
  undo: () => {
    const { history, annotations, future } = get();
    if (!history.length) return;
    const prev = history[history.length - 1];
    set({
      history: history.slice(0, -1),
      future: [annotations, ...future],
      annotations: prev,
      selectedId: null,
    });
  },
  redo: () => {
    const { future, annotations, history } = get();
    if (!future.length) return;
    const [next, ...rest] = future;
    set({
      future: rest,
      history: pushHistory(annotations, history),
      annotations: next,
      selectedId: null,
    });
  },
  resetEditor: () =>
    set({
      ...DEFAULTS,
      annotations: [],
      selectedId: null,
      history: [],
      future: [],
    }),
}));
