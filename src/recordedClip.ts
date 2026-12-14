let pending: { at: number; blob: Blob } | undefined;
export function passRecording(at: number, blob: Blob) {
  pending = { at, blob };
}
export function takeRecording(at: number) {
  const clip = pending;
  pending = undefined;
  return clip?.at === at ? clip.blob : undefined;
}
