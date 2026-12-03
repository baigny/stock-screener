export type GridPosition = { row: number; column: number };

export function moveGridPosition(
  position: GridPosition,
  key: string,
  rows: number,
  columns: number,
  pageRows: number,
): GridPosition | undefined {
  let { row, column } = position;
  switch (key) {
    case "ArrowUp":
      row -= 1;
      break;
    case "ArrowDown":
      row += 1;
      break;
    case "ArrowLeft":
      column -= 1;
      break;
    case "ArrowRight":
      column += 1;
      break;
    case "Home":
      row = 0;
      break;
    case "End":
      row = rows - 1;
      break;
    case "PageUp":
      row -= pageRows;
      break;
    case "PageDown":
      row += pageRows;
      break;
    default:
      return undefined;
  }
  return {
    row: Math.max(0, Math.min(row, rows - 1)),
    column: Math.max(0, Math.min(column, columns - 1)),
  };
}
