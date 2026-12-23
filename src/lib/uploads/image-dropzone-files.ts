export function pickFiles(files: FileList | File[], multiple: boolean): File[] {
  const picked = Array.from(files);
  return multiple ? picked : picked.slice(0, 1);
}
