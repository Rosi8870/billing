import { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { Camera, X } from "lucide-react";

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.QR_CODE,
];

async function safeStop(inst) {
  if (!inst) return;
  try {
    const state = inst.getState?.();
    if (state === 2 || state === 3) {
      await inst.stop();
    }
  } catch {
    // ignore stop errors when scanner is not running
  }
}

export default function BarcodeScannerModal({ open, onClose, onDetected }) {
  const scannerRef = useRef(null);
  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);
  const [cameras, setCameras] = useState([]);
  const [selectedCam, setSelectedCam] = useState("");
  const [camError, setCamError] = useState("");

  useEffect(() => {
    onDetectedRef.current = onDetected;
    onCloseRef.current = onClose;
  }, [onDetected, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    Html5Qrcode.getCameras()
      .then((list) => {
        if (!cancelled && list && list.length > 0) {
          setCameras(list);
          setSelectedCam((prev) => prev || list[0].id);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    let active = true;
    const scanner = new Html5Qrcode("barcode-camera-reader", {
      formatsToSupport: SUPPORTED_FORMATS,
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      verbose: false,
    });
    scannerRef.current = scanner;

    const cameraSource = selectedCam
      ? selectedCam
      : { facingMode: "environment" };

    const startPromise = scanner
      .start(
        cameraSource,
        {
          fps: 15,
          qrbox: (viewfinderWidth, viewfinderHeight) => ({
            width: Math.min(280, Math.floor(viewfinderWidth * 0.82)),
            height: Math.min(150, Math.floor(viewfinderHeight * 0.55)),
          }),
          aspectRatio: 16 / 9,
          disableFlip: false,
          videoConstraints: {
            ...(selectedCam ? { deviceId: { exact: selectedCam } } : { facingMode: "environment" }),
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        },
        (decodedText) => {
          if (!active) return;
          active = false;
          safeStop(scanner).finally(() => {
            onDetectedRef.current(decodedText);
            onCloseRef.current();
          });
        },
        () => {}
      )
      .then(() => {
        if (!active) {
          return safeStop(scanner);
        }
        setCamError("");
        return undefined;
      })
      .catch((err) => {
        if (active) {
          setCamError(
            typeof err === "string"
              ? err
              : err?.message || "Unable to access camera. Check browser permissions."
          );
        }
      });

    return () => {
      active = false;
      Promise.resolve(startPromise).finally(() => {
        safeStop(scanner);
      });
    };
  }, [open, selectedCam]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="bg-[#121216] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-400/10 text-amber-400 border border-amber-400/20">
              <Camera size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Camera Barcode Scanner</h3>
              <p className="text-xs text-zinc-400">
                Hold barcode steady &amp; flat inside the frame
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 text-zinc-400 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {cameras.length > 1 && (
          <div className="mb-3">
            <select
              value={selectedCam}
              onChange={(e) => setSelectedCam(e.target.value)}
              className="input w-full text-xs !py-2"
            >
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label || `Camera ${c.id.slice(0, 6)}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {camError && (
          <div className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium">
            {camError}
          </div>
        )}

        <div
          id="barcode-camera-reader"
          className="w-full overflow-hidden rounded-xl border border-white/10 bg-black min-h-[240px]"
        />

        <p className="text-[11px] text-zinc-500 mt-3">
          Tip: Hold the barcode ~15-25 cm away, flat &amp; well-lit, or use a USB barcode scanner in the main input box.
        </p>

        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-300 hover:bg-white/10 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
