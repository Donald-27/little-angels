import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, Share2, QrCode as QrCodeIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { toast } from 'sonner';

const StudentQRCode = ({ student, size = 300 }) => {
  const canvasRef = useRef(null);
  const qrDataRef = useRef(null);

  useEffect(() => {
    if (student && canvasRef.current) {
      generateQRCode();
    }
  }, [student, size]);

  const generateQRCode = async () => {
    const qrData = {
      student_id: student.student_id,
      id: student.id,
      student_name: student.name,
      grade: student.grade,
      class: student.class,
      qr_code: student.qr_code,
      timestamp: new Date().toISOString()
    };

    qrDataRef.current = qrData;

    try {
      await QRCode.toCanvas(canvasRef.current, JSON.stringify(qrData), {
        width: size,
        margin: 2,
        color: {
          dark: '#1e293b',
          light: '#ffffff'
        },
        errorCorrectionLevel: 'H'
      });
    } catch (error) {
      console.error('Error generating QR code:', error);
      toast.error('Failed to generate QR code');
    }
  };

  const downloadQRCode = () => {
    if (canvasRef.current) {
      const url = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `${student.student_id}_QR_Code.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('QR code downloaded successfully');
    }
  };

  const printQRCode = () => {
    if (canvasRef.current) {
      const printWindow = window.open('', '_blank');
      const qrImage = canvasRef.current.toDataURL('image/png');
      
      printWindow.document.write(`
        <html>
          <head>
            <title>Student QR Code - ${student.name}</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 20px;
              }
              .qr-container {
                text-align: center;
                border: 2px solid #1e293b;
                padding: 20px;
                border-radius: 10px;
                margin: 20px;
              }
              .student-info {
                margin-bottom: 20px;
              }
              .student-info h2 {
                margin: 10px 0;
                color: #1e293b;
              }
              .student-info p {
                margin: 5px 0;
                color: #64748b;
              }
              img {
                max-width: ${size}px;
              }
              .footer {
                margin-top: 20px;
                font-size: 12px;
                color: #94a3b8;
              }
              @media print {
                .no-print { display: none; }
              }
            </style>
          </head>
          <body>
            <div class="qr-container">
              <div class="student-info">
                <h2>${student.name}</h2>
                <p><strong>Student ID:</strong> ${student.student_id}</p>
                <p><strong>Grade:</strong> ${student.grade} | <strong>Class:</strong> ${student.class}</p>
              </div>
              <img src="${qrImage}" alt="Student QR Code" />
              <div class="footer">
                <p>Little Angels Academy Transport System</p>
                <p>Generated on: ${new Date().toLocaleDateString()}</p>
              </div>
            </div>
          </body>
        </html>
      `);
      
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  };

  const shareQRCode = async () => {
    if (canvasRef.current) {
      try {
        const blob = await new Promise((resolve) => {
          canvasRef.current.toBlob(resolve, 'image/png');
        });
        
        const file = new File([blob], `${student.student_id}_QR.png`, { type: 'image/png' });
        
        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `QR Code - ${student.name}`,
            text: `Student QR Code for ${student.name} (${student.student_id})`
          });
          toast.success('QR code shared successfully');
        } else {
          downloadQRCode();
        }
      } catch (error) {
        console.error('Error sharing QR code:', error);
        toast.error('Unable to share. QR code downloaded instead.');
        downloadQRCode();
      }
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="border-b">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
            <QrCodeIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <CardTitle className="text-xl">Student QR Code</CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {student?.name}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <div className="flex flex-col items-center gap-6">
          <div className="p-4 bg-white dark:bg-gray-900 rounded-xl shadow-lg">
            <canvas ref={canvasRef} className="rounded-lg" />
          </div>

          <div className="w-full space-y-2 text-center">
            <div className="flex items-center justify-center gap-2">
              <Badge variant="outline" className="text-sm">
                ID: {student?.student_id}
              </Badge>
              <Badge variant="outline" className="text-sm">
                {student?.grade} - {student?.class}
              </Badge>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              QR Code: {student?.qr_code}
            </p>
          </div>

          <div className="flex gap-2 w-full">
            <Button 
              onClick={downloadQRCode} 
              variant="outline" 
              className="flex-1"
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
            <Button 
              onClick={printQRCode} 
              variant="outline" 
              className="flex-1"
            >
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
            <Button 
              onClick={shareQRCode} 
              variant="outline" 
              className="flex-1"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>

          <div className="w-full p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-800 dark:text-blue-200 text-center">
              <strong>Usage:</strong> This QR code can be scanned during bus check-in/check-out to automatically mark student attendance
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StudentQRCode;
