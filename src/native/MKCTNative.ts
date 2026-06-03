import {NativeEventEmitter, NativeModules, Platform} from 'react-native';

type MKCTNativeModule = {
  listDocumentFiles: () => Promise<string[]>;
  getDocumentsDirectory: () => Promise<string>;
  startDFU: (deviceId: string, fileName: string) => void;
  cancelDFU?: () => void;
};

const Native: MKCTNativeModule | undefined = NativeModules.MKCTNative;

const emitter =
  Native != null ? new NativeEventEmitter(NativeModules.MKCTNative) : null;

export function isNativeDfuAvailable(): boolean {
  return Platform.OS === 'ios' && Native?.startDFU != null;
}

export async function listDocumentFirmwareFiles(): Promise<string[]> {
  if (!Native?.listDocumentFiles) {
    return [];
  }
  return Native.listDocumentFiles();
}

export async function getDocumentsDirectory(): Promise<string> {
  if (!Native?.getDocumentsDirectory) {
    return '';
  }
  return Native.getDocumentsDirectory();
}

export function startNativeDFU(
  deviceId: string,
  fileName: string,
  handlers: {
    onUploading?: () => void;
    onProgress?: (progress: number) => void;
    onSuccess?: () => void;
    onError?: (message: string) => void;
  },
): () => void {
  if (!Native?.startDFU) {
    handlers.onError?.('DFU is not available on this platform.');
    return () => undefined;
  }

  const subs = [
    emitter?.addListener('MKCTDfuUploading', () => {
      handlers.onUploading?.();
    }),
    emitter?.addListener('MKCTDfuProgress', e => {
      const p = typeof e?.progress === 'number' ? e.progress : 0;
      handlers.onProgress?.(p);
    }),
    emitter?.addListener('MKCTDfuSuccess', () => {
      handlers.onSuccess?.();
    }),
    emitter?.addListener('MKCTDfuError', e => {
      handlers.onError?.(String(e?.message ?? 'DFU failed'));
    }),
  ];

  Native.startDFU(deviceId, fileName);

  return () => {
    subs.forEach(s => s?.remove());
    Native.cancelDFU?.();
  };
}
