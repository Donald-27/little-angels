import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

class QRAttendanceService {
  async checkInStudent(qrData, routeId, vehicleId, driverId, mode = 'checkin') {
    try {
      if (!qrData || !qrData.id || !qrData.student_id) {
        return { 
          success: false, 
          message: 'Invalid QR code data' 
        };
      }

      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('*')
        .eq('id', qrData.id)
        .single();

      if (studentError || !student) {
        return { 
          success: false, 
          message: 'Student not found' 
        };
      }

      const now = new Date();
      const today = now.toISOString().split('T')[0];

      if (mode === 'checkin') {
        const { data, error } = await supabase
          .from('attendance')
          .insert({
            student_id: student.id,
            date: today,
            status: 'present',
            check_in_time: now.toISOString(),
            route_id: routeId,
            vehicle_id: vehicleId,
            recorded_by: driverId,
            school_id: student.school_id,
            metadata: {
              method: 'qr_scan',
              scanned_at: now.toISOString(),
              qr_code: qrData.qr_code
            }
          })
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            return { 
              success: false, 
              message: 'Student already checked in today' 
            };
          }
          throw error;
        }

        await this.notifyParent(student.id, 'checkin', {
          time: now.toISOString(),
          route_id: routeId,
          driver_id: driverId
        });

        return {
          success: true,
          message: 'Student checked in successfully',
          data: { student, attendance: data }
        };
      } else {
        const { data: attendance, error: findError } = await supabase
          .from('attendance')
          .select('*')
          .eq('student_id', student.id)
          .eq('date', today)
          .single();

        if (findError || !attendance) {
          return { 
            success: false, 
            message: 'No check-in record found for today' 
          };
        }

        const { data, error } = await supabase
          .from('attendance')
          .update({
            check_out_time: now.toISOString(),
            updated_at: now.toISOString()
          })
          .eq('id', attendance.id)
          .select()
          .single();

        if (error) throw error;

        await this.notifyParent(student.id, 'checkout', {
          time: now.toISOString(),
          route_id: routeId,
          driver_id: driverId
        });

        return {
          success: true,
          message: 'Student checked out successfully',
          data: { student, attendance: data }
        };
      }
    } catch (error) {
      console.error('QR attendance error:', error);
      return {
        success: false,
        message: error.message || 'An error occurred during check-in/out'
      };
    }
  }

  async notifyParent(studentId, type, metadata) {
    try {
      const { data: student } = await supabase
        .from('students')
        .select('parent_id, name, school_id')
        .eq('id', studentId)
        .single();

      if (!student || !student.parent_id) return;

      const message = type === 'checkin' 
        ? `${student.name} has been picked up and is on the bus`
        : `${student.name} has been dropped off safely`;

      await supabase
        .from('notifications')
        .insert({
          recipient_id: student.parent_id,
          title: type === 'checkin' ? 'Student Picked Up' : 'Student Dropped Off',
          message: message,
          type: 'success',
          school_id: student.school_id,
          metadata: {
            student_id: studentId,
            attendance_type: type,
            ...metadata
          }
        });
    } catch (error) {
      console.error('Error notifying parent:', error);
    }
  }

  async getStudentQRData(studentId) {
    try {
      const { data: student, error } = await supabase
        .from('students')
        .select('id, student_id, name, grade, class, qr_code')
        .eq('id', studentId)
        .single();

      if (error) throw error;
      return student;
    } catch (error) {
      console.error('Error getting student QR data:', error);
      return null;
    }
  }

  async getTodayAttendance(routeId) {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('attendance')
        .select(`
          *,
          student:students(id, student_id, name, grade, class, photo)
        `)
        .eq('route_id', routeId)
        .eq('date', today)
        .order('check_in_time', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting today attendance:', error);
      return [];
    }
  }

  async getAttendanceStats(routeId, dateRange = 7) {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - dateRange);

      const { data, error } = await supabase
        .from('attendance')
        .select('date, status, student_id')
        .eq('route_id', routeId)
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0]);

      if (error) throw error;

      const stats = {
        totalDays: dateRange,
        totalCheckIns: data.filter(a => a.status === 'present').length,
        averageDaily: 0,
        uniqueStudents: new Set(data.map(a => a.student_id)).size
      };

      stats.averageDaily = stats.totalCheckIns / dateRange;

      return stats;
    } catch (error) {
      console.error('Error getting attendance stats:', error);
      return {
        totalDays: dateRange,
        totalCheckIns: 0,
        averageDaily: 0,
        uniqueStudents: 0
      };
    }
  }

  generateQRCodeForStudent(student) {
    return {
      student_id: student.student_id,
      id: student.id,
      student_name: student.name,
      grade: student.grade,
      class: student.class,
      qr_code: student.qr_code,
      timestamp: new Date().toISOString()
    };
  }
}

export const qrAttendanceService = new QRAttendanceService();
export default qrAttendanceService;
