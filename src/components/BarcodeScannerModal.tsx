import { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';

interface BarcodeScannerModalProps {
    open: boolean;
    onClose: () => void;
    onScan: (codigo: string) => void;
}

export function BarcodeScannerModal({ open, onClose, onScan }: BarcodeScannerModalProps) {
    const [error, setError] = useState('');
    const scannerId = `barcode-scanner-${useId()}`;

    useEffect(() => {
        if (!open) {
            return;
        }

        let desmontando = false;
        let codigoProcesado = false;
        let inicioScanner: Promise<null> | null = null;
        let scanner: import('html5-qrcode').Html5Qrcode | null = null;

        const detenerScanner = async () => {
            if (!scanner) {
                return;
            }
            if (inicioScanner) {
                await inicioScanner.catch(() => undefined);
            }
            if (scanner.isScanning) {
                await scanner.stop();
            }
            scanner.clear();
        };

        void Promise.resolve().then(async () => {
            try {
                const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
                if (desmontando) {
                    return;
                }

                scanner = new Html5Qrcode(scannerId, {
                    verbose: false,
                    formatsToSupport: [
                        Html5QrcodeSupportedFormats.EAN_13,
                        Html5QrcodeSupportedFormats.EAN_8,
                        Html5QrcodeSupportedFormats.UPC_A,
                        Html5QrcodeSupportedFormats.UPC_E,
                        Html5QrcodeSupportedFormats.CODE_128,
                        Html5QrcodeSupportedFormats.CODE_39,
                        Html5QrcodeSupportedFormats.ITF,
                    ],
                });

                if (!window.isSecureContext && window.location.hostname !== 'localhost') {
                    throw new Error('La cámara requiere una conexión segura (HTTPS).');
                }
                if (!navigator.mediaDevices?.getUserMedia) {
                    throw new Error('Este navegador no permite acceder a la cámara.');
                }

                const camaras = await Html5Qrcode.getCameras();
                if (desmontando) {
                    return;
                }
                if (camaras.length === 0) {
                    setError('No se encontró una cámara disponible en este dispositivo.');
                    return;
                }

                inicioScanner = scanner.start(
                    { facingMode: 'environment' },
                    { fps: 10, qrbox: { width: 280, height: 120 } },
                    (codigo) => {
                        if (desmontando || codigoProcesado) {
                            return;
                        }
                        codigoProcesado = true;
                        onClose();
                        onScan(codigo);
                    },
                    () => undefined
                );
                await inicioScanner;
                if (desmontando) {
                    await detenerScanner();
                }
            } catch (err) {
                if (desmontando) {
                    return;
                }
                const errorNombre = err instanceof Error ? err.name : '';
                const detalle = err instanceof Error ? err.message : '';
                setError(
                    errorNombre === 'NotAllowedError' || /permission|denied/i.test(detalle)
                        ? 'Se negó el permiso para usar la cámara. Habilítalo en el navegador e inténtalo de nuevo.'
                        : detalle || 'No se pudo iniciar la cámara. Verifica que esté disponible y no esté en uso.'
                );
            }
        });

        return () => {
            desmontando = true;
            void detenerScanner().catch((err: unknown) => {
                console.error('No se pudo detener correctamente el escáner:', err);
            });
        };
    }, [open, onClose, onScan, scannerId]);

    if (!open) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/60 p-4"
            role="presentation"
        >
            <section
                className="w-full max-w-lg rounded-2xl border border-arena bg-marfil p-5 shadow-xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="barcode-scanner-title"
            >
                <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 id="barcode-scanner-title" className="text-sm font-semibold text-carbon">
                        Escanear código de barras
                    </h2>
                    <button
                        type="button"
                        onClick={() => {
                            setError('');
                            onClose();
                        }}
                        aria-label="Cerrar lector de código de barras"
                        className="rounded-lg border border-arena p-2 text-cafe hover:bg-crema"
                    >
                        <X size={16} />
                    </button>
                </div>
                <div id={scannerId} className="w-full overflow-hidden rounded-lg" />
                {error && (
                    <p className="mt-3 rounded-lg bg-vino-bg p-3 text-xs text-vino" role="alert">
                        {error}
                    </p>
                )}
            </section>
        </div>
    );
}
