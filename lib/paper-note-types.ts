export type NoteRun = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; color?: string; highlight?: string };
export type NotePoint = [number, number];
export type NoteStroke = { tool: 'pen' | 'marker'; color: string; width: number; points: NotePoint[] };
export type PaperNote = {
  version: 1; title: string; runs: NoteRun[]; strokes: NoteStroke[];
  paper: 'butter' | 'cream' | 'rose' | 'mint' | 'sky';
  pattern: 'ruled' | 'plain' | 'grid'; font: 'sans' | 'serif' | 'hand';
  size: 16 | 18 | 21; align: 'left' | 'center' | 'right';
};
