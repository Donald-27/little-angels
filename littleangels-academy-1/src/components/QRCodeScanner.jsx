import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Camera, X, CheckCircle, XCircle, Scan, Upload, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { toast } from 'sonner';

const QRCodeScanner = ({ onScan, onClose, mode = 'checkin' }) => {
  const [scanning, setScanning] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const scannerRef = useRef(null);
  const html5QrcodeScanner = useRef(null);

  useEffect(() => {
    if (scanning && scannerRef.current) {
      html5QrcodeScanner.current = new Html5QrcodeScanner(
        "qr-reader",
        { 
          fps: 10, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0
        },
        false
      );

      html5QrcodeScanner.current.render(onScanSuccess, onScanError);
    }

    return () => {
      if (html5QrcodeScanner.current) {
        html5QrcodeScanner.current.clear().catch(error => {
          console.error("Failed to clear scanner", error);
        });
      }
    };
  }, [scanning]);

  const onScanSuccess = async (decodedText, decodedResult) => {
    try {
      const data = JSON.parse(decodedText);
      setScannedData(data);
      
      if (onScan) {
        const result = await onScan(data, mode);
        setScanResult(result);
        
        if (result && result.success) {
          toast.success(result.message || `Student ${mode === 'checkin' ? 'checked in' : 'checked out'} successfully!`);
        } else if (result && !result.success) {
          toast.error(result.message || 'Failed to process QR code');
        }
      }

      if (html5QrcodeScanner.current) {
        html5QrcodeScanner.current.clear();
      }
      setScanning(false);
    } catch (error) {
      console.error('Invalid QR code data:', error);
      toast.error('Invalid QR code format');
      setScanResult({ success: false, message: 'Invalid QR code format' });
      setScanning(false);
    }
  };

  const onScanError = (errorMessage) => {
  };

  const startScanning = () => {
    setScanning(true);
    setScanResult(null);
    setScannedData(null);
  };

  const stopScanning = () => {
    if (html5QrcodeScanner.current) {
      html5QrcodeScanner.current.clear();
    }
    setScanning(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <Card className="w-full max-w-2xl mx-4 bg-white dark:bg-gray-800">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Scan className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-xl">
                  QR Code {mode === 'checkin' ? 'Check-In' : 'Check-Out'}
                </CardTitle>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Scan student QR code to mark attendance
                </p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClose}
              className="hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {!scanning && !scanResult && (
            <div className="text-center py-8">
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <Camera className="w-16 h-16 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Ready to Scan</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Click the button below to start scanning QR codes
              </p>
              <Button 
                onClick={startScanning}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-8 py-3 text-lg"
              >
                <Camera className="w-5 h-5 mr-2" />
                Start Scanning
              </Button>
            </div>
          )}

          {scanning && (
            <div>
              <div id="qr-reader" ref={scannerRef} className="w-full"></div>
              <div className="mt-4 text-center">
                <Button 
                  variant="outline" 
                  onClick={stopScanning}
                  className="border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel Scanning
                </Button>
              </div>
            </div>
          )}

          {scanResult && (
            <div className="text-center py-8">
              {scanResult.success ? (
                <>
                  <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-16 h-16 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-green-600 dark:text-green-400 mb-2">
                    {mode === 'checkin' ? 'Check-In' : 'Check-Out'} Successful!
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-2">
                    <strong>{scannedData?.student_name}</strong>
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                    Student ID: {scannedData?.student_id}
                  </p>
                  <div className="flex gap-3 justify-center">
                    <Button 
                      onClick={startScanning}
                      className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
                    >
                      Scan Another
                    </Button>
                    <Button variant="outline" onClick={onClose}>
                      Done
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-red-500 to-orange-600 rounded-full flex items-center justify-center">
                    <XCircle className="w-16 h-16 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-red-600 dark:text-red-400 mb-2">
                    Scan Failed
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    {scanResult.message || 'Unable to process QR code'}
                  </p>
                  <div className="flex gap-3 justify-center">
                    <Button 
                      onClick={startScanning}
                      className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
                    >
                      Try Again
                    </Button>
                    <Button variant="outline" onClick={onClose}>
                      Cancel
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
              <div className="text-sm text-blue-800 dark:text-blue-200">
                <p className="font-semibold mb-1">Scanning Tips:</p>
                <ul className="list-disc list-inside space-y-1 text-blue-700 dark:text-blue-300">
                  <li>Ensure good lighting for accurate scanning</li>
                  <li>Hold the QR code steady within the frame</li>
                  <li>Keep the camera at a distance of 10-15cm</li>
                  <li>Make sure the QR code is clean and not damaged</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QRCodeScanner;
