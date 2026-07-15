import { useState } from 'react';

export type Selection =
  | { type: 'node'; id: number }
  | { type: 'edge'; id: number }
  | null;

export function useSelection() {
  const [selection, setSelection] = useState<Selection>(null);

  const selectNode = (id: number) => setSelection({ type: 'node', id });
  const selectEdge = (id: number) => setSelection({ type: 'edge', id });
  const clearSelection = () => setSelection(null);

  return { selection, selectNode, selectEdge, clearSelection };
}
