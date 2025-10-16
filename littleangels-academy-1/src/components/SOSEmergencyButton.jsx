import React, { useState, useEffect } from 'react';
import { AlertTriangle, X, Phone, MapPin, Clock, Shield, Radio } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { toast } from 'sonner';
import { safetyMonitoringService } from '../services/safetyMonitoringService';

const SOSEmergencyButton = ({ driverId, vehicleId, routeId, schoolId, onClose }) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [description, setDescription] = useState('');
  const [emergencyType, setEmergencyType] = useState('');

  useEffect(() => {
    getCurrentLocation();
  }, []);

  useEffect(() => {
    if (showConfirm && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
    if (countdown === 0 && showConfirm) {
      handleSendSOS();
    }
  }, [showConfirm, countdown]);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          toast.error('Unable to get current location');
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const handleSendSOS = async () => {
    if (!currentLocation) {
      toast.error('Location not available. Please try again.');
      return;
    }

    setSendingAlert(true);

    try {
      const fullDescription = `${emergencyType ? emergencyType + ': ' : ''}${description || 'SOS Emergency Alert'}`;
      
      const result = await safetyMonitoringService.sendSOSAlert(
        driverId,
        vehicleId,
        routeId,
        schoolId,
        currentLocation,
        fullDescription
      );

      if (result.success) {
        toast.success('🚨 SOS Alert Sent! Emergency services notified.');
        if (window.navigator.vibrate) {
          window.navigator.vibrate([200, 100, 200, 100, 200]);
        }
        setTimeout(() => {
          if (onClose) onClose();
        }, 2000);
      } else {
        toast.error('Failed to send SOS alert. Please try again.');
      }
    } catch (error) {
      console.error('SOS alert error:', error);
      toast.error('An error occurred. Please call emergency services directly.');
    } finally {
      setSendingAlert(false);
      setShowConfirm(false);
      setCountdown(5);
    }
  };

  const activateSOS = () => {
    setShowConfirm(true);
    setCountdown(5);
  };

  const cancelSOS = () => {
    setShowConfirm(false);
    setCountdown(5);
  };

  if (showConfirm) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <Card className="w-full max-w-md mx-4 border-4 border-red-500 shadow-2xl animate-pulse">
          <CardHeader className="bg-gradient-to-r from-red-600 to-orange-600 text-white">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white rounded-full">
                <AlertTriangle className="w-8 h-8 text-red-600 animate-bounce" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold">SOS EMERGENCY ALERT</CardTitle>
                <p className="text-red-100 text-sm mt-1">Sending in {countdown} seconds...</p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-4">
            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border-2 border-red-200 dark:border-red-800">
              <p className="text-center text-red-800 dark:text-red-200 font-semibold">
                Emergency services and school administration will be notified immediately!
              </p>
            </div>

            {currentLocation && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-sm text-blue-800 dark:text-blue-200">
                  <MapPin className="w-4 h-4" />
                  <span className="font-medium">Current Location:</span>
                </div>
                <p className="text-xs text-blue-700 dark:text-blue-300 ml-6">
                  {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-400 ml-6">
                  Accuracy: ±{Math.round(currentLocation.accuracy)}m
                </p>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Emergency Type
              </label>
              <select
                value={emergencyType}
                onChange={(e) => setEmergencyType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-white dark:bg-gray-800"
              >
                <option value="">Select type...</option>
                <option value="Accident">Vehicle Accident</option>
                <option value="Breakdown">Vehicle Breakdown</option>
                <option value="Medical">Medical Emergency</option>
                <option value="Security">Security Threat</option>
                <option value="Fire">Fire Emergency</option>
                <option value="Other">Other Emergency</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Description (Optional)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the emergency..."
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-white dark:bg-gray-800"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={cancelSOS}
                variant="outline"
                className="flex-1 border-2 border-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                disabled={sendingAlert}
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button
                onClick={handleSendSOS}
                className="flex-1 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold"
                disabled={sendingAlert}
              >
                {sendingAlert ? (
                  <>
                    <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Radio className="w-4 h-4 mr-2" />
                    Send Now
                  </>
                )}
              </Button>
            </div>

            <div className="text-center pt-2">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                <Phone className="w-3 h-3 inline mr-1" />
                Or call emergency services: <strong>911</strong>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="relative">
      <Button
        onClick={activateSOS}
        className="relative w-full sm:w-auto bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white font-bold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 group"
        size="lg"
      >
        <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 rounded-md transition-opacity" />
        <Shield className="w-5 h-5 mr-2 animate-pulse" />
        <span className="text-lg">SOS EMERGENCY</span>
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping" />
      </Button>
      
      <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
        Press for emergency assistance
      </p>
    </div>
  );
};

export default SOSEmergencyButton;
