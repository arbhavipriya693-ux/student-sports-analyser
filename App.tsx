import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Users,
  Award,
  CheckCircle2,
  Clock,
  LogIn,
  UserPlus,
  Plus,
  Search,
  Code,
  Database,
  Terminal,
  Copy,
  Check,
  Activity,
  School,
  Shield,
  Play,
  Filter,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Sparkles,
  Shirt,
  FileCheck,
  PieChart as PieChartIcon,
  Trash2,
  Edit3,
  UserCheck,
  Layers,
  Calendar,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip
} from 'recharts';

const SKILL_COLORS: Record<string, string> = {
  'National': '#f59e0b',
  'State Level': '#f97316',
  'Advanced': '#3b82f6',
  'College / Varsity': '#06b6d4',
  'Intermediate': '#10b981',
  'Beginner': '#a855f7',
};
const DEFAULT_SKILL_COLOR = '#64748b';

export interface StudentClothing {
  id?: number | string;
  student_id: number | string;
  tshirt_size: string;
  jersey_size: string;
  tracksuit_size: string;
  updated_at?: string;
}

export interface StudentCertificate {
  id?: number | string;
  student_id: number | string;
  title: string;
  sport_name: string;
  achievement?: string;
  date_received?: string;
  created_at?: string;
}

interface Student {
  id: string | number;
  college_id?: number | string;
  name: string;
  student_name?: string;
  email: string;
  phone?: string;
  course?: string;
  department?: string;
  year?: string;
  sports?: Sport[];
  clothing?: StudentClothing | null;
  certificates?: StudentCertificate[];
}

interface College {
  id: number | string;
  college_name: string;
  name?: string;
  email: string;
  location?: string;
}

interface Sport {
  id?: string | number;
  student_id: string | number;
  sport_name: string;
  skill_level: string;
  achievements?: string;
  created_at?: string;
}

interface TeamSelection {
  id: string | number;
  student_id: string | number;
  college_id?: string | number;
  sport_name: string;
  team_status: string;
  practice_time: string;
  gender?: string | null;
  created_at?: string;
  student?: {
    id: string | number;
    name: string;
    student_name?: string;
    email: string;
    course?: string;
  };
  clothing?: StudentClothing | null;
  certificates?: StudentCertificate[];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'landing' | 'portal' | 'college' | 'admin' | 'api' | 'code'>('landing');

