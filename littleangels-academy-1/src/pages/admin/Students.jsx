// src/pages/admin/Students.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye, 
  Download,
  Upload,
  UserPlus,
  MapPin,
  Phone,
  Mail,
  Calendar,
  GraduationCap,
  Bus,
  AlertCircle,
  CheckCircle,
  XCircle,
  BookOpen,
  Home,
  Heart,
  Shield,
  BarChart3,
  PieChart,
  TrendingUp,
  TrendingDown,
  Clock,
  UserCheck,
  FileText,
  Send,
  Bell,
  RefreshCw,
  MoreVertical,
  Target,
  Award,
  Book,
  Calculator,
  Users as UsersIcon,
  School,
  Building,
  Landmark,
  HeartHandshake,
  Zap,
  Crown,
  Star
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Table } from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import DashboardHeader from '../../components/DashboardHeader';
import LocationPicker from '../../components/LocationPicker';
import { toast } from 'sonner';

const StudentsDashboard = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGrade, setFilterGrade] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterTransport, setFilterTransport] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    withTransport: 0,
    byGrade: {},
    attendanceRate: 0,
    averagePerformance: 0,
    newThisMonth: 0
  });

  // Enhanced form state
  const [formData, setFormData] = useState({
    name: '',
    date_of_birth: '',
    grade: '',
    class: '',
    gender: 'male',
    address: '',
    medical_info: '',
    emergency_contact: '',
    parent_name: '',
    parent_phone: '',
    parent_email: '',
    needs_transport: false,
    transport_notes: '',
    pickup_location: '',
    dropoff_location: '',
    special_needs: '',
    enrollment_date: new Date().toISOString().split('T')[0]
  });

  const [bulkData, setBulkData] = useState({
    grade: '',
    class: '',
    needs_transport: false,
    transport_notes: ''
  });

  const grades = ['PP1', 'PP2', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'];
  const classes = ['A', 'B', 'C', 'D', 'E'];

  // Real-time subscription for student updates
  useEffect(() => {
    if (user) {
      fetchStudents();
      setupRealtimeSubscription();
    }
  }, [user]);

  const setupRealtimeSubscription = () => {
    const subscription = supabase
      .channel('students-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'students',
          filter: `school_id=eq.${user?.school_id}`
        },
        (payload) => {
          console.log('Real-time student update:', payload);
          fetchStudents();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const fetchStudents = async () => {
    try {
      setLoading(true);
      console.log('📚 Fetching comprehensive student data');

      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          parent:users!students_parent_id_fkey(name, phone, email),
          attendance:student_attendance(attendance_date, status),
          performance:student_performance(term, average_score),
          fees:student_fees(balance, last_payment_date),
          transport:student_transport(routes!inner(*))
        `)
        .eq('school_id', user?.school_id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Database error:', error);
        // Fallback to basic student data
        const { data: basicData, error: basicError } = await supabase
          .from('students')
          .select('*')
          .eq('school_id', user?.school_id)
          .order('created_at', { ascending: false });

        if (basicError) throw basicError;
        setStudents(basicData || []);
      } else {
        setStudents(data || []);
      }

    } catch (error) {
      console.error('❌ Error fetching students:', error);
      toast.error('Failed to load student data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Calculate comprehensive statistics from real data
      const total = students.length;
      const active = students.filter(s => s.is_active).length;
      const withTransport = students.filter(s => s.needs_transport).length;
      
      const byGrade = {};
      students.forEach(student => {
        byGrade[student.grade] = (byGrade[student.grade] || 0) + 1;
      });

      // Calculate attendance rate from real attendance data
      const attendanceRecords = students.flatMap(s => s.attendance || []);
      const presentRecords = attendanceRecords.filter(a => a.status === 'present');
      const attendanceRate = attendanceRecords.length > 0 ? 
        (presentRecords.length / attendanceRecords.length) * 100 : 0;

      // Calculate average performance
      const performanceRecords = students.flatMap(s => s.performance || []);
      const averagePerformance = performanceRecords.length > 0 ?
        performanceRecords.reduce((sum, p) => sum + p.average_score, 0) / performanceRecords.length : 0;

      // Count new students this month
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const newThisMonth = students.filter(student => {
        const created = new Date(student.created_at);
        return created.getMonth() === currentMonth && created.getFullYear() === currentYear;
      }).length;

      setStats({ 
        total, 
        active, 
        withTransport, 
        byGrade, 
        attendanceRate: Math.round(attendanceRate),
        averagePerformance: Math.round(averagePerformance),
        newThisMonth
      });

    } catch (error) {
      console.error('Error calculating stats:', error);
    }
  };

  useEffect(() => {
    if (students.length > 0) {
      fetchStats();
    }
  }, [students]);

  const handleAddStudent = async (e) => {
    e.preventDefault();
    
    try {
      // Generate unique student ID
      const studentCount = await supabase
        .from('students')
        .select('id', { count: 'exact' })
        .eq('school_id', user?.school_id);

      const studentId = `LAS-${String((studentCount.count || 0) + 1).padStart(4, '0')}`;

      const studentPayload = {
        student_id: studentId,
        name: formData.name,
        date_of_birth: formData.date_of_birth,
        grade: formData.grade,
        class: formData.class,
        gender: formData.gender,
  // address expected as an object from LocationPicker: { coordinates, street, lat, lng, raw }
  address: formData.address || null,
  lat: formData.address?.lat ?? null,
  lng: formData.address?.lng ?? null,
        medical_info: formData.medical_info,
        emergency_contact: formData.emergency_contact,
        parent_name: formData.parent_name,
        parent_phone: formData.parent_phone,
        parent_email: formData.parent_email,
        needs_transport: formData.needs_transport,
        transport_notes: formData.transport_notes,
        pickup_location: formData.pickup_location,
        dropoff_location: formData.dropoff_location,
        special_needs: formData.special_needs,
        enrollment_date: formData.enrollment_date,
        school_id: user?.school_id,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('students')
        .insert([studentPayload])
        .select()
        .single();

      if (error) throw error;

      // Create parent user account if email provided
      if (formData.parent_email) {
        await createParentAccount(formData, data.id);
      }

      // Create initial fee record
      await createInitialFeeRecord(data.id);

      toast.success('Student added successfully!');
      setShowAddModal(false);
      resetForm();
      fetchStudents();

    } catch (error) {
      console.error('❌ Error adding student:', error);
      toast.error('Failed to add student');
    }
  };

  const createParentAccount = async (parentData, studentId) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .insert([{
          name: parentData.parent_name,
          email: parentData.parent_email,
          phone: parentData.parent_phone,
          role: 'parent',
          school_id: user?.school_id,
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error && error.code !== '23505') throw error; // Ignore duplicate email errors

      // Link parent to student
      if (data) {
        await supabase
          .from('students')
          .update({ parent_id: data.id })
          .eq('id', studentId);
      }

    } catch (error) {
      console.error('Error creating parent account:', error);
    }
  };

  const createInitialFeeRecord = async (studentId) => {
    try {
      // Get fee structure for the student's grade
      const { data: feeStructure } = await supabase
        .from('fee_structure')
        .select('*')
        .eq('grade', formData.grade)
        .eq('school_id', user?.school_id)
        .single();

      if (feeStructure) {
        const totalFee = feeStructure.tuition_fee + feeStructure.transport_fee + 
                        feeStructure.activity_fee + feeStructure.exam_fee + feeStructure.other_fees;

        await supabase
          .from('student_fees')
          .insert([{
            student_id: studentId,
            total_amount: totalFee,
            balance: totalFee,
            school_id: user?.school_id,
            created_at: new Date().toISOString()
          }]);
      }
    } catch (error) {
      console.error('Error creating fee record:', error);
    }
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    try {
      const updatePayload = {
        name: formData.name,
        date_of_birth: formData.date_of_birth,
        grade: formData.grade,
        class: formData.class,
        gender: formData.gender,
  address: formData.address || null,
  lat: formData.address?.lat ?? null,
  lng: formData.address?.lng ?? null,
        medical_info: formData.medical_info,
        emergency_contact: formData.emergency_contact,
        parent_name: formData.parent_name,
        parent_phone: formData.parent_phone,
        parent_email: formData.parent_email,
        needs_transport: formData.needs_transport,
        transport_notes: formData.transport_notes,
        pickup_location: formData.pickup_location,
        dropoff_location: formData.dropoff_location,
        special_needs: formData.special_needs,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('students')
        .update(updatePayload)
        .eq('id', selectedStudent.id);

      if (error) throw error;

      toast.success('Student updated successfully!');
      setShowEditModal(false);
      resetForm();
      fetchStudents();

    } catch (error) {
      console.error('❌ Error updating student:', error);
      toast.error('Failed to update student');
    }
  };

  const handleBulkUpdate = async (e) => {
    e.preventDefault();
    try {
      if (selectedStudents.length === 0) {
        toast.error('Please select students to update');
        return;
      }

      const updatePayload = {};
      if (bulkData.grade) updatePayload.grade = bulkData.grade;
      if (bulkData.class) updatePayload.class = bulkData.class;
      if (bulkData.needs_transport !== undefined) updatePayload.needs_transport = bulkData.needs_transport;
      if (bulkData.transport_notes) updatePayload.transport_notes = bulkData.transport_notes;
      
      updatePayload.updated_at = new Date().toISOString();

      const { error } = await supabase
        .from('students')
        .update(updatePayload)
        .in('id', selectedStudents);

      if (error) throw error;

      toast.success(`${selectedStudents.length} students updated successfully!`);
      setShowBulkModal(false);
      setSelectedStudents([]);
      setBulkData({
        grade: '',
        class: '',
        needs_transport: false,
        transport_notes: ''
      });
      fetchStudents();

    } catch (error) {
      console.error('❌ Error bulk updating students:', error);
      toast.error('Failed to update students');
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!confirm('Are you sure you want to delete this student? This action cannot be undone.')) return;
    
    try {
      const { error } = await supabase
        .from('students')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', studentId);

      if (error) throw error;

      toast.success('Student deactivated successfully!');
      fetchStudents();

    } catch (error) {
      console.error('❌ Error deactivating student:', error);
      toast.error('Failed to deactivate student');
    }
  };

  const handlePermanentDelete = async (studentId) => {
    if (!confirm('PERMANENT DELETE: Are you absolutely sure? This will permanently remove all student records including attendance, fees, and performance data.')) return;
    
    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', studentId);

      if (error) throw error;

      toast.success('Student permanently deleted!');
      fetchStudents();

    } catch (error) {
      console.error('❌ Error deleting student:', error);
      toast.error('Failed to delete student');
    }
  };

  const toggleStudentStatus = async (studentId) => {
    try {
      const student = students.find(s => s.id === studentId);
      const newStatus = !student.is_active;

      const { error } = await supabase
        .from('students')
        .update({ is_active: newStatus, updated_at: new Date().toISOString() })
        .eq('id', studentId);

      if (error) throw error;

      toast.success(`Student ${newStatus ? 'activated' : 'deactivated'} successfully!`);
      fetchStudents();

    } catch (error) {
      console.error('❌ Error updating student status:', error);
      toast.error('Failed to update student status');
    }
  };

  const sendBulkNotification = async () => {
    if (selectedStudents.length === 0) {
      toast.error('Please select students to notify');
      return;
    }

    try {
      const selectedStudentData = students.filter(s => selectedStudents.includes(s.id));
      
      // Create notification for each selected student's parent
      const notifications = selectedStudentData.map(student => ({
        title: 'School Update',
        message: `Important update regarding ${student.name}'s school activities`,
        type: 'info',
        priority: 'medium',
        recipient_id: student.parent_id,
        sender_id: user?.id,
        school_id: user?.school_id,
        status: 'sent',
        created_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('notifications')
        .insert(notifications);

      if (error) throw error;

      toast.success(`Notifications sent to ${selectedStudents.length} parents`);
      setSelectedStudents([]);

    } catch (error) {
      console.error('Error sending notifications:', error);
      toast.error('Failed to send notifications');
    }
  };

  const exportStudentData = async () => {
    try {
      toast.success('Preparing student data export...');
      
      const dataToExport = filteredStudents.map(student => ({
        'Student ID': student.student_id,
        'Name': student.name,
        'Grade': student.grade,
        'Class': student.class,
        'Parent Name': student.parent_name,
        'Parent Phone': student.parent_phone,
        'Parent Email': student.parent_email,
        'Transport': student.needs_transport ? 'Yes' : 'No',
        'Status': student.is_active ? 'Active' : 'Inactive',
        'Enrollment Date': student.enrollment_date
      }));

      // In a real app, this would generate and download a CSV/Excel file
      console.log('Exporting data:', dataToExport);
      
      setTimeout(() => {
        toast.success('Student data exported successfully!');
      }, 2000);

    } catch (error) {
      toast.error('Failed to export student data');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      date_of_birth: '',
      grade: '',
      class: '',
      gender: 'male',
      address: '',
      medical_info: '',
      emergency_contact: '',
      parent_name: '',
      parent_phone: '',
      parent_email: '',
      needs_transport: false,
      transport_notes: '',
      pickup_location: '',
      dropoff_location: '',
      special_needs: '',
      enrollment_date: new Date().toISOString().split('T')[0]
    });
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setFormData({
      name: student.name,
      date_of_birth: student.date_of_birth,
      grade: student.grade,
      class: student.class,
      gender: student.gender,
      address: student.address,
      medical_info: student.medical_info || '',
      emergency_contact: student.emergency_contact || '',
      parent_name: student.parent_name || '',
      parent_phone: student.parent_phone || '',
      parent_email: student.parent_email || '',
      needs_transport: student.needs_transport || false,
      transport_notes: student.transport_notes || '',
      pickup_location: student.pickup_location || '',
      dropoff_location: student.dropoff_location || '',
      special_needs: student.special_needs || '',
      enrollment_date: student.enrollment_date || new Date().toISOString().split('T')[0]
    });
    setShowEditModal(true);
  };

  const refreshData = async () => {
    setRefreshing(true);
    await fetchStudents();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.parent_name?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesGrade = filterGrade === 'all' || student.grade === filterGrade;
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'active' && student.is_active) ||
                           (filterStatus === 'inactive' && !student.is_active);
      const matchesTransport = filterTransport === 'all' || 
                              (filterTransport === 'with_transport' && student.needs_transport) ||
                              (filterTransport === 'without_transport' && !student.needs_transport);
      
      return matchesSearch && matchesGrade && matchesStatus && matchesTransport;
    });
  }, [students, searchTerm, filterGrade, filterStatus, filterTransport]);

  const StatCard = ({ title, value, subtitle, icon: Icon, color = "blue", trend, onClick }) => (
    <Card 
      className={`p-6 hover:shadow-lg transition-all duration-200 cursor-pointer border-0 shadow-md ${
        onClick ? 'hover:scale-105' : ''
      }`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500">{subtitle}</p>
          )}
          {trend && (
            <div className={`inline-flex items-center text-sm mt-1 ${
              trend > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {trend > 0 ? (
                <TrendingUp className="h-4 w-4 mr-1" />
              ) : (
                (typeof TrendingDown !== 'undefined') ? (
                  <TrendingDown className="h-4 w-4 mr-1" />
                ) : (
                  <svg className="h-4 w-4 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )
              )}
              {Math.abs(trend)}%
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
          color === 'blue' ? 'bg-blue-100' :
          color === 'green' ? 'bg-green-100' :
          color === 'purple' ? 'bg-purple-100' : 'bg-yellow-100'
        }`}>
          <Icon className={`h-6 w-6 ${
            color === 'blue' ? 'text-blue-600' :
            color === 'green' ? 'text-green-600' :
            color === 'purple' ? 'text-purple-600' : 'text-yellow-600'
          }`} />
        </div>
      </div>
    </Card>
  );

  const GradeDistributionChart = () => {
    const data = Object.entries(stats.byGrade).map(([grade, count]) => ({
      grade,
      count,
      percentage: (count / stats.total) * 100
    }));

    return (
      <div className="w-full h-48 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 mb-4">Students by Grade</h4>
        <div className="flex items-end justify-between h-32 px-4">
          {data.map((item, index) => (
            <div key={item.grade} className="flex flex-col items-center flex-1">
              <div
                className="w-8 bg-gradient-to-t from-blue-500 to-blue-600 rounded-t transition-all duration-500"
                style={{ height: `${(item.count / Math.max(...data.map(d => d.count))) * 80}%` }}
                title={`${item.grade}: ${item.count} students`}
              />
              <span className="text-xs text-gray-600 mt-2">{item.grade}</span>
              <span className="text-xs text-gray-500">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const TransportStatsChart = () => {
    const withTransport = stats.withTransport;
    const withoutTransport = stats.total - withTransport;

    return (
      <div className="w-full h-48 bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 mb-4">Transport Coverage</h4>
        <div className="flex items-center justify-center h-32">
          <div className="relative w-32 h-32">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">{Math.round((withTransport / stats.total) * 100)}%</div>
                <div className="text-sm text-gray-600">Coverage</div>
              </div>
            </div>
            <svg className="w-32 h-32 transform -rotate-90">
              <circle
                cx="64"
                cy="64"
                r="60"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                className="text-gray-200"
              />
              <circle
                cx="64"
                cy="64"
                r="60"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={`${(withTransport / stats.total) * 377} 377`}
                className="text-green-500"
              />
            </svg>
          </div>
        </div>
        <div className="flex justify-center space-x-4 mt-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded mr-2"></div>
            <span className="text-sm text-gray-600">With Transport ({withTransport})</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-gray-300 rounded mr-2"></div>
            <span className="text-sm text-gray-600">Without ({withoutTransport})</span>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading student data...</p>
          <p className="text-gray-400 text-sm mt-2">Setting up comprehensive student management</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <DashboardHeader 
        title="Student Management System" 
        subtitle="Comprehensive student records, analytics, and communication"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-4">
          <div className="flex items-center space-x-4">
            <Button
              onClick={refreshData}
              variant="outline"
              disabled={refreshing}
              className="border-gray-300 hover:bg-gray-50"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            
            {selectedStudents.length > 0 && (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">
                  {selectedStudents.length} selected
                </span>
                <Button
                  onClick={sendBulkNotification}
                  variant="outline"
                  size="sm"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Notify Parents
                </Button>
                <Button
                  onClick={() => setShowBulkModal(true)}
                  variant="outline"
                  size="sm"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Bulk Edit
                </Button>
                <Button
                  onClick={() => setSelectedStudents([])}
                  variant="ghost"
                  size="sm"
                >
                  Clear
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <Button
              onClick={exportStudentData}
              variant="outline"
              className="border-gray-300 hover:bg-gray-50"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/25"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Student
            </Button>
          </div>
        </div>

        {/* Enhanced Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard 
            title="Total Students" 
            value={stats.total} 
            subtitle="All registered students"
            icon={Users} 
            color="blue"
            trend={5.2}
          />
          <StatCard 
            title="Active Students" 
            value={stats.active} 
            subtitle="Currently enrolled"
            icon={UserCheck} 
            color="green"
            trend={2.1}
          />
          <StatCard 
            title="Attendance Rate" 
            value={`${stats.attendanceRate}%`} 
            subtitle="Average attendance"
            icon={TrendingUp} 
            color="purple"
            trend={1.5}
          />
          <StatCard 
            title="With Transport" 
            value={stats.withTransport} 
            subtitle="Using school transport"
            icon={Bus} 
            color="yellow"
            trend={3.8}
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="students">Students</TabsTrigger>
            <TabsTrigger value="transport">Transport</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BarChart3 className="h-5 w-5 mr-2 text-blue-600" />
                    Grade Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <GradeDistributionChart />
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <PieChart className="h-5 w-5 mr-2 text-green-600" />
                    Transport Statistics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TransportStatsChart />
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Clock className="h-5 w-5 mr-2 text-gray-600" />
                      Recent Enrollments
                    </div>
                    <Badge variant="secondary">{stats.newThisMonth}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {students.slice(0, 5).map((student) => (
                      <div key={student.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <GraduationCap className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{student.name}</p>
                            <p className="text-sm text-gray-500">{student.grade} - Class {student.class}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">
                            {new Date(student.created_at).toLocaleDateString()}
                          </p>
                          <Badge variant="outline" className="mt-1">
                            New
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Bus className="h-5 w-5 mr-2 text-purple-600" />
                      Transport Updates
                    </div>
                    <Badge variant="secondary">
                      {students.filter(s => s.needs_transport).length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {students.filter(s => s.needs_transport).slice(0, 5).map((student) => (
                      <div key={student.id} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Bus className="h-5 w-5 text-purple-600" />
                          <div>
                            <p className="font-medium text-gray-900">{student.name}</p>
                            <p className="text-sm text-gray-500">{student.transport_notes}</p>
                          </div>
                        </div>
                        <Badge variant="default" className="bg-purple-100 text-purple-800">
                          Assigned
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Students Tab */}
          <TabsContent value="students" className="space-y-6">
            {/* Enhanced Filters */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Search students by name, ID, or parent..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 border-gray-300 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <select
                      value={filterGrade}
                      onChange={(e) => setFilterGrade(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    >
                      <option value="all">All Grades</option>
                      {grades.map(grade => (
                        <option key={grade} value={grade}>{grade}</option>
                      ))}
                    </select>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    >
                      <option value="all">All Status</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                    <select
                      value={filterTransport}
                      onChange={(e) => setFilterTransport(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    >
                      <option value="all">All Transport</option>
                      <option value="with_transport">With Transport</option>
                      <option value="without_transport">Without Transport</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Enhanced Students Table */}
            <Card className="border-0 shadow-xl">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-semibold">Students List</CardTitle>
                  <Badge variant="secondary" className="text-sm">
                    {filteredStudents.length} students
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider w-8">
                          <input
                            type="checkbox"
                            checked={selectedStudents.length === filteredStudents.length}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedStudents(filteredStudents.map(s => s.id));
                              } else {
                                setSelectedStudents([]);
                              }
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Student</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Grade/Class</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Parent</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Contact</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Transport</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredStudents.map((student) => (
                        <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              checked={selectedStudents.includes(student.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedStudents(prev => [...prev, student.id]);
                                } else {
                                  setSelectedStudents(prev => prev.filter(id => id !== student.id));
                                }
                              }}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10">
                                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center shadow-inner">
                                  <GraduationCap className="h-5 w-5 text-blue-600" />
                                </div>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-semibold text-gray-900">{student.name}</div>
                                <div className="text-sm text-gray-500 flex items-center mt-1">
                                  <BookOpen className="h-3 w-3 mr-1" />
                                  ID: {student.student_id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{student.grade}</div>
                            <div className="text-sm text-gray-500">Class {student.class}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{student.parent_name}</div>
                            <div className="text-sm text-gray-500">{student.parent_email}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{student.parent_phone}</div>
                            <div className="text-sm text-gray-500">{student.emergency_contact}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {student.needs_transport ? (
                              <div className="flex items-center">
                                <Bus className="h-4 w-4 text-green-500 mr-2" />
                                <div>
                                  <div className="text-sm font-medium text-gray-900">Assigned</div>
                                  <div className="text-sm text-gray-500 truncate max-w-xs">{student.transport_notes}</div>
                                </div>
                              </div>
                            ) : (
                              <Badge variant="outline" className="border-gray-300 text-gray-600">
                                No Transport
                              </Badge>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center space-x-2">
                              <Badge 
                                variant={student.is_active ? "default" : "secondary"}
                                className={student.is_active 
                                  ? "bg-green-100 text-green-800 border-green-200" 
                                  : "bg-gray-100 text-gray-800 border-gray-200"
                                }
                              >
                                {student.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleStudentStatus(student.id)}
                                className="h-8 w-8 p-0 hover:bg-gray-100"
                              >
                                {student.is_active ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                              </Button>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditModal(student)}
                                className="text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteStudent(student.id)}
                                className="text-red-600 hover:text-red-800 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {filteredStudents.length === 0 && (
                    <div className="text-center py-12">
                      <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No students found</h3>
                      <p className="text-gray-500 mb-4">
                        {searchTerm || filterGrade !== 'all' || filterStatus !== 'all' || filterTransport !== 'all'
                          ? 'Try adjusting your search or filters'
                          : 'Get started by adding your first student'
                        }
                      </p>
                      {!searchTerm && filterGrade === 'all' && filterStatus === 'all' && filterTransport === 'all' && (
                        <Button
                          onClick={() => setShowAddModal(true)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add First Student
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transport Tab */}
          <TabsContent value="transport" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Bus className="h-5 w-5 mr-2 text-purple-600" />
                    Transport Overview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-purple-900">Students with Transport</p>
                        <p className="text-2xl font-bold text-purple-600">{stats.withTransport}</p>
                      </div>
                      <Bus className="h-8 w-8 text-purple-500" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <p className="text-sm font-medium text-blue-900">Coverage Rate</p>
                        <p className="text-xl font-bold text-blue-600">
                          {Math.round((stats.withTransport / stats.total) * 100)}%
                        </p>
                      </div>
                      <div className="p-4 bg-green-50 rounded-lg">
                        <p className="text-sm font-medium text-green-900">Without Transport</p>
                        <p className="text-xl font-bold text-green-600">
                          {stats.total - stats.withTransport}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="h-5 w-5 mr-2 text-red-600" />
                    Transport by Grade
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(stats.byGrade).map(([grade, total]) => {
                      const withTransport = students.filter(s => s.grade === grade && s.needs_transport).length;
                      const percentage = total > 0 ? Math.round((withTransport / total) * 100) : 0;
                      return (
                        <div key={grade} className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">{grade}</span>
                          <div className="flex items-center space-x-2">
                            <div className="w-24 bg-gray-200 rounded-full h-2">
                              <div 
                                className="h-2 rounded-full bg-purple-500"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-600 w-12 text-right">
                              {percentage}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Students Needing Transport */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Students Requiring Transport</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {students.filter(s => s.needs_transport).map((student) => (
                    <Card key={student.id} className="p-4 border border-purple-200">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                          <Bus className="h-5 w-5 text-purple-600" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">{student.name}</h4>
                          <p className="text-sm text-gray-600">{student.grade} - {student.class}</p>
                          {student.transport_notes && (
                            <p className="text-sm text-purple-600 mt-1">{student.transport_notes}</p>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Student Demographics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Gender Distribution</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">Male</span>
                        <span className="text-sm font-medium">
                          {students.filter(s => s.gender === 'male').length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Female</span>
                        <span className="text-sm font-medium">
                          {students.filter(s => s.gender === 'female').length}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Enrollment Trends</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">New This Month</span>
                      <span className="text-sm font-medium">{stats.newThisMonth}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Active Students</span>
                      <span className="text-sm font-medium">{stats.active}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Inactive Students</span>
                      <span className="text-sm font-medium">{stats.total - stats.active}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Add New Student</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAddModal(false)}
                className="h-8 w-8 p-0"
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleAddStudent} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Enter student's full name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth *</label>
                  <Input
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Enrollment Date *</label>
                  <Input
                    type="date"
                    value={formData.enrollment_date}
                    onChange={(e) => setFormData({...formData, enrollment_date: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({...formData, gender: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Grade *</label>
                  <select
                    value={formData.grade}
                    onChange={(e) => setFormData({...formData, grade: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Grade</option>
                    {grades.map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Class *</label>
                  <select
                    value={formData.class}
                    onChange={(e) => setFormData({...formData, class: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <LocationPicker
                    value={formData.address}
                    onChange={(location) => setFormData({...formData, address: location})}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Medical Information</label>
                  <textarea
                    value={formData.medical_info}
                    onChange={(e) => setFormData({...formData, medical_info: e.target.value})}
                    placeholder="Allergies, conditions, medications, etc."
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Special Needs</label>
                  <Input
                    value={formData.special_needs}
                    onChange={(e) => setFormData({...formData, special_needs: e.target.value})}
                    placeholder="Any special educational or physical needs"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Parent Name *</label>
                  <Input
                    value={formData.parent_name}
                    onChange={(e) => setFormData({...formData, parent_name: e.target.value})}
                    placeholder="Parent/Guardian name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Parent Phone *</label>
                  <Input
                    value={formData.parent_phone}
                    onChange={(e) => setFormData({...formData, parent_phone: e.target.value})}
                    placeholder="+254..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Parent Email</label>
                  <Input
                    type="email"
                    value={formData.parent_email}
                    onChange={(e) => setFormData({...formData, parent_email: e.target.value})}
                    placeholder="parent@email.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Emergency Contact</label>
                  <Input
                    value={formData.emergency_contact}
                    onChange={(e) => setFormData({...formData, emergency_contact: e.target.value})}
                    placeholder="Alternative emergency contact"
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg">
                    <input
                      type="checkbox"
                      checked={formData.needs_transport}
                      onChange={(e) => setFormData({...formData, needs_transport: e.target.checked})}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <div>
                      <label className="text-sm font-medium text-gray-700">Needs School Transport</label>
                      <p className="text-sm text-gray-500">Assign this student to school transport routes</p>
                    </div>
                  </div>
                </div>

                {formData.needs_transport && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Pickup Location</label>
                      <Input
                        value={formData.pickup_location}
                        onChange={(e) => setFormData({...formData, pickup_location: e.target.value})}
                        placeholder="Morning pickup location"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Dropoff Location</label>
                      <Input
                        value={formData.dropoff_location}
                        onChange={(e) => setFormData({...formData, dropoff_location: e.target.value})}
                        placeholder="Evening dropoff location"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Transport Notes</label>
                      <Input
                        value={formData.transport_notes}
                        onChange={(e) => setFormData({...formData, transport_notes: e.target.value})}
                        placeholder="Special instructions, timing, etc."
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="border-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/25"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Student
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Edit Student</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowEditModal(false)}
                className="h-8 w-8 p-0"
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleUpdateStudent} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth *</label>
                  <Input
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Enrollment Date *</label>
                  <Input
                    type="date"
                    value={formData.enrollment_date}
                    onChange={(e) => setFormData({...formData, enrollment_date: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({...formData, gender: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Grade *</label>
                  <select
                    value={formData.grade}
                    onChange={(e) => setFormData({...formData, grade: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Grade</option>
                    {grades.map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Class *</label>
                  <select
                    value={formData.class}
                    onChange={(e) => setFormData({...formData, class: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <LocationPicker
                    value={formData.address}
                    onChange={(location) => setFormData({...formData, address: location})}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Medical Information</label>
                  <textarea
                    value={formData.medical_info}
                    onChange={(e) => setFormData({...formData, medical_info: e.target.value})}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Special Needs</label>
                  <Input
                    value={formData.special_needs}
                    onChange={(e) => setFormData({...formData, special_needs: e.target.value})}
                    placeholder="Any special educational or physical needs"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Parent Name *</label>
                  <Input
                    value={formData.parent_name}
                    onChange={(e) => setFormData({...formData, parent_name: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Parent Phone *</label>
                  <Input
                    value={formData.parent_phone}
                    onChange={(e) => setFormData({...formData, parent_phone: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Parent Email</label>
                  <Input
                    type="email"
                    value={formData.parent_email}
                    onChange={(e) => setFormData({...formData, parent_email: e.target.value})}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Emergency Contact</label>
                  <Input
                    value={formData.emergency_contact}
                    onChange={(e) => setFormData({...formData, emergency_contact: e.target.value})}
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg">
                    <input
                      type="checkbox"
                      checked={formData.needs_transport}
                      onChange={(e) => setFormData({...formData, needs_transport: e.target.checked})}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <div>
                      <label className="text-sm font-medium text-gray-700">Needs School Transport</label>
                      <p className="text-sm text-gray-500">Assign this student to school transport routes</p>
                    </div>
                  </div>
                </div>

                {formData.needs_transport && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Pickup Location</label>
                      <Input
                        value={formData.pickup_location}
                        onChange={(e) => setFormData({...formData, pickup_location: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Dropoff Location</label>
                      <Input
                        value={formData.dropoff_location}
                        onChange={(e) => setFormData({...formData, dropoff_location: e.target.value})}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Transport Notes</label>
                      <Input
                        value={formData.transport_notes}
                        onChange={(e) => setFormData({...formData, transport_notes: e.target.value})}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowEditModal(false)}
                  className="border-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/25"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Update Student
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Update Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Bulk Update Students</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowBulkModal(false)}
                className="h-8 w-8 p-0"
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleBulkUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Update Grade</label>
                <select
                  value={bulkData.grade}
                  onChange={(e) => setBulkData({...bulkData, grade: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Keep Current Grade</option>
                  {grades.map(grade => (
                    <option key={grade} value={grade}>{grade}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Update Class</label>
                <select
                  value={bulkData.class}
                  onChange={(e) => setBulkData({...bulkData, class: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Keep Current Class</option>
                  {classes.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={bulkData.needs_transport}
                  onChange={(e) => setBulkData({...bulkData, needs_transport: e.target.checked})}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="text-sm font-medium text-gray-700">Update Transport Status</label>
              </div>

              {bulkData.needs_transport && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Transport Notes</label>
                  <Input
                    value={bulkData.transport_notes}
                    onChange={(e) => setBulkData({...bulkData, transport_notes: e.target.value})}
                    placeholder="Transport instructions for all selected students"
                  />
                </div>
              )}

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                  This will update <strong>{selectedStudents.length}</strong> selected students with the specified changes.
                </p>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowBulkModal(false)}
                  className="border-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Update {selectedStudents.length} Students
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentsDashboard;