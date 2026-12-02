import { packageFileName, packageToHtml } from './html';
import type { SharePackage } from './package';

export type SendResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Opens the system share sheet with the file (mail, WhatsApp, iMessage, AirDrop, Bluetooth, Nearby Share ...).
 * Where files cannot be shared (most desktop browsers) the file is downloaded instead and can be attached by hand.
 */
export async function sendPackage(pkg: SharePackage): Promise<SendResult> {
  const name = packageFileName(pkg);
  const file = new File([packageToHtml(pkg)], name, { type: 'text/html' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name.replace(/\.html$/, '') });
      return 'shared';
    } catch (err) {
      if ((err as Error).name === 'AbortError') return 'cancelled';
      // Share sheet failed (e.g. not allowed without a tap): fall back to the download.
    }
  }
  downloadFile(file);
  return 'downloaded';
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