  // Student State
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [studentAuthMode, setStudentAuthMode] = useState<'login' | 'register'>('login');
  const [studentEmail, setStudentEmail] = useState('rajmahajan@gmail.com');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentDept, setStudentDept] = useState('Computer Science');
  const [studentYear, setStudentYear] = useState('3rd Year');

  // Sport Add Form
  const [newSportName, setNewSportName] = useState('Basketball');
  const [newSkillLevel, setNewSkillLevel] = useState('State Level');
  const [newAchievements, setNewAchievements] = useState('District Champions 2025, Top Scorer');

  // Student Teams
  const [myTeams, setMyTeams] = useState<TeamSelection[]>([]);

  // Auth Session Token (persisted for refresh support)
  const [authToken, setAuthToken] = useState<string>(() => {
    try {
      const stored = localStorage.getItem('sport_analyser_auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.token || '';
      }
    } catch {
      // ignore
    }
    return '';
  });

  // Sports Kit Details State
  const [tshirtSize, setTshirtSize] = useState('M');
  const [jerseySize, setJerseySize] = useState('M');
  const [tracksuitSize, setTracksuitSize] = useState('L');
  const [kitSaving, setKitSaving] = useState(false);
  const [kitLastUpdated, setKitLastUpdated] = useState<string | null>(null);

  // Student Certificates State
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);
  const [certTitle, setCertTitle] = useState('');
  const [certSport, setCertSport] = useState('Volleyball');
  const [certAchievement, setCertAchievement] = useState('');
  const [certDate, setCertDate] = useState(new Date().toISOString().split('T')[0]);
  const [certSaving, setCertSaving] = useState(false);

  // College State
  const [isCollegeLoggedIn, setIsCollegeLoggedIn] = useState(false);
  const [currentCollege, setCurrentCollege] = useState<College | null>(null);
  const [collegeEmail, setCollegeEmail] = useState('college@atss.edu');
  const [collegePassword, setCollegePassword] = useState('');
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [selectedStudentForTeam, setSelectedStudentForTeam] = useState<Student | null>(null);
  const [teamSportName, setTeamSportName] = useState('Volleyball');
  const [teamGender, setTeamGender] = useState<'Boys' | 'Girls' | ''>('Boys');
  const [teamPracticeTime, setTeamPracticeTime] = useState('Mon / Wed / Fri: 06:00 AM - 08:00 AM');
  const [searchSportQuery, setSearchSportQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState('All');
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [teamModalError, setTeamModalError] = useState<string | null>(null);

  // College Squads & Rosters State
  const [collegeTeams, setCollegeTeams] = useState<TeamSelection[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [activeCollegeView, setActiveCollegeView] = useState<'squads' | 'scout'>('squads');
  const [activeSportFilter, setActiveSportFilter] = useState<'All' | 'Volleyball' | 'Kabaddi' | 'Athletics' | 'Cricket'>('All');
  const [activeGenderFilter, setActiveGenderFilter] = useState<'All' | 'Boys' | 'Girls' | 'Unassigned'>('All');
  const [editingTeam, setEditingTeam] = useState<TeamSelection | null>(null);
  const [editPracticeTime, setEditPracticeTime] = useState('');
  const [editGender, setEditGender] = useState<'Boys' | 'Girls' | ''>('');
  const [teamToRemove, setTeamToRemove] = useState<TeamSelection | null>(null);
  const [isRemovingTeam, setIsRemovingTeam] = useState(false);

  // Admin State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin@gmail.com');
  const [adminPassword, setAdminPassword] = useState('');

  // Password Visibility States (Show/Hide Eye Toggle)
  const [showStudentPassword, setShowStudentPassword] = useState(false);
  const [showCollegePassword, setShowCollegePassword] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Clear password fields on portal switch to prevent cross-portal credential leakage, preserving entered emails
  useEffect(() => {
    setStudentPassword('');
    setCollegePassword('');
    setAdminPassword('');
    setShowStudentPassword(false);
    setShowCollegePassword(false);
    setShowAdminPassword(false);
  }, [activeTab]);

  // API Playground State
  const [selectedEndpoint, setSelectedEndpoint] = useState<number>(0);
  const [apiRequestBody, setApiRequestBody] = useState<string>('');
  const [apiResponse, setApiResponse] = useState<any>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState<number | null>(null);

  // Python Code View
  const [codeTab, setCodeTab] = useState<'config' | 'app' | 'schema' | 'req'>('app');
  const [copiedCode, setCopiedCode] = useState(false);

  // Status banners & feedback
  const [bannerMessage, setBannerMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setBannerMessage({ text, type });
    setTimeout(() => setBannerMessage(null), 4000);
  };

  // Pre-load student list for general view
  const fetchStudents = async () => {
    try {
      const res = await fetch('/api/students');
      const data = await res.json();
      if (data.success && data.students) {
        setAllStudents(data.students);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch college-scoped student roster (enforces backend college boundary)
  const fetchCollegeStudents = async (token: string) => {
    try {
      const res = await fetch('/api/college/students', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.students) {
        setAllStudents(data.students);
      }
    } catch (err) {
      console.error('Failed to load college students:', err);
    }
  };

  // Fetch college-scoped teams and squads
  const fetchCollegeTeams = async (token: string) => {
    try {
      setLoadingTeams(true);
      const res = await fetch('/api/college/teams', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.teams) {
        setCollegeTeams(data.teams);
      }
    } catch (err) {
      console.error('Failed to load college teams:', err);
    } finally {
      setLoadingTeams(false);
    }
  };

  // Fetch student clothing kit sizes
  const fetchStudentKit = async (token: string, studentId: string | number) => {
    try {
      const res = await fetch(`/api/student/clothing?student_id=${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.clothing) {
        setTshirtSize(data.clothing.tshirt_size || 'M');
        setJerseySize(data.clothing.jersey_size || 'M');
        setTracksuitSize(data.clothing.tracksuit_size || 'L');
        setKitLastUpdated(data.clothing.updated_at || null);
      }
    } catch (err) {
      console.error('Failed to load clothing kit:', err);
    }
  };

  // Fetch student certificates
  const fetchStudentCertificates = async (token: string, studentId: string | number) => {
    try {
      const res = await fetch(`/api/student/certificates?student_id=${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.certificates) {
        setCertificates(data.certificates);
      }
    } catch (err) {
      console.error('Failed to load certificates:', err);
    }
  };

  // Page mount & session restoration on refresh
  useEffect(() => {
    fetchStudents();

    try {
      const stored = localStorage.getItem('sport_analyser_auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.token) {
          fetch('/api/auth/me', { headers: { Authorization: `Bearer ${parsed.token}` } })
            .then(res => res.json())
            .then(authRes => {
              if (authRes.success) {
                setAuthToken(parsed.token);
                if (parsed.role === 'student' && parsed.student) {
                  setCurrentStudent(parsed.student);
                  fetchStudentKit(parsed.token, parsed.student.id);
                  fetchStudentCertificates(parsed.token, parsed.student.id);
                  fetchMyTeam(parsed.student.id, parsed.token);
                } else if (parsed.role === 'college' && parsed.college) {
                  setIsCollegeLoggedIn(true);
                  setCurrentCollege(parsed.college);
                  fetchCollegeStudents(parsed.token);
                  fetchCollegeTeams(parsed.token);
                }
              } else {
                console.warn('Stored session is no longer active on the server. Clearing stale session.');
                localStorage.removeItem('sport_analyser_auth');
                setAuthToken('');
                setIsCollegeLoggedIn(false);
                setCurrentCollege(null);
                setCurrentStudent(null);
              }
            })
            .catch(() => {
              setAuthToken(parsed.token);
              if (parsed.role === 'college' && parsed.college) {
                setIsCollegeLoggedIn(true);
                setCurrentCollege(parsed.college);
              }
            });
        }
      }
    } catch (e) {
      console.error('Session restoration error:', e);
    }
  }, []);

  // Fetch my team when student logs in
  const fetchMyTeam = async (studentId: string | number, token?: string) => {
    const activeToken = token || authToken;
    try {
      const headers: Record<string, string> = {};
      if (activeToken) {
        headers['Authorization'] = `Bearer ${activeToken}`;
      }
      const res = await fetch(`/api/student/myteam?student_id=${studentId}`, { headers });
      const data = await res.json();
      if (data.success && data.teams) {
        setMyTeams(data.teams);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (currentStudent?.id && authToken) {
      fetchMyTeam(currentStudent.id, authToken);
    }
  }, [currentStudent, authToken]);

  // Student Auth Handlers
  const handleStudentAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const submittedEmail = ((formData.get('student_email') as string) || studentEmail || '').trim();
    const submittedPassword = (formData.get('student_password') as string) ?? studentPassword;
    if (submittedPassword !== studentPassword) {
      setStudentPassword(submittedPassword);
    }

    if (studentAuthMode === 'login') {
      try {
        const res = await fetch('/api/student/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: submittedEmail, password: submittedPassword })
        });
        const data = await res.json();
        if (data.success && data.student) {
          setCurrentStudent(data.student);
          if (data.token) {
            setAuthToken(data.token);
            localStorage.setItem('sport_analyser_auth', JSON.stringify({
              token: data.token,
              role: 'student',
              student: data.student
            }));
            fetchStudentKit(data.token, data.student.id);
            fetchStudentCertificates(data.token, data.student.id);
            fetchMyTeam(data.student.id, data.token);
          }
          showToast(`Welcome back, ${data.student.student_name || data.student.name || 'Student'}!`);
        } else {
          const userFriendlyError = data.error === 'Invalid student email or password'
            ? 'Invalid student credentials. Please check your email and password.'
            : (data.error || 'Student login failed. Please try again.');
          showToast(userFriendlyError, 'error');
        }
      } catch (err: any) {
        showToast(err.message || 'Unable to connect to login service', 'error');
      }
    } else {
      try {
        const courseStr = studentDept && studentYear ? `${studentDept} - ${studentYear}` : (studentDept || studentYear || 'General');
        const res = await fetch('/api/student/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            college_id: 1,
            student_name: studentName,
            name: studentName,
            email: submittedEmail,
            password: submittedPassword,
            course: courseStr
          })
        });
        const data = await res.json();
        if (data.success && data.student) {
          setCurrentStudent(data.student);
          if (data.token) {
            setAuthToken(data.token);
            localStorage.setItem('sport_analyser_auth', JSON.stringify({
              token: data.token,
              role: 'student',
              student: data.student
            }));
          }
          showToast(`Registration complete! Welcome, ${data.student.student_name || data.student.name || 'Student'}!`);
          fetchStudents();
        } else {
          showToast(data.error || 'Registration failed', 'error');
        }
      } catch (err: any) {
        showToast(err.message || 'Registration failed', 'error');
      }
    }
  };

  // Save Sports Kit Details
  const handleSaveKitDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent) {
      showToast('Please login as a student first', 'error');
      return;
    }

    setKitSaving(true);
    try {
      const res = await fetch('/api/student/clothing/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          student_id: Number(currentStudent.id),
          tshirt_size: tshirtSize,
          jersey_size: jerseySize,
          tracksuit_size: tracksuitSize
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast('Sports Kit Details saved successfully!');
        if (data.clothing) {
          setKitLastUpdated(data.clothing.updated_at || new Date().toISOString());
        }
      } else {
        showToast(data.error || 'Failed to save kit details', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setKitSaving(false);
    }
  };

  // Add Certificate Record
  const handleAddCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent) {
      showToast('Please login as a student first', 'error');
      return;
    }
    if (!certTitle.trim()) {
      showToast('Certificate title is required', 'error');
      return;
    }

    setCertSaving(true);
    try {
      const res = await fetch('/api/student/certificates/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          student_id: Number(currentStudent.id),
          title: certTitle.trim(),
          sport_name: certSport.trim() || 'Volleyball',
          achievement: certAchievement.trim(),
          date_received: certDate
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast('Certificate added to profile!');
        setCertTitle('');
        setCertAchievement('');
        if (authToken) {
          fetchStudentCertificates(authToken, currentStudent.id);
        }
      } else {
        showToast(data.error || 'Failed to add certificate', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setCertSaving(false);
    }
  };

  // Add Sport Handler
  const handleAddSport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent) return;

    try {
      const res = await fetch('/api/sports/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          student_id: Number(currentStudent.id),
          sport_name: newSportName,
          skill_level: newSkillLevel,
          achievements: newAchievements
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Added ${newSportName} profile successfully!`);
        fetchStudents();
        const updatedStudentRes = await fetch('/api/students');
        const updatedData = await updatedStudentRes.json();
        const me = updatedData.students?.find((s: Student) => Number(s.id) === Number(currentStudent.id));
        if (me) setCurrentStudent(me);
        setNewAchievements('');
      } else {
        showToast(data.error || 'Failed to add sport', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // College Auth Handler
  const handleCollegeAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const submittedEmail = ((formData.get('college_email') as string) || collegeEmail || '').trim();
    const submittedPassword = (formData.get('college_password') as string) ?? collegePassword;
    if (submittedPassword !== collegePassword) {
      setCollegePassword(submittedPassword);
    }

    try {
      const res = await fetch('/api/college/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: submittedEmail, password: submittedPassword })
      });
      const data = await res.json();
      if (data.success && data.college) {
        setIsCollegeLoggedIn(true);
        setCurrentCollege(data.college);
        if (data.token) {
          setAuthToken(data.token);
          localStorage.setItem('sport_analyser_auth', JSON.stringify({
            token: data.token,
            role: 'college',
            college: data.college
          }));
          fetchCollegeStudents(data.token);
          fetchCollegeTeams(data.token);
        }
        showToast(`Logged in as ${data.college.college_name || data.college.name || 'College Scout'}!`);
      } else {
        const userFriendlyError = data.error === 'Invalid college credentials'
          ? 'Invalid college credentials. Please check your college email and password.'
          : (data.error || 'College login failed. Please try again.');
        showToast(userFriendlyError, 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Unable to connect to login service', 'error');
    }
  };

  // Sign out handler
  const handleSignOutStudent = () => {
    setCurrentStudent(null);
    setAuthToken('');
    setCertificates([]);
    localStorage.removeItem('sport_analyser_auth');
    showToast('Signed out of student portal');
  };

  const handleSignOutCollege = () => {
    setIsCollegeLoggedIn(false);
    setCurrentCollege(null);
    setCollegeTeams([]);
    setAuthToken('');
    localStorage.removeItem('sport_analyser_auth');
    fetchStudents();
    showToast('Signed out of college portal');
  };

  // Admin Auth Handler
  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const submittedEmail = ((formData.get('admin_email') as string) || adminEmail || '').trim();
    const submittedPassword = (formData.get('admin_password') as string) ?? adminPassword;
    if (submittedPassword !== adminPassword) {
      setAdminPassword(submittedPassword);
    }

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: submittedEmail, password: submittedPassword })
      });
      const data = await res.json();
      if (data.success) {
        setIsAdminLoggedIn(true);
        showToast('Admin access granted!');
      } else {
        const userFriendlyError = data.error === 'Invalid admin credentials'
          ? 'Invalid administrator credentials. Please check your admin email and password.'
          : (data.error || 'Admin login failed. Please try again.');
        showToast(userFriendlyError, 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Unable to connect to login service', 'error');
    }
  };

  // College Team Creation (with Sport and Squad Category)
  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForTeam) return;

    if (!authToken) {
      const err = 'Authentication required. Please log in as a College Scout to recruit athletes.';
      setTeamModalError(err);
      showToast(err, 'error');
      return;
    }

    setTeamModalError(null);
    setIsCreatingTeam(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      };
      const res = await fetch('/api/teams/create', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          college_id: Number(currentCollege?.id || 1),
          student_id: Number(selectedStudentForTeam.id),
          sport_name: String(teamSportName || selectedStudentForTeam.sports?.[0]?.sport_name || 'Athletics').trim(),
          team_status: 'Selected',
          practice_time: String(teamPracticeTime || 'Mon-Fri 06:00 AM - 08:00 AM').trim(),
          gender: teamGender || null
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const squadLabel = teamGender ? `${teamGender} Squad` : 'Squad';
        showToast(`Successfully recruited ${selectedStudentForTeam.student_name || selectedStudentForTeam.name} to the ${teamSportName} ${squadLabel}!`);
        setSelectedStudentForTeam(null);
        setTeamModalError(null);
        if (authToken) {
          await Promise.all([
            fetchCollegeTeams(authToken),
            fetchCollegeStudents(authToken)
          ]);
        }
        await fetchStudents();
        setActiveCollegeView('squads');
        if (currentStudent && Number(currentStudent.id) === Number(selectedStudentForTeam.id)) {
          fetchMyTeam(currentStudent.id);
        }
      } else {
        const errMsg = data.error || (res.status === 401 ? 'Session expired. Please sign in to the College Scout Portal again.' : 'Failed to recruit athlete to squad');
        setTeamModalError(errMsg);
        showToast(errMsg, 'error');
        if (res.status === 401) {
          localStorage.removeItem('sport_analyser_auth');
          setAuthToken('');
          setIsCollegeLoggedIn(false);
          setCurrentCollege(null);
        }
      }
    } catch (err: any) {
      const errMsg = err.message || 'Network error while recruiting athlete';
      setTeamModalError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setIsCreatingTeam(false);
    }
  };

  // College Update Team Schedule & Squad Category
  const handleUpdateTeam = async (teamId: string | number, updates: { practice_time?: string; gender?: string | null; team_status?: string }) => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      const res = await fetch(`/api/teams/${teamId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success) {
        showToast('Team assignment updated successfully');
        setEditingTeam(null);
        if (authToken) fetchCollegeTeams(authToken);
      } else {
        showToast(data.error || 'Failed to update team', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // College Safe Team Removal
  const handleRemoveTeam = async (teamId: string | number) => {
    try {
      setIsRemovingTeam(true);
      const headers: Record<string, string> = {};
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      const res = await fetch(`/api/teams/${teamId}`, {
        method: 'DELETE',
        headers
      });
      const data = await res.json();
      if (data.success) {
        showToast('Athlete safely removed from team roster');
        setTeamToRemove(null);
        if (authToken) {
          fetchCollegeTeams(authToken);
          fetchCollegeStudents(authToken);
        }
      } else {
        showToast(data.error || 'Failed to remove team assignment', 'error');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setIsRemovingTeam(false);
    }
  };

  // API Tester Endpoints List
  const apiEndpoints = [
    {
      name: '1. Register Student',
      method: 'POST',
      url: '/api/student/register',
      desc: 'Creates a new student record in the STUDENTS table',
      defaultBody: JSON.stringify({
        college_id: 1,
        student_name: 'Jordan Sparks',
        name: 'Jordan Sparks',
        email: 'jordan.sparks@test.edu',
        password: 'pass' + Math.floor(1000 + Math.random() * 9000),
        course: 'Sports Management - 1st Year'
      }, null, 2)
    },
    {
      name: '2. Student Login',
      method: 'POST',
      url: '/api/student/login',
      desc: 'Authenticates student and returns profile session',
      defaultBody: JSON.stringify({
        email: 'rajmahajan@gmail.com',
        password: ''
      }, null, 2)
    },
    {
      name: '3. College Login',
      method: 'POST',
      url: '/api/college/login',
      desc: 'Authenticates college coach with registered credentials (college@atss.edu)',
      defaultBody: JSON.stringify({
        email: 'college@atss.edu',
        password: ''
      }, null, 2)
    },
    {
      name: '4. Admin Login',
      method: 'POST',
      url: '/api/admin/login',
      desc: 'Admin dashboard login (admin@gmail.com)',
      defaultBody: JSON.stringify({
        email: 'admin@gmail.com',
        password: ''
      }, null, 2)
    },
    {
      name: '5. Add Student Sport',
      method: 'POST',
      url: '/api/sports/add',
      desc: 'Adds sport profile, skill level and achievements to SPORTS table',
      defaultBody: JSON.stringify({
        student_id: currentStudent?.id ? Number(currentStudent.id) : 1,
        sport_name: 'Swimming',
        skill_level: 'State Level',
        achievements: '50m Freestyle Gold Medalist, State Finals'
      }, null, 2)
    },
    {
      name: '6. Get All Students with Sports',
      method: 'GET',
      url: '/api/students',
      desc: 'Retrieves all students along with their sports list for college coaches',
      defaultBody: ''
    },
    {
      name: '7. College Creates Team Selection',
      method: 'POST',
      url: '/api/teams/create',
      desc: 'Selects student for varsity/college team with practice time',
      defaultBody: JSON.stringify({
        college_id: currentCollege?.id ? Number(currentCollege.id) : 1,
        student_id: currentStudent?.id ? Number(currentStudent.id) : 1,
        sport_name: 'Badminton',
        team_status: 'Selected',
        practice_time: 'Tuesday & Thursday: 05:30 PM - 07:30 PM'
      }, null, 2)
    },
    {
      name: '8. Student Views My Team Status',
      method: 'GET',
      url: `/api/student/myteam?student_id=${currentStudent?.id ? Number(currentStudent.id) : 1}`,
      desc: 'Student checks team roster, selection status & practice schedule',
      defaultBody: ''
    },
    {
      name: '9. Save / Update Sports Kit Details',
      method: 'POST',
      url: '/api/student/clothing/update',
      desc: 'Saves or updates T-shirt, Jersey and Track Suit sizes for logged-in student',
      defaultBody: JSON.stringify({
        student_id: currentStudent?.id ? Number(currentStudent.id) : 1,
        tshirt_size: 'XL',
        jersey_size: 'L',
        tracksuit_size: 'XL'
      }, null, 2)
    },
    {
      name: '10. Add Student Certificate Record',
      method: 'POST',
      url: '/api/student/certificates/add',
      desc: 'Adds tournament honor / achievement certificate to student profile',
      defaultBody: JSON.stringify({
        student_id: currentStudent?.id ? Number(currentStudent.id) : 1,
        title: 'State Volleyball Championship - Gold Medal',
        sport_name: 'Volleyball',
        achievement: '1st Place Winner, Best Attacker',
        date_received: new Date().toISOString().split('T')[0]
      }, null, 2)
    }
  ];

  // Set default body when selecting endpoint
  useEffect(() => {
    setApiRequestBody(apiEndpoints[selectedEndpoint]?.defaultBody || '');
    setApiResponse(null);
    setApiStatus(null);
  }, [selectedEndpoint]);

  // Execute API Request
  const runApiTest = async () => {
    const ep = apiEndpoints[selectedEndpoint];
    setApiLoading(true);
    setApiResponse(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      const options: RequestInit = {
        method: ep.method,
        headers
      };
      if (ep.method !== 'GET' && apiRequestBody) {
        options.body = apiRequestBody;
      }
      const res = await fetch(ep.url, options);
      setApiStatus(res.status);
      const data = await res.json();
      setApiResponse(data);
      if (res.ok) {
        fetchStudents();
        if (currentStudent) {
          fetchMyTeam(currentStudent.id);
          if (authToken) {
            fetchStudentKit(authToken, currentStudent.id);
            fetchStudentCertificates(authToken, currentStudent.id);
          }
        }
      }
    } catch (err: any) {
      setApiResponse({ error: err.message });
      setApiStatus(500);
    } finally {
      setApiLoading(false);
    }
  };

  // Code snippets for viewer
  const codeFiles = {
    config: `# config.py
# Supabase Configuration
# Replace these placeholder strings with your actual Supabase project credentials.
# In Supabase Dashboard: Project Settings -> API -> Project URL & Project API Keys (anon public)

import os

SUPABASE_URL = os.environ.get("SUPABASE_URL", "paste-your-url-here")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "paste-your-anon-key-here")
`,
    app: `# app.py
from flask import Flask, request, jsonify
from flask_cors import CORS
import uuid
from config import SUPABASE_URL, SUPABASE_KEY

# Initialize Flask App
app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing for all origins

# Initialize Supabase client
supabase = None
is_supabase_configured = (
    SUPABASE_URL 
    and SUPABASE_URL != "paste-your-url-here" 
    and SUPABASE_KEY 
    and SUPABASE_KEY != "paste-your-anon-key-here"
)

if is_supabase_configured:
    try:
        from supabase import create_client, Client
        supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        print("✓ Connected to Supabase successfully!")
    except Exception as e:
        print(f"⚠ Warning: Could not connect to Supabase ({e}).")

# In-memory mock database (used as fallback when Supabase keys are placeholders)
local_db = {
    "STUDENTS": [],
    "COLLEGES": [
        {"id": "c-test-01", "name": "State Sports Institute", "email": "test@college.com", "password": "123456"}
    ],
    "SPORTS": [],
    "TEAMS": []
}

# 1. POST /api/student/register
@app.route("/api/student/register", methods=["POST"])
def student_register():
    data = request.get_json() or {}
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    phone = data.get("phone", "")
    department = data.get("department", "")
    year = data.get("year", "")

    if not name or not email or not password:
        return jsonify({"success": False, "error": "Name, email, and password are required"}), 400

    if supabase:
        existing = supabase.table("STUDENTS").select("id").eq("email", email).execute()
        if existing.data and len(existing.data) > 0:
            return jsonify({"success": False, "error": "Email is already registered"}), 409
        res = supabase.table("STUDENTS").insert({
            "name": name, "email": email, "password": password,
            "phone": phone, "department": department, "year": year
        }).execute()
        return jsonify({"success": True, "message": "Student registered", "student": res.data[0]}), 201
    else:
        for s in local_db["STUDENTS"]:
            if s.get("email") == email:
                return jsonify({"success": False, "error": "Email is already registered"}), 409
        record = {"id": str(uuid.uuid4()), "name": name, "email": email, "password": password, "phone": phone, "department": department, "year": year}
        local_db["STUDENTS"].append(record)
        return jsonify({"success": True, "message": "Student registered", "student": record}), 201

# 2. POST /api/student/login
@app.route("/api/student/login", methods=["POST"])
def student_login():
    data = request.get_json() or {}
    email, password = data.get("email"), data.get("password")
    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required"}), 400

    if supabase:
        res = supabase.table("STUDENTS").select("*").eq("email", email).eq("password", password).execute()
        if res.data:
            return jsonify({"success": True, "message": "Login successful", "student": res.data[0]}), 200
        return jsonify({"success": False, "error": "Invalid student credentials"}), 401
    else:
        for s in local_db["STUDENTS"]:
            if s.get("email") == email and s.get("password") == password:
                return jsonify({"success": True, "message": "Login successful", "student": s}), 200
        return jsonify({"success": False, "error": "Invalid student credentials"}), 401

# 3. POST /api/college/login
@app.route("/api/college/login", methods=["POST"])
def college_login():
    data = request.get_json() or {}
    email, password = data.get("email"), data.get("password")
    if email == "test@college.com" and password == "123456":
        return jsonify({"success": True, "college": {"id": "c-test-01", "name": "State Sports Institute", "email": email}}), 200
    if supabase:
        res = supabase.table("COLLEGES").select("*").eq("email", email).eq("password", password).execute()
        if res.data:
            return jsonify({"success": True, "college": res.data[0]}), 200
    return jsonify({"success": False, "error": "Invalid college credentials"}), 401

# 4. POST /api/admin/login
@app.route("/api/admin/login", methods=["POST"])
def admin_login():
    data = request.get_json() or {}
    email, password = data.get("email"), data.get("password")
    if email == os.environ.get("ADMIN_EMAIL") and bcrypt.check_password_hash(os.environ.get("ADMIN_PASSWORD_HASH", ""), password):
        return jsonify({"success": True, "admin": {"email": email, "role": "admin"}}), 200
    return jsonify({"success": False, "error": "Invalid admin credentials"}), 401

# 5. POST /api/sports/add
@app.route("/api/sports/add", methods=["POST"])
def add_sport():
    data = request.get_json() or {}
    sid, sport, level, ach = data.get("student_id"), data.get("sport_name"), data.get("skill_level"), data.get("achievements", "")
    if not sid or not sport or not level:
        return jsonify({"success": False, "error": "student_id, sport_name, and skill_level required"}), 400
    entry = {"student_id": str(sid), "sport_name": sport, "skill_level": level, "achievements": ach}
    if supabase:
        res = supabase.table("SPORTS").insert(entry).execute()
        return jsonify({"success": True, "sport": res.data[0] if res.data else entry}), 201
    entry["id"] = str(uuid.uuid4())
    local_db["SPORTS"].append(entry)
    return jsonify({"success": True, "sport": entry}), 201

# 6. GET /api/students
@app.route("/api/students", methods=["GET"])
def get_students():
    if supabase:
        sts = supabase.table("STUDENTS").select("*").execute().data or []
        sps = supabase.table("SPORTS").select("*").execute().data or []
        sports_map = {}
        for sp in sps:
            sports_map.setdefault(str(sp.get("student_id")), []).append(sp)
        for s in sts:
            s["sports"] = sports_map.get(str(s.get("id")), [])
            s.pop("password", None)
        return jsonify({"success": True, "students": sts}), 200
    else:
        sports_map = {}
        for sp in local_db["SPORTS"]:
            sports_map.setdefault(str(sp.get("student_id")), []).append(sp)
        res = []
        for s in local_db["STUDENTS"]:
            sc = {k: v for k, v in s.items() if k != "password"}
            sc["sports"] = sports_map.get(str(s.get("id")), [])
            res.append(sc)
        return jsonify({"success": True, "students": res}), 200

# 7. POST /api/teams/create
@app.route("/api/teams/create", methods=["POST"])
def create_team():
    data = request.get_json() or {}
    sid, sport, time = data.get("student_id"), data.get("sport_name"), data.get("practice_time")
    status = data.get("team_status", "Selected")
    if not sid or not sport or not time:
        return jsonify({"success": False, "error": "student_id, sport_name, practice_time required"}), 400
    entry = {"student_id": str(sid), "sport_name": sport, "team_status": status, "practice_time": time}
    if supabase:
        res = supabase.table("TEAMS").insert(entry).execute()
        return jsonify({"success": True, "team": res.data[0] if res.data else entry}), 201
    entry["id"] = str(uuid.uuid4())
    local_db["TEAMS"].append(entry)
    return jsonify({"success": True, "team": entry}), 201

# 8. GET /api/student/myteam?student_id=
@app.route("/api/student/myteam", methods=["GET"])
def get_my_team():
    sid = request.args.get("student_id")
    if not sid:
        return jsonify({"success": False, "error": "student_id required"}), 400
    if supabase:
        res = supabase.table("TEAMS").select("*").eq("student_id", str(sid)).execute()
        return jsonify({"success": True, "teams": res.data or []}), 200
    matched = [t for t in local_db["TEAMS"] if str(t.get("student_id")) == str(sid)]
    return jsonify({"success": True, "teams": matched}), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
`,
    schema: `-- Supabase SQL Schema
-- Copy and run in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS public."STUDENTS" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    phone TEXT,
    department TEXT,
    year TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."COLLEGES" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    location TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed test college
INSERT INTO public."COLLEGES" (name, email, password, location)
VALUES ('State Sports Institute', 'test@college.com', '123456', 'Main Campus')
ON CONFLICT (email) DO NOTHING;

CREATE TABLE IF NOT EXISTS public."SPORTS" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public."STUDENTS"(id) ON DELETE CASCADE,
    sport_name TEXT NOT NULL,
    skill_level TEXT NOT NULL,
    achievements TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."TEAMS" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public."STUDENTS"(id) ON DELETE CASCADE,
    college_id UUID REFERENCES public."COLLEGES"(id) ON DELETE SET NULL,
    sport_name TEXT NOT NULL,
    team_status TEXT NOT NULL DEFAULT 'Selected',
    practice_time TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
`,
    req: `Flask>=3.0.0
flask-cors>=4.0.0
supabase>=2.3.0
python-dotenv>=1.0.0
`
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Filter students for College Scout view
  const filteredStudents = allStudents.filter(st => {
    const sName = st.student_name || st.name || '';
    const sCourse = st.course || st.department || '';
    const matchesSearch =
      sName.toLowerCase().includes(searchSportQuery.toLowerCase()) ||
      sCourse.toLowerCase().includes(searchSportQuery.toLowerCase()) ||
      st.sports?.some(sp => sp.sport_name.toLowerCase().includes(searchSportQuery.toLowerCase()));

    const matchesLevel =
      filterLevel === 'All' ||
      st.sports?.some(sp => sp.skill_level === filterLevel);

    return matchesSearch && matchesLevel;
  });

  // Calculate skill level distribution for Recharts Pie Chart
  const skillData = useMemo(() => {
    const counts: Record<string, number> = {};
    allStudents.forEach(st => {
      st.sports?.forEach(sp => {
        const lvl = sp.skill_level?.trim() || 'Other';
        counts[lvl] = (counts[lvl] || 0) + 1;
      });
    });

    const standardOrder = ['National', 'State Level', 'College / Varsity', 'Advanced', 'Intermediate', 'Beginner'];
    const result = Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: SKILL_COLORS[name] || DEFAULT_SKILL_COLOR
    }));

    result.sort((a, b) => {
      const idxA = standardOrder.indexOf(a.name);
      const idxB = standardOrder.indexOf(b.name);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return b.value - a.value;
    });

    return result;
  }, [allStudents]);

  return (
    <div className="min-h-screen bg-[#071330] text-slate-100 flex flex-col font-sans selection:bg-orange-500 selection:text-white">
      {/* Toast Banner */}
      {bannerMessage && (
        <div
          className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-lg shadow-2xl text-sm font-medium border flex items-center gap-2 animate-bounce ${
            bannerMessage.type === 'success'
              ? 'bg-emerald-950 text-emerald-200 border-emerald-700/60'
              : 'bg-rose-950 text-rose-200 border-rose-700/60'
          }`}
        >
          {bannerMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Shield className="w-4 h-4 text-rose-400" />}
          <span>{bannerMessage.text}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-[#071330]/90 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div 
            onClick={() => setActiveTab('landing')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/20 text-white font-black group-hover:scale-105 transition">
              <Trophy className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white group-hover:text-orange-400 transition">
                Student Sport Analyser System
              </h1>
              <p className="text-xs text-slate-400">
                Centralized Sports Management for Colleges
              </p>
            </div>
          </div>

          {/* Navigation Tabs: 3 links Student | College | Admin */}
          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setActiveTab('portal')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'portal'
                  ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Student</span>
            </button>

            <span className="text-slate-600">|</span>

            <button
              onClick={() => setActiveTab('college')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'college'
                  ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <School className="w-4 h-4" />
              <span>College</span>
            </button>

            <span className="text-slate-600">|</span>

            <button
              onClick={() => setActiveTab('admin')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Admin</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">

        {/* ============================================================ */}
        {/* PAGE 1: LANDING PAGE */}
        {/* ============================================================ */}
        {activeTab === 'landing' && (
          <div className="py-6 sm:py-12 max-w-6xl mx-auto space-y-12">
            {/* Center Header & Description */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/30">
                Page 1 • Centralized Sports Portal
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
                Centralized Sports Management for Colleges
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
                Student registers and adds sports details. College views sport-wise and creates teams.
              </p>
            </div>

            {/* 3 White Cards on Dark Blue Background with Orange Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
              {/* Card 1: Student Module */}
              <div className="bg-white text-slate-800 rounded-2xl shadow-2xl p-7 sm:p-8 flex flex-col justify-between border border-slate-100 hover:shadow-orange-500/15 transition-all duration-200">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center mb-5 font-bold">
                    <Award className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Student Module</h3>
                  <p className="text-xs text-slate-500 mb-6">
                    Manage sports participation, skills profile, and view collegiate selection.
                  </p>
                  
                  <div className="space-y-3 mb-8">
                    <div className="flex items-start gap-2.5 text-sm text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>Add Sports Details</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-sm text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>View Selection Status</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('portal')}
                  className="w-full py-3 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all duration-150 shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>Student Login</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </button>
              </div>

              {/* Card 2: College Module */}
              <div className="bg-white text-slate-800 rounded-2xl shadow-2xl p-7 sm:p-8 flex flex-col justify-between border border-slate-100 hover:shadow-orange-500/15 transition-all duration-200">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center mb-5 font-bold">
                    <School className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">College Module</h3>
                  <p className="text-xs text-slate-500 mb-6">
                    Discover athletic talent, filter by discipline, and draft team rosters.
                  </p>
                  
                  <div className="space-y-3 mb-8">
                    <div className="flex items-start gap-2.5 text-sm text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>View Students</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-sm text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>Filter by Sports</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-sm text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>Create Teams</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('college')}
                  className="w-full py-3 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all duration-150 shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>College Login</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </button>
              </div>

              {/* Card 3: Admin Module */}
              <div className="bg-white text-slate-800 rounded-2xl shadow-2xl p-7 sm:p-8 flex flex-col justify-between border border-slate-100 hover:shadow-orange-500/15 transition-all duration-200">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center mb-5 font-bold">
                    <Shield className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Admin Module</h3>
                  <p className="text-xs text-slate-500 mb-6">
                    Central authority control and database administration for all entities.
                  </p>
                  
                  <div className="space-y-3 mb-8">
                    <div className="flex items-start gap-2.5 text-sm text-slate-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>Manage All Colleges, Students, Sports and Teams</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('admin')}
                  className="w-full py-3 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all duration-150 shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>Admin Login</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 1: STUDENT PORTAL */}
        {/* ============================================================ */}
        {activeTab === 'portal' && (
          <div className="space-y-6">
            {!currentStudent && (
              <div className="max-w-md mx-auto mb-2">
                <button
                  onClick={() => setActiveTab('landing')}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
                </button>
              </div>
            )}
            {!currentStudent ? (
              <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Award className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-white">
                    {studentAuthMode === 'login' ? 'Student Athlete Login' : 'Create Student Profile'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {studentAuthMode === 'login'
                      ? 'Sign in to manage your sports skills and check college team selection'
                      : 'Register your athletic profile into the STUDENTS database table'}
                  </p>
                </div>

                <div className="flex border border-slate-800 bg-slate-950 rounded-lg p-1 mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      setStudentAuthMode('login');
                      setStudentPassword('');
                      setShowStudentPassword(false);
                    }}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                      studentAuthMode === 'login' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Login (Existing)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentAuthMode('register');
                      setStudentPassword('');
                      setShowStudentPassword(false);
                    }}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                      studentAuthMode === 'register' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Register (New)
                  </button>
                </div>

                <form id="student-auth-form" name="student_auth_form" onSubmit={handleStudentAuth} className="space-y-4">
                  {studentAuthMode === 'register' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          value={studentName}
                          onChange={e => setStudentName(e.target.value)}
                          placeholder="e.g. Alex Rivera"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Department</label>
                          <input
                            type="text"
                            value={studentDept}
                            onChange={e => setStudentDept(e.target.value)}
                            placeholder="Computer Science"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Year</label>
                          <select
                            value={studentYear}
                            onChange={e => setStudentYear(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          >
                            <option>1st Year</option>
                            <option>2nd Year</option>
                            <option>3rd Year</option>
                            <option>4th Year</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number</label>
                        <input
                          type="tel"
                          value={studentPhone}
                          onChange={e => setStudentPhone(e.target.value)}
                          placeholder="+1 555-0192"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
                    <input
                      id="student-email"
                      name="student_email"
                      type="email"
                      autoComplete="username"
                      required
                      value={studentEmail}
                      onChange={e => setStudentEmail(e.target.value)}
                      placeholder="e.g. rajmahajan@gmail.com"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
                    <div className="relative">
                      <input
                        id="student-password"
                        name="student_password"
                        type={showStudentPassword ? 'text' : 'password'}
                        autoComplete={studentAuthMode === 'login' ? 'current-password' : 'new-password'}
                        required
                        value={studentPassword}
                        onChange={e => setStudentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-3 pr-10 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowStudentPassword(!showStudentPassword)}
                        aria-label={showStudentPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded transition focus:outline-none focus:text-amber-400 cursor-pointer"
                      >
                        {showStudentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 mt-2"
                  >
                    {studentAuthMode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                    <span>{studentAuthMode === 'login' ? 'Sign In to Student Portal' : 'Register Athletic Profile'}</span>
                  </button>
                </form>

                {studentAuthMode === 'login' && (
                  <div className="mt-4 pt-4 border-t border-slate-800/80 text-center">
                    <p className="text-xs text-slate-400">
                      Registered Student Account: <span className="font-mono text-amber-300">rajmahajan@gmail.com</span>
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: Student Profile Card & Team Status */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-semibold px-2 py-1 bg-amber-500/10 text-amber-400 rounded-md border border-amber-500/20">
                        Athlete ID: {currentStudent.id}
                      </span>
                      <button
                        onClick={handleSignOutStudent}
                        className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>

                    <h2 className="text-xl font-bold text-white">{currentStudent.student_name || currentStudent.name || 'Athlete'}</h2>
                    <p className="text-xs text-slate-400">{currentStudent.email}</p>

                    <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">Department</span>
                        <span className="font-medium text-slate-200">{currentStudent.department || 'General'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Year</span>
                        <span className="font-medium text-slate-200">{currentStudent.year || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Phone</span>
                        <span className="font-medium text-slate-200">{currentStudent.phone || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Sports Added</span>
                        <span className="font-medium text-amber-400">{currentStudent.sports?.length || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* Team Selection Status (GET /api/student/myteam?student_id=...) */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-400" />
                        <h3 className="text-sm font-bold text-white">My Team Selection</h3>
                      </div>
                      <button
                        onClick={() => fetchMyTeam(currentStudent.id)}
                        className="text-xs text-slate-400 hover:text-amber-400"
                        title="Refresh Selection"
                      >
                        Refresh
                      </button>
                    </div>

                    <p className="text-xs text-slate-400 mb-4">
                      Queried from <code className="text-amber-300">GET /api/student/myteam?student_id={currentStudent.id}</code>
                    </p>

                    {myTeams.length === 0 ? (
                      <div className="text-center py-6 bg-slate-950/60 rounded-xl border border-dashed border-slate-800 p-4">
                        <Clock className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                        <p className="text-xs font-medium text-slate-300">No team selections yet</p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          When a college scout selects you in the College Portal, your roster status and practice schedule will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {myTeams.map(team => (
                          <div
                            key={team.id}
                            className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-4 relative overflow-hidden"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                                <Trophy className="w-4 h-4 text-emerald-400" />
                                {team.sport_name} Team
                              </span>
                              <div className="flex items-center gap-1.5">
                                {team.gender && (
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    team.gender === 'Boys'
                                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                                      : 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                                  }`}>
                                    {team.gender} Squad
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  {team.team_status}
                                </span>
                              </div>
                            </div>

                            <div className="text-xs text-slate-300 mt-2 flex items-start gap-2 bg-slate-950/50 p-2.5 rounded-lg border border-slate-800">
                              <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                              <div>
                                <span className="block text-[10px] uppercase font-semibold text-slate-400">Practice Time:</span>
                                <span className="font-medium text-white">{team.practice_time}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Add Sport & List of Registered Sports */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Add Sport Form (POST /api/sports/add) */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                    <div className="flex items-center gap-2 mb-4">
                      <Plus className="w-5 h-5 text-amber-400" />
                      <h3 className="text-sm font-bold text-white">Add Sport to Athlete Profile</h3>
                      <span className="text-xs text-slate-400 ml-auto">
                        Endpoint: <code className="text-amber-300">POST /api/sports/add</code>
                      </span>
                    </div>

                    <form onSubmit={handleAddSport} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Sport Name</label>
                          <input
                            type="text"
                            required
                            value={newSportName}
                            onChange={e => setNewSportName(e.target.value)}
                            placeholder="e.g. Basketball, Cricket, Athletics"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Skill Level</label>
                          <select
                            value={newSkillLevel}
                            onChange={e => setNewSkillLevel(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          >
                            <option>Beginner</option>
                            <option>Intermediate</option>
                            <option>Advanced</option>
                            <option>College / Varsity</option>
                            <option>State Level</option>
                            <option>National</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Achievements & Records</label>
                        <textarea
                          rows={2}
                          value={newAchievements}
                          onChange={e => setNewAchievements(e.target.value)}
                          placeholder="e.g. MVP Regional finals 2025, scored 24 ppg, district champion"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add to SPORTS Table</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Registered Sports for Current Student */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-amber-400" />
                        My Registered Sports
                      </h3>
                      <span className="text-xs text-slate-400">
                        Total: {currentStudent.sports?.length || 0}
                      </span>
                    </div>

                    {!currentStudent.sports || currentStudent.sports.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-dashed border-slate-800">
                        No sports registered yet. Use the form above to add your primary sport!
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {currentStudent.sports.map((sp, idx) => (
                          <div
                            key={sp.id || idx}
                            className="bg-slate-950 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-bold text-white text-sm">{sp.sport_name}</h4>
                              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                {sp.skill_level}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 line-clamp-2">
                              {sp.achievements || 'No specific achievements listed'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Sports Kit Details Section */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Shirt className="w-4 h-4 text-amber-400" />
                          Sports Kit Details
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Configure your official sports kit sizing for college tournament uniforms
                        </p>
                      </div>
                      {kitLastUpdated && (
                        <span className="text-[10px] text-slate-400 bg-slate-950 border border-slate-800 px-2 py-1 rounded-md self-start sm:self-auto">
                          Saved: {new Date(kitLastUpdated).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleSaveKitDetails} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                            <span>T-shirt Size</span>
                          </label>
                          <select
                            value={tshirtSize}
                            onChange={e => setTshirtSize(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="XS">XS (Extra Small)</option>
                            <option value="S">S (Small)</option>
                            <option value="M">M (Medium)</option>
                            <option value="L">L (Large)</option>
                            <option value="XL">XL (Extra Large)</option>
                            <option value="XXL">XXL (Double Extra Large)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                            <span>Jersey Size</span>
                          </label>
                          <select
                            value={jerseySize}
                            onChange={e => setJerseySize(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="XS">XS (Extra Small)</option>
                            <option value="S">S (Small)</option>
                            <option value="M">M (Medium)</option>
                            <option value="L">L (Large)</option>
                            <option value="XL">XL (Extra Large)</option>
                            <option value="XXL">XXL (Double Extra Large)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                            <span>Track Suit Size</span>
                          </label>
                          <select
                            value={tracksuitSize}
                            onChange={e => setTracksuitSize(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="XS">XS (Extra Small)</option>
                            <option value="S">S (Small)</option>
                            <option value="M">M (Medium)</option>
                            <option value="L">L (Large)</option>
                            <option value="XL">XL (Extra Large)</option>
                            <option value="XXL">XXL (Double Extra Large)</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-400">Current Kit:</span>
                          <span className="px-2 py-0.5 rounded bg-slate-950 text-amber-300 border border-slate-800 font-mono text-[11px]">
                            T-Shirt: {tshirtSize}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-950 text-amber-300 border border-slate-800 font-mono text-[11px]">
                            Jersey: {jerseySize}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-950 text-amber-300 border border-slate-800 font-mono text-[11px]">
                            Track Suit: {tracksuitSize}
                          </span>
                        </div>

                        <button
                          type="submit"
                          disabled={kitSaving}
                          className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{kitSaving ? 'Saving Sizes...' : 'Save Kit Sizes'}</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Student Certificates Section */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <FileCheck className="w-4 h-4 text-amber-400" />
                          Student Certificates & Honors
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Add and view sports certificates earned from tournaments and championships
                        </p>
                      </div>
                      <span className="text-xs text-slate-400 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-md self-start sm:self-auto">
                        Total Certificates: <strong className="text-amber-400">{certificates.length}</strong>
                      </span>
                    </div>

                    {/* Add Certificate Form */}
                    <form onSubmit={handleAddCertificate} className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 space-y-3">
                      <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5 text-amber-400" />
                        Add New Certificate Record
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Certificate Title *
                          </label>
                          <input
                            type="text"
                            required
                            value={certTitle}
                            onChange={e => setCertTitle(e.target.value)}
                            placeholder="e.g. State Championship Gold Medal"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Sport *
                          </label>
                          <input
                            type="text"
                            required
                            value={certSport}
                            onChange={e => setCertSport(e.target.value)}
                            placeholder="e.g. Volleyball, Basketball, Athletics"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Achievement / Description
                          </label>
                          <input
                            type="text"
                            value={certAchievement}
                            onChange={e => setCertAchievement(e.target.value)}
                            placeholder="e.g. 1st Place Winner, Best Defender Award"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Date Received
                          </label>
                          <input
                            type="date"
                            value={certDate}
                            onChange={e => setCertDate(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="submit"
                          disabled={certSaving}
                          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md shadow-amber-500/10 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{certSaving ? 'Recording...' : 'Save Certificate'}</span>
                        </button>
                      </div>
                    </form>

                    {/* Certificate Records List */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                        Earned Certificates List
                      </h4>

                      {certificates.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-dashed border-slate-800">
                          No certificate records added yet. Use the form above to record your honors!
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {certificates.map((cert, idx) => (
                            <div
                              key={cert.id || idx}
                              className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl p-4 transition flex flex-col justify-between"
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-1.5">
                                  <h5 className="font-bold text-white text-sm flex items-center gap-1.5">
                                    <Award className="w-4 h-4 text-amber-400 shrink-0" />
                                    <span>{cert.title}</span>
                                  </h5>
                                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                                    {cert.sport_name}
                                  </span>
                                </div>
                                {cert.achievement && (
                                  <p className="text-xs text-slate-300 mt-1">
                                    {cert.achievement}
                                  </p>
                                )}
                              </div>
                              <div className="mt-3 pt-2 border-t border-slate-900 flex items-center justify-between text-[11px] text-slate-400">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-500" />
                                  <span>{cert.date_received || 'Recorded'}</span>
                                </span>
                                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 font-medium">
                                  Verified Credential
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: COLLEGE COACH / SCOUT PORTAL */}
        {/* ============================================================ */}
        {activeTab === 'college' && (
          <div className="space-y-6">
            {!isCollegeLoggedIn && (
              <div className="max-w-md mx-auto mb-2">
                <button
                  onClick={() => setActiveTab('landing')}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
                </button>
              </div>
            )}
            {!isCollegeLoggedIn ? (
              <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <School className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-white">College Scout Login</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Authenticates against the <code className="text-amber-300">COLLEGES</code> table (Endpoint: <code className="text-amber-300">POST /api/college/login</code>)
                  </p>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 mb-6 text-xs text-amber-300">
                  <div className="font-semibold text-amber-200 mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Registered College Account:
                  </div>
                  <div>Email: <strong className="font-mono text-white">college@atss.edu</strong></div>
                </div>

                <form id="college-auth-form" name="college_auth_form" onSubmit={handleCollegeAuth} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">College Email</label>
                    <input
                      id="college-email"
                      name="college_email"
                      type="email"
                      autoComplete="username"
                      required
                      value={collegeEmail}
                      onChange={e => setCollegeEmail(e.target.value)}
                      placeholder="e.g. college@atss.edu"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Enter your full college email address (e.g. college@atss.edu)</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
                    <div className="relative">
                      <input
                        id="college-password"
                        name="college_password"
                        type={showCollegePassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={collegePassword}
                        onChange={e => setCollegePassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-3 pr-10 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCollegePassword(!showCollegePassword)}
                        aria-label={showCollegePassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded transition focus:outline-none focus:text-amber-400 cursor-pointer"
                      >
                        {showCollegePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 mt-2"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login to College Scout Portal</span>
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                {/* College Header Bar */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <School className="w-5 h-5 text-amber-400" />
                      <h2 className="text-lg font-bold text-white">
                        {currentCollege?.college_name || currentCollege?.name || 'State Sports & Athletic Institute'}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Scouting & Squad Roster | Connected as: <span className="text-slate-200 font-mono">{currentCollege?.email || collegeEmail}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        if (authToken) {
                          fetchCollegeStudents(authToken);
                          fetchCollegeTeams(authToken);
                        } else {
                          fetchStudents();
                        }
                      }}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Activity className="w-3.5 h-3.5 text-amber-400" />
                      <span>Refresh Roster & Squads</span>
                    </button>
                    <button
                      onClick={handleSignOutCollege}
                      className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-medium transition cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>

                {/* College Portal Sub-Navigation Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
                  <button
                    onClick={() => setActiveCollegeView('squads')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeCollegeView === 'squads'
                        ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Team Rosters & Squads</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeCollegeView === 'squads' ? 'bg-slate-950/40 text-slate-950' : 'bg-slate-800 text-amber-400'
                    }`}>
                      {collegeTeams.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveCollegeView('scout')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeCollegeView === 'scout'
                        ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Scout Athlete Talent</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeCollegeView === 'scout' ? 'bg-slate-950/40 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}>
                      {allStudents.length}
                    </span>
                  </button>
                </div>

                {/* ============================================================ */}
                {/* SUB-VIEW 1: TEAM ROSTERS & SQUADS DASHBOARD */}
                {/* ============================================================ */}
                {activeCollegeView === 'squads' && (
                  <div className="space-y-6">
                    {/* Sport Filters & Gender Squad Toggles */}
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                      {/* Top Row: Sport Selector */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-amber-400" />
                            <span>Filter by Sport:</span>
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Required Sports: Volleyball, Kabaddi, Athletics, Cricket
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {(['All', 'Volleyball', 'Kabaddi', 'Athletics', 'Cricket'] as const).map((sport) => {
                            const count = sport === 'All'
                              ? collegeTeams.length
                              : collegeTeams.filter(t => t.sport_name?.toLowerCase() === sport.toLowerCase()).length;
                            const isSelected = activeSportFilter === sport;
                            return (
                              <button
                                key={sport}
                                onClick={() => setActiveSportFilter(sport)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                                  isSelected
                                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                }`}
                              >
                                <span>{sport === 'All' ? 'All Sports' : sport}</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                                  isSelected ? 'bg-slate-950/30 text-slate-950' : 'bg-slate-800 text-slate-400'
                                }`}>
                                  {count}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Bottom Row: Gender Squad Toggle */}
                      <div className="pt-3 border-t border-slate-800/80">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-sky-400" />
                            <span>Squad Category:</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {(['All', 'Boys', 'Girls', 'Unassigned'] as const).map((genderOption) => {
                            const count = genderOption === 'All'
                              ? collegeTeams.filter(t => activeSportFilter === 'All' || t.sport_name?.toLowerCase() === activeSportFilter.toLowerCase()).length
                              : genderOption === 'Unassigned'
                              ? collegeTeams.filter(t => (activeSportFilter === 'All' || t.sport_name?.toLowerCase() === activeSportFilter.toLowerCase()) && t.gender !== 'Boys' && t.gender !== 'Girls').length
                              : collegeTeams.filter(t => (activeSportFilter === 'All' || t.sport_name?.toLowerCase() === activeSportFilter.toLowerCase()) && t.gender === genderOption).length;
                            const isSelected = activeGenderFilter === genderOption;
                            return (
                              <button
                                key={genderOption}
                                onClick={() => setActiveGenderFilter(genderOption)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                                  isSelected
                                    ? genderOption === 'Boys'
                                      ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20'
                                      : genderOption === 'Girls'
                                      ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20'
                                      : genderOption === 'Unassigned'
                                      ? 'bg-slate-700 text-white shadow-md'
                                      : 'bg-amber-500 text-slate-950'
                                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                }`}
                              >
                                <span>{genderOption === 'All' ? 'All Squads' : genderOption === 'Unassigned' ? 'Unassigned / Open' : `${genderOption} Squad`}</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                                  isSelected ? 'bg-black/30 text-white' : 'bg-slate-800 text-slate-400'
                                }`}>
                                  {count}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Quick Sport Squad Summary Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {(['Volleyball', 'Kabaddi', 'Athletics', 'Cricket'] as const).map((sport) => {
                        const boysCount = collegeTeams.filter(t => t.sport_name?.toLowerCase() === sport.toLowerCase() && t.gender === 'Boys').length;
                        const girlsCount = collegeTeams.filter(t => t.sport_name?.toLowerCase() === sport.toLowerCase() && t.gender === 'Girls').length;
                        const unassignedCount = collegeTeams.filter(t => t.sport_name?.toLowerCase() === sport.toLowerCase() && t.gender !== 'Boys' && t.gender !== 'Girls').length;
                        return (
                          <div
                            key={sport}
                            onClick={() => {
                              setActiveSportFilter(sport);
                              setActiveGenderFilter('All');
                            }}
                            className={`p-3.5 rounded-xl border transition cursor-pointer ${
                              activeSportFilter === sport
                                ? 'bg-amber-500/10 border-amber-500 shadow-md'
                                : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-bold text-white text-xs">{sport}</span>
                              <Trophy className="w-3.5 h-3.5 text-amber-400" />
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                              <div className="bg-slate-950 px-2 py-1 rounded border border-blue-500/30 text-blue-300">
                                Boys: <strong>{boysCount}</strong>
                              </div>
                              <div className="bg-slate-950 px-2 py-1 rounded border border-purple-500/30 text-purple-300">
                                Girls: <strong>{girlsCount}</strong>
                              </div>
                            </div>
                            {unassignedCount > 0 && (
                              <div className="mt-1 text-[9px] text-slate-400">
                                Unassigned: <strong className="text-slate-300">{unassignedCount}</strong>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Squad Members Roster Grid */}
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-amber-400" />
                          <h3 className="font-bold text-white text-sm">
                            {activeSportFilter === 'All' ? 'All College Teams' : `${activeSportFilter} Team`}
                            {activeGenderFilter === 'All' ? ' — All Squads' : activeGenderFilter === 'Unassigned' ? ' — Unassigned Squads' : ` — ${activeGenderFilter} Squad`}
                          </h3>
                        </div>
                        <span className="text-xs text-slate-400">
                          Showing {collegeTeams.filter(t => {
                            if (activeSportFilter !== 'All' && t.sport_name?.toLowerCase() !== activeSportFilter.toLowerCase()) return false;
                            if (activeGenderFilter === 'Boys' && t.gender !== 'Boys') return false;
                            if (activeGenderFilter === 'Girls' && t.gender !== 'Girls') return false;
                            if (activeGenderFilter === 'Unassigned' && (t.gender === 'Boys' || t.gender === 'Girls')) return false;
                            return true;
                          }).length} athletes
                        </span>
                      </div>

                      {loadingTeams ? (
                        <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-xs">
                          Loading squad rosters from database...
                        </div>
                      ) : collegeTeams.filter(t => {
                        if (activeSportFilter !== 'All' && t.sport_name?.toLowerCase() !== activeSportFilter.toLowerCase()) return false;
                        if (activeGenderFilter === 'Boys' && t.gender !== 'Boys') return false;
                        if (activeGenderFilter === 'Girls' && t.gender !== 'Girls') return false;
                        if (activeGenderFilter === 'Unassigned' && (t.gender === 'Boys' || t.gender === 'Girls')) return false;
                        return true;
                      }).length === 0 ? (
                        <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-2xl p-6">
                          <Trophy className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                          <p className="text-sm font-semibold text-white">No athletes assigned to this squad yet</p>
                          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                            Recruit athletes from the registered talent pool into the {activeSportFilter !== 'All' ? activeSportFilter : ''} {activeGenderFilter !== 'All' ? activeGenderFilter + ' squad' : 'team roster'}.
                          </p>
                          <button
                            onClick={() => {
                              if (activeSportFilter !== 'All') setTeamSportName(activeSportFilter);
                              if (activeGenderFilter === 'Boys' || activeGenderFilter === 'Girls') setTeamGender(activeGenderFilter);
                              setActiveCollegeView('scout');
                            }}
                            className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition shadow-md shadow-amber-500/20"
                          >
                            Scout Athletes for this Squad
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {collegeTeams.filter(t => {
                            if (activeSportFilter !== 'All' && t.sport_name?.toLowerCase() !== activeSportFilter.toLowerCase()) return false;
                            if (activeGenderFilter === 'Boys' && t.gender !== 'Boys') return false;
                            if (activeGenderFilter === 'Girls' && t.gender !== 'Girls') return false;
                            if (activeGenderFilter === 'Unassigned' && (t.gender === 'Boys' || t.gender === 'Girls')) return false;
                            return true;
                          }).map((team) => (
                            <div
                              key={team.id}
                              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-xl flex flex-col justify-between"
                            >
                              <div>
                                {/* Header: Student name, sport & squad badge */}
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <h4 className="font-bold text-white text-base">
                                      {team.student?.student_name || team.student?.name || `Athlete #${team.student_id}`}
                                    </h4>
                                    <p className="text-xs text-slate-400">{team.student?.course || team.student?.email || 'Registered Athlete'}</p>
                                  </div>
                                  <span className="text-[10px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                                    ID: {team.student_id}
                                  </span>
                                </div>

                                {/* Sport & Squad Badges */}
                                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                                    <Trophy className="w-3 h-3 text-amber-400" />
                                    {team.sport_name}
                                  </span>

                                  {team.gender === 'Boys' ? (
                                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30 flex items-center gap-1">
                                      <Users className="w-3 h-3 text-blue-400" />
                                      Boys Squad
                                    </span>
                                  ) : team.gender === 'Girls' ? (
                                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                                      <Users className="w-3 h-3 text-purple-400" />
                                      Girls Squad
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                                      Unassigned Category
                                    </span>
                                  )}

                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                    {team.team_status || 'Selected'}
                                  </span>
                                </div>

                                {/* Practice Schedule */}
                                <div className="mt-4 pt-3 border-t border-slate-800">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] uppercase font-semibold text-slate-400 flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-amber-400" />
                                      Practice Schedule:
                                    </span>
                                    <button
                                      onClick={() => {
                                        setEditingTeam(team);
                                        setEditPracticeTime(team.practice_time || '');
                                        setEditGender((team.gender === 'Boys' || team.gender === 'Girls') ? team.gender : '');
                                      }}
                                      className="text-[10px] text-amber-400 hover:underline cursor-pointer flex items-center gap-1"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                  </div>
                                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs text-white font-medium">
                                    {team.practice_time || 'Schedule to be assigned'}
                                  </div>
                                </div>

                                {/* Sports Kit Sizes (actual data from student_clothing) */}
                                <div className="mt-3.5 pt-3 border-t border-slate-800">
                                  <span className="text-[10px] uppercase font-semibold text-slate-400 block mb-1.5 flex items-center gap-1">
                                    <Shirt className="w-3 h-3 text-amber-400" />
                                    <span>Sports Kit Sizes:</span>
                                  </span>
                                  <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                                    <div className="bg-slate-950 p-1.5 rounded border border-slate-800">
                                      <span className="text-[9px] text-slate-500 block uppercase font-mono">T-Shirt</span>
                                      <span className="font-bold text-amber-300">{team.clothing?.tshirt_size || 'Not set'}</span>
                                    </div>
                                    <div className="bg-slate-950 p-1.5 rounded border border-slate-800">
                                      <span className="text-[9px] text-slate-500 block uppercase font-mono">Jersey</span>
                                      <span className="font-bold text-amber-300">{team.clothing?.jersey_size || 'Not set'}</span>
                                    </div>
                                    <div className="bg-slate-950 p-1.5 rounded border border-slate-800">
                                      <span className="text-[9px] text-slate-500 block uppercase font-mono">Track Suit</span>
                                      <span className="font-bold text-amber-300">{team.clothing?.tracksuit_size || 'Not set'}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Certificates on File (actual data from student_certificates) */}
                                <div className="mt-3.5 pt-3 border-t border-slate-800">
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[10px] uppercase font-semibold text-slate-400 flex items-center gap-1">
                                      <FileCheck className="w-3 h-3 text-emerald-400" />
                                      <span>Certificates:</span>
                                    </span>
                                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                      {team.certificates?.length || 0}
                                    </span>
                                  </div>
                                  {!team.certificates || team.certificates.length === 0 ? (
                                    <p className="text-[11px] text-slate-500 italic">No certificates recorded</p>
                                  ) : (
                                    <div className="space-y-1.5 max-h-24 overflow-y-auto pr-0.5">
                                      {team.certificates.map((cert, cIdx) => (
                                        <div key={cert.id || cIdx} className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-[11px]">
                                          <div className="flex items-center justify-between font-semibold text-white">
                                            <span className="truncate">{cert.title}</span>
                                            <span className="text-[9px] text-amber-400 ml-1 shrink-0">{cert.sport_name}</span>
                                          </div>
                                          {cert.achievement && (
                                            <p className="text-[10px] text-slate-400 truncate mt-0.5">{cert.achievement}</p>
                                          )}
                                          {cert.date_received && (
                                            <p className="text-[9px] text-slate-500 mt-0.5">Received: {cert.date_received}</p>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Card Action: Safe Removal */}
                              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    setEditingTeam(team);
                                    setEditPracticeTime(team.practice_time || '');
                                    setEditGender((team.gender === 'Boys' || team.gender === 'Girls') ? team.gender : '');
                                  }}
                                  className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit Schedule</span>
                                </button>
                                <button
                                  onClick={() => setTeamToRemove(team)}
                                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold rounded-lg transition flex items-center gap-1 cursor-pointer"
                                  title="Remove from squad roster"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ============================================================ */}
                {/* SUB-VIEW 2: SCOUT ATHLETE TALENT & TALENT POOL */}
                {/* ============================================================ */}
                {activeCollegeView === 'scout' && (
                  <div className="space-y-6">
                    {/* Section: Athlete Skill Level Distribution (Recharts Pie Chart) */}
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2 mb-6">
                        <div>
                          <div className="flex items-center gap-2">
                            <PieChartIcon className="w-5 h-5 text-orange-400" />
                            <h3 className="text-base font-bold text-white">Student Skill Level Distribution</h3>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Visual breakdown of registered athlete talent by proficiency tier
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-slate-300">
                            Total Sports Profiles: <strong className="text-white">{skillData.reduce((acc, d) => acc + d.value, 0)}</strong>
                          </span>
                          <span className="px-2.5 py-1 bg-orange-500/10 border border-orange-500/30 rounded-lg text-orange-400">
                            Athletes: <strong className="text-white">{allStudents.length}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        {/* Left Column: Recharts Pie Chart */}
                        <div className="lg:col-span-7 h-72 w-full flex items-center justify-center">
                          {skillData.length === 0 ? (
                            <div className="text-center text-slate-500 text-xs py-8">
                              No registered sports profiles available yet.
                            </div>
                          ) : (
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={skillData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={60}
                                  outerRadius={95}
                                  paddingAngle={4}
                                  dataKey="value"
                                  nameKey="name"
                                >
                                  {skillData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                  ))}
                                </Pie>
                                <Tooltip
                                  contentStyle={{
                                    backgroundColor: '#0f172a',
                                    borderColor: '#334155',
                                    borderRadius: '0.75rem',
                                    color: '#f8fafc',
                                    fontSize: '0.75rem',
                                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)'
                                  }}
                                  formatter={(value: any, name: any) => [`${value} athletes`, `${name}`]}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          )}
                        </div>

                        {/* Right Column: Breakdown Cards / Legend with Interactive Filter */}
                        <div className="lg:col-span-5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                              Proficiency Breakdown
                            </span>
                            {filterLevel !== 'All' && (
                              <button
                                onClick={() => setFilterLevel('All')}
                                className="text-[11px] text-orange-400 hover:underline cursor-pointer"
                              >
                                Reset Filter ({filterLevel})
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                            {skillData.map((item) => {
                              const total = skillData.reduce((acc, d) => acc + d.value, 0) || 1;
                              const percentage = Math.round((item.value / total) * 100);
                              const isSelected = filterLevel === item.name;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setFilterLevel(isSelected ? 'All' : item.name)}
                                  className={`p-3 rounded-xl flex items-center justify-between text-xs transition cursor-pointer group border ${
                                    isSelected
                                      ? 'bg-orange-500/10 border-orange-500 text-white shadow-md'
                                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                                  }`}
                                  title={`Click to filter roster by ${item.name}`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                                      style={{ backgroundColor: item.color }}
                                    />
                                    <div>
                                      <span className="font-semibold text-slate-200 group-hover:text-white transition">
                                        {item.name}
                                      </span>
                                      <span className="text-[10px] text-slate-500 block">
                                        {percentage}% of registered talent
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-sm font-bold text-white">
                                      {item.value}
                                    </span>
                                    <span className="text-[10px] text-slate-500 block">
                                      {item.value === 1 ? 'athlete' : 'athletes'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <p className="text-[11px] text-slate-500 pt-1">
                            💡 Click any tier to filter the talent roster below by that skill level.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Search & Filter Controls */}
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row items-center gap-3">
                      <div className="relative flex-1 w-full">
                        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={searchSportQuery}
                          onChange={e => setSearchSportQuery(e.target.value)}
                          placeholder="Search by student name, department, or sport..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Filter className="w-4 h-4 text-slate-400" />
                        <select
                          value={filterLevel}
                          onChange={e => setFilterLevel(e.target.value)}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="All">All Skill Levels</option>
                          <option value="National">National</option>
                          <option value="State Level">State Level</option>
                          <option value="Advanced">Advanced</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Beginner">Beginner</option>
                        </select>
                      </div>
                    </div>

                    {/* Students List (GET /api/students) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredStudents.length === 0 ? (
                        <div className="col-span-full py-12 text-center text-slate-400 bg-slate-900 border border-slate-800 rounded-2xl">
                          <Users className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                          <p className="text-sm font-semibold text-white">No students matched the filter</p>
                          <p className="text-xs text-slate-500 mt-1">Try clearing your search query</p>
                        </div>
                      ) : (
                        filteredStudents.map(st => (
                          <div
                            key={st.id}
                            className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-xl flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="font-bold text-white text-base">{st.student_name || st.name}</h3>
                                  <p className="text-xs text-slate-400">{st.course || st.department || 'General'}</p>
                                </div>
                                <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                                  ID: {st.id}
                                </span>
                              </div>

                              <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
                                <span className="text-[11px] uppercase font-semibold text-slate-400 block">
                                  Registered Sports & Skills:
                                </span>

                                {!st.sports || st.sports.length === 0 ? (
                                  <p className="text-xs text-slate-500 italic">No sports registered yet</p>
                                ) : (
                                  <div className="space-y-2">
                                    {st.sports.map((sp, idx) => (
                                      <div
                                        key={sp.id || idx}
                                        className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-xs"
                                      >
                                        <div className="flex items-center justify-between font-semibold">
                                          <span className="text-white">{sp.sport_name}</span>
                                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                            {sp.skill_level}
                                          </span>
                                        </div>
                                        {sp.achievements && (
                                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                                            {sp.achievements}
                                          </p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Sports Kit Sizes (College Scouting View) */}
                              <div className="mt-3.5 pt-3 border-t border-slate-800">
                                <span className="text-[11px] uppercase font-semibold text-slate-400 block mb-1.5 flex items-center gap-1.5">
                                  <Shirt className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Sports Kit Sizes:</span>
                                </span>
                                <div className="grid grid-cols-3 gap-1.5 text-center">
                                  <div className="bg-slate-950 p-1.5 rounded border border-slate-800/80">
                                    <span className="text-[9px] text-slate-500 block uppercase font-mono">T-Shirt</span>
                                    <span className="font-bold text-xs text-amber-300">{st.clothing?.tshirt_size || 'M'}</span>
                                  </div>
                                  <div className="bg-slate-950 p-1.5 rounded border border-slate-800/80">
                                    <span className="text-[9px] text-slate-500 block uppercase font-mono">Jersey</span>
                                    <span className="font-bold text-xs text-amber-300">{st.clothing?.jersey_size || 'M'}</span>
                                  </div>
                                  <div className="bg-slate-950 p-1.5 rounded border border-slate-800/80">
                                    <span className="text-[9px] text-slate-500 block uppercase font-mono">Track Suit</span>
                                    <span className="font-bold text-xs text-amber-300">{st.clothing?.tracksuit_size || 'L'}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Certificates & Honors (College Scouting View) */}
                              <div className="mt-3.5 pt-3 border-t border-slate-800">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[11px] uppercase font-semibold text-slate-400 flex items-center gap-1.5">
                                    <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Certificates:</span>
                                  </span>
                                  <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                    {st.certificates?.length || 0}
                                  </span>
                                </div>
                                {!st.certificates || st.certificates.length === 0 ? (
                                  <p className="text-[11px] text-slate-500 italic">No certificates recorded</p>
                                ) : (
                                  <div className="space-y-1.5 max-h-24 overflow-y-auto pr-0.5">
                                    {st.certificates.map((cert, cIdx) => (
                                      <div key={cert.id || cIdx} className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-[11px]">
                                        <div className="flex items-center justify-between font-semibold text-white">
                                          <span className="truncate">{cert.title}</span>
                                          <span className="text-[9px] text-amber-400 ml-1 shrink-0">{cert.sport_name}</span>
                                        </div>
                                        {cert.achievement && (
                                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{cert.achievement}</p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Select for Team Button */}
                            <div className="mt-5 pt-3 border-t border-slate-800">
                              <button
                                onClick={() => {
                                  setSelectedStudentForTeam(st);
                                  setTeamSportName((st.sports?.[0]?.sport_name || 'Volleyball').trim());
                                  setTeamGender('Boys');
                                  setTeamPracticeTime('Mon / Wed / Fri: 06:00 AM - 08:00 AM');
                                  setTeamModalError(null);
                                  setIsCreatingTeam(false);
                                }}
                                className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/10"
                              >
                                <Trophy className="w-3.5 h-3.5" />
                                <span>Recruit for College Team Squad</span>
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Team Selection Modal (Updated with Sport Selection and Squad Category) */}
                {selectedStudentForTeam && (
                  <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-5 h-5 text-amber-400" />
                          <h3 className="font-bold text-white text-base">Select for College Team Squad</h3>
                        </div>
                        <button
                          onClick={() => setSelectedStudentForTeam(null)}
                          className="text-slate-400 hover:text-white text-sm cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs">
                        <div className="text-slate-400">Target Athlete:</div>
                        <div className="text-sm font-bold text-white">{selectedStudentForTeam.student_name || selectedStudentForTeam.name}</div>
                        <div className="text-slate-400">{selectedStudentForTeam.email}</div>
                      </div>

                      <form onSubmit={handleCreateTeam} className="space-y-4">
                        {/* 1. Sport Selection */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">Sport for Team</label>
                          <div className="grid grid-cols-2 gap-2 mb-2">
                            {(['Volleyball', 'Kabaddi', 'Athletics', 'Cricket'] as const).map((sp) => (
                              <button
                                key={sp}
                                type="button"
                                onClick={() => setTeamSportName(sp)}
                                className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition text-center cursor-pointer ${
                                  teamSportName === sp
                                    ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
                                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                }`}
                              >
                                {sp}
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            required
                            value={teamSportName}
                            onChange={e => setTeamSportName(e.target.value)}
                            placeholder="Sport name"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        {/* 2. Squad Category (Boys / Girls / Unassigned) */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                            Squad Category
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => setTeamGender('Boys')}
                              className={`py-2 px-2 rounded-lg text-xs font-semibold border transition flex items-center justify-center gap-1 cursor-pointer ${
                                teamGender === 'Boys'
                                  ? 'bg-blue-500 text-white border-blue-500 font-bold shadow-md shadow-blue-500/20'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Boys Squad</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setTeamGender('Girls')}
                              className={`py-2 px-2 rounded-lg text-xs font-semibold border transition flex items-center justify-center gap-1 cursor-pointer ${
                                teamGender === 'Girls'
                                  ? 'bg-purple-500 text-white border-purple-500 font-bold shadow-md shadow-purple-500/20'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Girls Squad</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setTeamGender('')}
                              className={`py-2 px-2 rounded-lg text-xs font-semibold border transition flex items-center justify-center gap-1 cursor-pointer ${
                                teamGender === ''
                                  ? 'bg-slate-700 text-white border-slate-600 font-bold'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>Unassigned</span>
                            </button>
                          </div>
                        </div>

                        {/* 3. Practice Time Schedule */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">Practice Time Schedule</label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {[
                              'Mon-Fri: 06:00 AM - 08:00 AM',
                              'Mon / Wed / Fri: 04:00 PM - 06:00 PM',
                              'Tue / Thu / Sat: 06:30 AM - 08:30 AM'
                            ].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setTeamPracticeTime(preset)}
                                className="text-[10px] px-2 py-1 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded border border-slate-800 cursor-pointer"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            required
                            value={teamPracticeTime}
                            onChange={e => setTeamPracticeTime(e.target.value)}
                            placeholder="e.g. Mon-Fri 06:00 AM - 08:00 AM"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        {teamModalError && (
                          <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-lg text-rose-300 text-xs flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                            <div className="flex-1">
                              <span className="font-medium">{teamModalError}</span>
                              {(teamModalError.toLowerCase().includes('session') || teamModalError.toLowerCase().includes('authentication') || teamModalError.toLowerCase().includes('log in')) && (
                                <div className="mt-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedStudentForTeam(null);
                                      setTeamModalError(null);
                                      handleSignOutCollege();
                                    }}
                                    className="text-amber-400 hover:text-amber-300 underline font-semibold text-[11px] cursor-pointer"
                                  >
                                    Click here to Sign In Again
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="pt-2 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudentForTeam(null);
                              setTeamModalError(null);
                            }}
                            className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isCreatingTeam}
                            className={`px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-amber-500/20 cursor-pointer flex items-center gap-1.5 ${
                              isCreatingTeam ? 'opacity-70 cursor-not-allowed' : ''
                            }`}
                          >
                            {isCreatingTeam ? (
                              <>
                                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                                <span>Recruiting to Squad...</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-4 h-4" />
                                <span>Confirm Squad Recruitment</span>
                              </>
                            )}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Edit Team Schedule / Squad Modal */}
                {editingTeam && (
                  <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <div className="flex items-center gap-2">
                          <Edit3 className="w-5 h-5 text-amber-400" />
                          <h3 className="font-bold text-white text-base">Update Squad Assignment</h3>
                        </div>
                        <button
                          onClick={() => setEditingTeam(null)}
                          className="text-slate-400 hover:text-white text-sm cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs">
                        <div className="text-slate-400">Athlete:</div>
                        <div className="text-sm font-bold text-white">{editingTeam.student?.name || editingTeam.student?.student_name || `Athlete #${editingTeam.student_id}`}</div>
                        <div className="text-amber-400 font-semibold">{editingTeam.sport_name} Team</div>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleUpdateTeam(editingTeam.id, {
                            practice_time: editPracticeTime,
                            gender: editGender || null
                          });
                        }}
                        className="space-y-4"
                      >
                        {/* Squad Category */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">Squad Category</label>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => setEditGender('Boys')}
                              className={`py-2 px-2 rounded-lg text-xs font-semibold border transition flex items-center justify-center gap-1 cursor-pointer ${
                                editGender === 'Boys'
                                  ? 'bg-blue-500 text-white border-blue-500 font-bold'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Boys Squad</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setEditGender('Girls')}
                              className={`py-2 px-2 rounded-lg text-xs font-semibold border transition flex items-center justify-center gap-1 cursor-pointer ${
                                editGender === 'Girls'
                                  ? 'bg-purple-500 text-white border-purple-500 font-bold'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Girls Squad</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setEditGender('')}
                              className={`py-2 px-2 rounded-lg text-xs font-semibold border transition flex items-center justify-center gap-1 cursor-pointer ${
                                editGender === ''
                                  ? 'bg-slate-700 text-white border-slate-600 font-bold'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>Unassigned</span>
                            </button>
                          </div>
                        </div>

                        {/* Practice Schedule */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1.5">Practice Schedule</label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {[
                              'Mon-Fri: 06:00 AM - 08:00 AM',
                              'Mon / Wed / Fri: 04:00 PM - 06:00 PM',
                              'Tue / Thu / Sat: 06:30 AM - 08:30 AM'
                            ].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setEditPracticeTime(preset)}
                                className="text-[10px] px-2 py-1 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded border border-slate-800 cursor-pointer"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            required
                            value={editPracticeTime}
                            onChange={e => setEditPracticeTime(e.target.value)}
                            placeholder="e.g. Mon-Fri 06:00 AM - 08:00 AM"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div className="pt-2 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingTeam(null)}
                            className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-amber-500/20 cursor-pointer"
                          >
                            Save Changes
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Safe Remove Confirmation Modal */}
                {teamToRemove && (
                  <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-rose-500/30 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                      <div className="flex items-center gap-2 text-rose-400">
                        <Trash2 className="w-5 h-5" />
                        <h3 className="font-bold text-white text-base">Remove from Squad Roster</h3>
                      </div>

                      <p className="text-xs text-slate-300">
                        Are you sure you want to remove <strong className="text-white">{teamToRemove.student?.name || teamToRemove.student?.student_name || 'this athlete'}</strong> from the <strong className="text-amber-400">{teamToRemove.sport_name}</strong> {teamToRemove.gender ? teamToRemove.gender + ' squad' : 'roster'}?
                      </p>

                      <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[11px] text-slate-400">
                        🛡️ <strong>Safe Removal:</strong> This will delete this team selection assignment from the database. The student&apos;s account, sport skill profile, kit sizes, and certificates will remain completely intact.
                      </div>

                      <div className="pt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isRemovingTeam}
                          onClick={() => setTeamToRemove(null)}
                          className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isRemovingTeam}
                          onClick={() => handleRemoveTeam(teamToRemove.id)}
                          className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-600/20 cursor-pointer"
                        >
                          {isRemovingTeam ? 'Removing...' : 'Confirm Remove'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: ADMIN PORTAL */}
        {/* ============================================================ */}
        {activeTab === 'admin' && (
          <div className="space-y-6">
            {!isAdminLoggedIn && (
              <div className="max-w-md mx-auto mb-2">
                <button
                  onClick={() => setActiveTab('landing')}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
                </button>
              </div>
            )}
            {!isAdminLoggedIn ? (
              <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Shield className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-white">System Admin Login</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Endpoint: <code className="text-amber-300">POST /api/admin/login</code>
                  </p>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 mb-6 text-xs text-amber-300">
                  <div className="font-semibold text-amber-200 mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Administrator Account:
                  </div>
                  <div>Email: <strong className="font-mono text-white">admin@gmail.com</strong></div>
                </div>

                <form id="admin-auth-form" name="admin_auth_form" onSubmit={handleAdminAuth} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Email</label>
                    <input
                      id="admin-email"
                      name="admin_email"
                      type="email"
                      autoComplete="username"
                      required
                      value={adminEmail}
                      onChange={e => setAdminEmail(e.target.value)}
                      placeholder="e.g. admin@gmail.com"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Enter your full administrator email address (e.g. admin@gmail.com)</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
                    <div className="relative">
                      <input
                        id="admin-password"
                        name="admin_password"
                        type={showAdminPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={adminPassword}
                        onChange={e => setAdminPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-3 pr-10 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPassword(!showAdminPassword)}
                        aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded transition focus:outline-none focus:text-amber-400 cursor-pointer"
                      >
                        {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 mt-2"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login as Administrator</span>
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-amber-400" />
                      <h2 className="text-lg font-bold text-white">Sports Talent Central Administration</h2>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Logged in as admin@gmail.com</p>
                  </div>
                  <button
                    onClick={() => setIsAdminLoggedIn(false)}
                    className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-medium transition"
                  >
                    Sign Out
                  </button>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                    <span className="text-xs text-slate-400">Total Registered Athletes</span>
                    <div className="text-2xl font-bold text-white mt-1">{allStudents.length}</div>
                    <span className="text-[10px] text-amber-400 mt-2 block">Table: STUDENTS</span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                    <span className="text-xs text-slate-400">Total Sports Profiles</span>
                    <div className="text-2xl font-bold text-white mt-1">
                      {allStudents.reduce((acc, s) => acc + (s.sports?.length || 0), 0)}
                    </div>
                    <span className="text-[10px] text-amber-400 mt-2 block">Table: SPORTS</span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                    <span className="text-xs text-slate-400">Active Colleges</span>
                    <div className="text-2xl font-bold text-white mt-1">1</div>
                    <span className="text-[10px] text-amber-400 mt-2 block">Table: COLLEGES</span>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                    <span className="text-xs text-slate-400">Flask CORS & Supabase</span>
                    <div className="text-2xl font-bold text-emerald-400 mt-1">Active</div>
                    <span className="text-[10px] text-emerald-500 mt-2 block">API Engine Ready</span>
                  </div>
                </div>

                {/* Table Data Preview */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                  <h3 className="text-sm font-bold text-white mb-4">All Registered Students</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="pb-3 font-semibold">ID</th>
                          <th className="pb-3 font-semibold">Name</th>
                          <th className="pb-3 font-semibold">Email</th>
                          <th className="pb-3 font-semibold">Course</th>
                          <th className="pb-3 font-semibold">Sports Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {allStudents.map(st => (
                          <tr key={st.id} className="text-slate-300">
                            <td className="py-2.5 font-mono text-[11px]">{st.id}</td>
                            <td className="py-2.5 font-medium text-white">{st.student_name || st.name}</td>
                            <td className="py-2.5">{st.email}</td>
                            <td className="py-2.5">{st.course || st.department || 'General'}</td>
                            <td className="py-2.5">
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-semibold">
                                {st.sports?.length || 0}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: INTERACTIVE API TESTER (SWAGGER / POSTMAN STYLE) */}
        {/* ============================================================ */}
        {activeTab === 'api' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-amber-400" />
                    Interactive REST API Console
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Execute and test all 8 required endpoints with live JSON responses
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Base URL:</span>
                  <code className="text-xs px-2.5 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-amber-300">
                    /api/*
                  </code>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
                {/* Left: Endpoint selector */}
                <div className="lg:col-span-4 space-y-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                    Select API Route
                  </span>
                  {apiEndpoints.map((ep, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedEndpoint(idx)}
                      className={`w-full text-left p-3 rounded-xl border text-xs transition flex items-start justify-between ${
                        selectedEndpoint === idx
                          ? 'bg-amber-500/10 border-amber-500/40 text-white shadow-md'
                          : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-950'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                              ep.method === 'GET'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-blue-500/20 text-blue-400'
                            }`}
                          >
                            {ep.method}
                          </span>
                          <span className="font-semibold text-slate-200">{ep.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1">{ep.url}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-600 mt-1" />
                    </button>
                  ))}
                </div>

                {/* Right: Request & Response Area */}
                <div className="lg:col-span-8 space-y-4">
                  {/* Endpoint Details */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-1 rounded font-mono font-bold text-xs ${
                            apiEndpoints[selectedEndpoint].method === 'GET'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-blue-500/20 text-blue-400'
                          }`}
                        >
                          {apiEndpoints[selectedEndpoint].method}
                        </span>
                        <code className="text-xs font-mono font-semibold text-white">
                          {apiEndpoints[selectedEndpoint].url}
                        </code>
                      </div>

                      <button
                        onClick={runApiTest}
                        disabled={apiLoading}
                        className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-lg transition flex items-center gap-1.5 shadow-md shadow-amber-500/20"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{apiLoading ? 'Sending...' : 'Send Request'}</span>
                      </button>
                    </div>

                    <p className="text-xs text-slate-400">
                      {apiEndpoints[selectedEndpoint].desc}
                    </p>
                  </div>

                  {/* Request Body Editor (for POST) */}
                  {apiEndpoints[selectedEndpoint].method === 'POST' && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                        <span>Request Payload (JSON)</span>
                        <button
                          onClick={() => setApiRequestBody(apiEndpoints[selectedEndpoint].defaultBody)}
                          className="text-[11px] text-amber-400 hover:underline"
                        >
                          Reset Example
                        </button>
                      </div>
                      <textarea
                        rows={6}
                        value={apiRequestBody}
                        onChange={e => setApiRequestBody(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-amber-200 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  )}

                  {/* Response Box */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                      <div className="flex items-center gap-2">
                        <span>Live Response</span>
                        {apiStatus && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              apiStatus >= 200 && apiStatus < 300
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            Status: {apiStatus}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs overflow-x-auto min-h-[160px] max-h-[350px]">
                      {apiLoading ? (
                        <div className="flex items-center justify-center h-28 text-slate-500">
                          <Activity className="w-5 h-5 animate-spin mr-2 text-amber-400" />
                          <span>Executing request...</span>
                        </div>
                      ) : apiResponse ? (
                        <pre className="text-emerald-300">
                          {JSON.stringify(apiResponse, null, 2)}
                        </pre>
                      ) : (
                        <div className="text-slate-600 flex flex-col items-center justify-center h-28">
                          <Terminal className="w-6 h-6 mb-1 opacity-50" />
                          <span>Click "Send Request" to test this endpoint</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: PYTHON & SUPABASE CODE VIEWER */}
        {/* ============================================================ */}
        {activeTab === 'code' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Code className="w-5 h-5 text-amber-400" />
                    Python Flask & Supabase Files
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Direct access to your created files: <code className="text-amber-300">config.py</code>, <code className="text-amber-300">app.py</code>, <code className="text-amber-300">schema.sql</code>, & <code className="text-amber-300">requirements.txt</code>
                  </p>
                </div>

                {/* Copy Button */}
                <button
                  onClick={() => copyToClipboard(codeFiles[codeTab])}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition self-start sm:self-auto"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
                  <span>{copiedCode ? 'Copied to Clipboard!' : 'Copy Current File'}</span>
                </button>
              </div>

              {/* File Selector Tabs */}
              <div className="flex items-center gap-2 mt-4 border-b border-slate-800 pb-3">
                <button
                  onClick={() => setCodeTab('config')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition ${
                    codeTab === 'config'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  config.py
                </button>
                <button
                  onClick={() => setCodeTab('app')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition ${
                    codeTab === 'app'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  app.py (Flask APIs)
                </button>
                <button
                  onClick={() => setCodeTab('schema')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition ${
                    codeTab === 'schema'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  schema.sql (Supabase DB)
                </button>
                <button
                  onClick={() => setCodeTab('req')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition ${
                    codeTab === 'req'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  requirements.txt
                </button>
              </div>

              {/* Code Display */}
              <div className="mt-4 relative">
                <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 overflow-x-auto max-h-[500px] leading-relaxed">
                  {codeFiles[codeTab]}
                </pre>
              </div>

              {/* Quick Run Instructions */}
              <div className="mt-6 p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-amber-400" />
                  How to run locally with Python:
                </div>
                <div className="space-y-1 text-slate-400 font-mono text-[11px]">
                  <p>1. Install dependencies: <code className="text-amber-300">pip install -r requirements.txt</code></p>
                  <p>2. Paste your Supabase URL & Key into <code className="text-amber-300">config.py</code></p>
                  <p>3. Run tables script in Supabase SQL editor: <code className="text-amber-300">schema.sql</code></p>
                  <p>4. Start Flask server: <code className="text-amber-300">python app.py</code> (runs on port 5000)</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 text-slate-500 text-xs py-4 text-center">
        Student Sport Analyser System • Centralized Sports Management for Colleges
      </footer>
    </div>
  );
}
