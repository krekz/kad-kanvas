let counter = 0;
export function uid(): string {
  return `obj_${Date.now()}_${++counter}`;
}
