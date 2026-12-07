import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from project root with override: true so valid hashes in .env take precedence
for (const p of [path.resolve(process.cwd(), '.env'), path.resolve(__dirname, '.env'), '/app/applet/.env']) {
  if (fs.existsSync(p)) {
    dotenv.config({ path: p, override: true });
    break;
  }
}
dotenv.config({ override: true });

import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const app = express();
const PORT = 3000;

// Admin authentication configuration via server-side environment secrets
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase();
const ADMIN_PASSWORD_HASH = (process.env.ADMIN_PASSWORD_HASH || '').trim();

app.use(express.json());

// Supabase REST client configuration via fetch
const rawUrl = process.env.SUPABASE_URL || '';
const SUPABASE_BASE_URL = rawUrl && rawUrl !== 'paste-your-url-here'
  ? rawUrl.split('/rest/v1')[0].replace(/\/$/, '')
  : '';

// Secret service_role key for secure backend database operations (bypasses RLS on server only)
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '').trim();
// Public anon key fallback
const SUPABASE_ANON_KEY = (process.env.SUPABASE_KEY || '').trim();

// The backend server uses the service role key when available, otherwise falls back to the anon key
const SUPABASE_SERVER_KEY = (
  (SUPABASE_SERVICE_ROLE_KEY && SUPABASE_SERVICE_ROLE_KEY !== 'paste-your-service-role-key-here')
    ? SUPABASE_SERVICE_ROLE_KEY
    : SUPABASE_ANON_KEY
);

const isSupabaseConfigured = Boolean(
  SUPABASE_BASE_URL &&
  SUPABASE_SERVER_KEY &&
  SUPABASE_SERVER_KEY !== 'paste-your-anon-key-here' &&
  SUPABASE_SERVER_KEY !== 'paste-your-service-role-key-here'
);

const hasServiceRoleKey = Boolean(
  SUPABASE_SERVICE_ROLE_KEY &&
  SUPABASE_SERVICE_ROLE_KEY !== 'paste-your-service-role-key-here' &&
  SUPABASE_SERVICE_ROLE_KEY !== SUPABASE_ANON_KEY
);

async function supabaseFetch(table: string, options: {
  method?: string;
  query?: string;
  body?: any;
  prefer?: string;
} = {}) {
  if (!isSupabaseConfigured) return null;
  const method = options.method || 'GET';
  const queryStr = options.query ? `?${options.query}` : '';
  const url = `${SUPABASE_BASE_URL}/rest/v1/${table}${queryStr}`;

  const headers: Record<string, string> = {
    'apikey': SUPABASE_SERVER_KEY,
    'Authorization': `Bearer ${SUPABASE_SERVER_KEY}`,
    'Content-Type': 'application/json'
  };
  if (options.prefer) {
    headers['Prefer'] = options.prefer;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!res.ok) {
    const errorText = await res.text();
    let parsed: any;
    try {
      parsed = JSON.parse(errorText);
    } catch {
      parsed = null;
    }
    const err: any = new Error(parsed?.message || `Supabase error (${res.status}): ${errorText}`);
    err.status = res.status;
    err.code = parsed?.code;
    err.details = parsed?.details || errorText;
    throw err;
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ---------------------------------------------------------------------------
// Security & Authentication Sessions Store
// ---------------------------------------------------------------------------
export interface SessionUser {
  role: 'student' | 'college' | 'admin';
  id: number;
  college_id?: number;
  email: string;
  name?: string;
  createdAt: number;
}

// In-memory active session map (token -> SessionUser)
const activeSessions = new Map<string, SessionUser>();

function generateSessionToken(user: Omit<SessionUser, 'createdAt'>): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, {
    ...user,
    createdAt: Date.now()
  });
  return token;
}

function getSession(req: Request): SessionUser | null {
  const authHeader = req.headers.authorization;
  let token: string | undefined;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (req.headers['x-session-token']) {
    token = String(req.headers['x-session-token']).trim();
  } else if (req.query.token) {
    token = String(req.query.token).trim();
  }

  if (!token) return null;
  return activeSessions.get(token) || null;
}

// ---------------------------------------------------------------------------
// Interfaces & In-Memory Fallbacks
// ---------------------------------------------------------------------------
interface Student {
  id: number | string;
  college_id?: number | string;
  student_name?: string;
  name?: string;
  email: string;
  password?: string;
  phone?: string;
  course?: string;
  department?: string;
  year?: string;
  created_at?: string;
  sports?: Sport[];
  clothing?: StudentClothing | null;
  certificates?: StudentCertificate[];
}

interface Sport {
  id: number | string;
  student_id: number | string;
  sport_name: string;
  skill_level: string;
  achievements?: string;
  created_at?: string;
}

interface College {
  id: number | string;
  college_name?: string;
  name?: string;
  email: string;
  password?: string;
  location?: string;
}

interface Team {
  id: number | string;
  student_id: number | string;
  college_id?: number | string;
  sport_name: string;
  team_status: string;
  practice_time: string;
  gender?: string | null;
  created_at?: string;
}

interface StudentClothing {
  id?: number | string;
  student_id: number | string;
  tshirt_size: string;
  jersey_size: string;
  tracksuit_size: string;
  updated_at?: string;
}

interface StudentCertificate {
  id?: number | string;
  student_id: number | string;
  title: string;
  sport_name: string;
  achievement?: string;
  date_received?: string;
  created_at?: string;
}

const fallbackStudents: Student[] = [
  {
    id: 1,
    college_id: 1,
    student_name: 'Raj Mahajan',
    name: 'Raj Mahajan',
    email: 'rajmahajan@gmail.com',
    password: '$2b$10$cXHw7phqYoZCTSoJHgrUuedJDBuEJWcSmkqWvVc86vmOjtfupPPGG',
    course: 'B.com(c.a)',
    department: 'B.com(c.a)'
  }
];

const fallbackColleges: College[] = [
  {
    id: 1,
    college_name: 'ATSS COLLEGE OF BUSINESS STUDIES AND COMPUTER APPLICATION',
    name: 'ATSS COLLEGE OF BUSINESS STUDIES AND COMPUTER APPLICATION',
    email: 'college@atss.edu',
    password: '$2b$10$FcXNqMvVkUW8bom31asDKOedhw0zuG5hPMv3exidjELGgiB6IlzXS',
    location: 'Chinchwad, Pune'
  }
];

const fallbackSports: Sport[] = [
  {
    id: 1,
    student_id: 1,
    sport_name: 'Volleyball',
    skill_level: 'Intermediate',
    achievements: 'University Level Participation'
  }
];

const fallbackTeams: Team[] = [
  {
    id: 2,
    student_id: 1,
    college_id: 1,
    sport_name: 'Volleyball',
    team_status: 'Selected',
    practice_time: '9.00AM TO 12.00Pm'
  }
];

const fallbackClothing: StudentClothing[] = [
  {
    id: 1,
    student_id: 1,
    tshirt_size: 'L',
    jersey_size: 'L',
    tracksuit_size: 'XL',
    updated_at: new Date().toISOString()
  }
];

const fallbackCertificates: StudentCertificate[] = [
  {
    id: 1,
    student_id: 1,
    title: 'University Volleyball Silver Cup',
    sport_name: 'Volleyball',
    achievement: 'Runner-up, Inter-Collegiate Tournament',
    date_received: '2025-01-15',
    created_at: new Date().toISOString()
  }
];

// Helper to normalize student fields
function normalizeStudent(st: any): Student {
  const { password: _, ...safe } = st;
  const name = safe.student_name || safe.name || 'Student';
  const course = safe.course || safe.department || '';
  return {
    ...safe,
    name,
    student_name: name,
    course,
    department: course
  };
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

// Session Verification Route: GET /api/auth/me
app.get('/api/auth/me', (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Unauthorized or session expired' });
  }
  return res.json({ success: true, session });
});

// Database & Credential Health Diagnostic: GET /api/database/status
app.get('/api/database/status', async (req: Request, res: Response) => {
  const status: Record<string, any> = {
    isSupabaseConfigured,
    hasServiceRoleKey,
    keyType: hasServiceRoleKey ? 'service_role (secure server admin)' : 'anon / publishable (client public key)',
    supabaseUrlConfigured: Boolean(SUPABASE_BASE_URL),
    clothing_table_ready: false,
    certificates_table_ready: false,
    rlsWritePermission: false,
    error: null
  };

  if (!isSupabaseConfigured) {
    return res.json({ ...status, message: 'Supabase URL or Key not configured' });
  }

  try {
    // Read test
    const clothing = await supabaseFetch('student_clothing', { query: 'limit=1' });
    status.clothing_table_ready = Array.isArray(clothing);
    const certs = await supabaseFetch('student_certificates', { query: 'limit=1' });
    status.certificates_table_ready = Array.isArray(certs);

    // Check if writes can pass RLS
    status.rlsWritePermission = hasServiceRoleKey;
    return res.json({ success: true, ...status });
  } catch (err: any) {
    status.error = err.message;
    return res.status(500).json({ success: false, ...status });
  }
});

// 1. POST /api/student/register
app.post('/api/student/register', async (req: Request, res: Response) => {
  const { name, student_name, email, password, course, department, year, college_id } = req.body || {};
  const actualName = student_name || name;
  if (!actualName || !email || !password) {
    return res.status(400).json({ success: false, error: 'Name, email, and password are required' });
  }

  let courseStr = course;
  if (!courseStr) {
    const dept = String(department || '').trim();
    const yr = String(year || '').trim();
    if (dept && yr) courseStr = `${dept} - ${yr}`;
    else if (dept) courseStr = dept;
  }

  // Hash password before saving to database
  const hashedPassword = await bcrypt.hash(password, 10);

  if (isSupabaseConfigured) {
    try {
      const existing = await supabaseFetch('students', {
        query: `email=eq.${encodeURIComponent(email)}&select=*`
      });
      if (existing && existing.length > 0) {
        return res.status(409).json({ success: false, error: 'Email is already registered' });
      }

      const insertPayload: any = {
        college_id: college_id ? Number(college_id) : 1,
        student_name: actualName,
        email,
        password: hashedPassword,
        course: courseStr || 'General'
      };

      const inserted = await supabaseFetch('students', {
        method: 'POST',
        prefer: 'return=representation',
        body: insertPayload
      });

      const newRecord = inserted?.[0] || insertPayload;
      const safe = normalizeStudent(newRecord);

      const token = generateSessionToken({
        role: 'student',
        id: Number(safe.id),
        college_id: Number(safe.college_id || 1),
        email: safe.email,
        name: safe.student_name || safe.name
      });

      return res.status(201).json({
        success: true,
        message: 'Student registered successfully',
        token,
        student: safe
      });
    } catch (err: any) {
      console.error('Supabase register error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // Fallback
  const existing = fallbackStudents.find(s => s.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(409).json({ success: false, error: 'Email is already registered' });
  }
  const nextId = fallbackStudents.length + 1;
  const newStudent: Student = {
    id: nextId,
    college_id: 1,
    student_name: actualName,
    name: actualName,
    email,
    password: hashedPassword,
    course: courseStr || 'General',
    department: courseStr || 'General',
    sports: []
  };
  fallbackStudents.push(newStudent);
  const safe = normalizeStudent(newStudent);
  const token = generateSessionToken({
    role: 'student',
    id: Number(safe.id),
    college_id: 1,
    email: safe.email,
    name: safe.student_name || safe.name
  });

  return res.status(201).json({
    success: true,
    message: 'Student registered successfully',
    token,
    student: safe
  });
});

// 2. POST /api/student/login
app.post('/api/student/login', async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  if (isSupabaseConfigured) {
    try {
      // Query student by email
      const records = await supabaseFetch('students', {
        query: `email=eq.${encodeURIComponent(cleanEmail)}&select=*`
      });
      if (records && records.length > 0) {
        const student = records[0];
        const storedPwd = student.password || '';

        let passwordValid = false;
        let needsUpgrade = false;

        if (storedPwd.startsWith('$2a$') || storedPwd.startsWith('$2b$')) {
          passwordValid = await bcrypt.compare(password, storedPwd);
        } else if (storedPwd) {
          // Legacy plaintext verification
          passwordValid = (storedPwd === password);
          needsUpgrade = passwordValid;
        }

        if (!passwordValid) {
          return res.status(401).json({ success: false, error: 'Invalid student email or password' });
        }

        // Await password upgrade to bcrypt hash and confirm database update succeeded
        if (needsUpgrade) {
          try {
            const newHash = await bcrypt.hash(password, 10);
            const patchRes = await supabaseFetch('students', {
              method: 'PATCH',
              query: `id=eq.${student.id}`,
              prefer: 'return=representation',
              body: { password: newHash }
            });
            if (!patchRes || patchRes.length === 0) {
              throw new Error('Supabase returned empty response on password upgrade');
            }
          } catch (upgradeErr: any) {
            console.error('[Security] Failed to upgrade legacy password for student ID', student.id, upgradeErr.message);
            return res.status(500).json({
              success: false,
              error: 'Security upgrade failed during authentication. Your credentials are valid, but your account could not be secured in the database. Please try again.'
            });
          }
        }

        const safe = normalizeStudent(student);

        // Fetch sports
        const sports = await supabaseFetch('sports', {
          query: `student_id=eq.${student.id}&select=*`
        }) || [];
        safe.sports = sports;

        const token = generateSessionToken({
          role: 'student',
          id: Number(safe.id),
          college_id: Number(safe.college_id || 1),
          email: safe.email,
          name: safe.student_name || safe.name
        });

        return res.json({
          success: true,
          message: 'Student login successful',
          token,
          student: safe
        });
      } else {
        return res.status(401).json({ success: false, error: 'Invalid student email or password' });
      }
    } catch (err: any) {
      console.error('Supabase student login error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // Fallback in-memory storage (when Supabase is unconfigured)
  const student = fallbackStudents.find(
    s => s.email.toLowerCase() === cleanEmail
  );
  if (!student) {
    return res.status(401).json({ success: false, error: 'Invalid student email or password' });
  }

  const isMatch = await bcrypt.compare(password, student.password || '');
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Invalid student email or password' });
  }

  const safe = normalizeStudent(student);
  safe.sports = fallbackSports.filter(sp => Number(sp.student_id) === Number(safe.id));

  const token = generateSessionToken({
    role: 'student',
    id: Number(safe.id),
    college_id: Number(safe.college_id || 1),
    email: safe.email,
    name: safe.student_name || safe.name
  });

  return res.json({
    success: true,
    message: 'Student login successful',
    token,
    student: safe
  });
});

// 3. POST /api/college/login
app.post('/api/college/login', async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  if (isSupabaseConfigured) {
    try {
      // Query college by email
      const records = await supabaseFetch('colleges', {
        query: `email=eq.${encodeURIComponent(cleanEmail)}&select=*`
      });
      if (records && records.length > 0) {
        const college = records[0];
        const storedPwd = college.password || '';

        let passwordValid = false;
        let needsUpgrade = false;

        if (storedPwd.startsWith('$2a$') || storedPwd.startsWith('$2b$')) {
          passwordValid = await bcrypt.compare(password, storedPwd);
        } else if (storedPwd) {
          // Legacy plaintext verification
          passwordValid = (storedPwd === password);
          needsUpgrade = passwordValid;
        }

        if (!passwordValid) {
          return res.status(401).json({ success: false, error: 'Invalid college credentials' });
        }

        // Await password upgrade to bcrypt hash and confirm database update succeeded
        if (needsUpgrade) {
          try {
            const newHash = await bcrypt.hash(password, 10);
            const patchRes = await supabaseFetch('colleges', {
              method: 'PATCH',
              query: `id=eq.${college.id}`,
              prefer: 'return=representation',
              body: { password: newHash }
            });
            if (!patchRes || patchRes.length === 0) {
              throw new Error('Supabase returned empty response on college password upgrade');
            }
          } catch (upgradeErr: any) {
            console.error('[Security] Failed to upgrade legacy password for college ID', college.id, upgradeErr.message);
            return res.status(500).json({
              success: false,
              error: 'Security upgrade failed during authentication. Your credentials are valid, but your account could not be secured in the database. Please try again.'
            });
          }
        }

        const { password: _, ...safeCollege } = college;
        if (!safeCollege.name && safeCollege.college_name) {
          safeCollege.name = safeCollege.college_name;
        }

        const token = generateSessionToken({
          role: 'college',
          id: Number(safeCollege.id),
          email: safeCollege.email,
          name: safeCollege.name || safeCollege.college_name
        });

        return res.json({
          success: true,
          message: 'College login successful',
          token,
          college: safeCollege
        });
      } else {
        return res.status(401).json({ success: false, error: 'Invalid college credentials' });
      }
    } catch (err: any) {
      console.error('Supabase college login error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // Fallback in-memory storage (when Supabase is unconfigured)
  const college = fallbackColleges.find(
    c => c.email.toLowerCase() === cleanEmail
  );
  if (!college) {
    return res.status(401).json({ success: false, error: 'Invalid college credentials' });
  }

  const isMatch = await bcrypt.compare(password, college.password || '');
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Invalid college credentials' });
  }

  const { password: _, ...safeCollege } = college;
  const token = generateSessionToken({
    role: 'college',
    id: Number(safeCollege.id),
    email: safeCollege.email,
    name: safeCollege.name || safeCollege.college_name
  });

  return res.json({
    success: true,
    message: 'College login successful',
    token,
    college: safeCollege
  });
});

// 4. POST /api/admin/login
app.post('/api/admin/login', async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  const adminPasswordHash = (process.env.ADMIN_PASSWORD_HASH || ADMIN_PASSWORD_HASH || '').trim();
  const adminEmail = (process.env.ADMIN_EMAIL || ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase();

  if (!adminPasswordHash || !adminPasswordHash.startsWith('$2')) {
    console.error('[Security Alert] Admin login rejected: ADMIN_PASSWORD_HASH is not configured or is not a valid bcrypt hash');
    return res.status(503).json({
      success: false,
      error: 'Administrator authentication is disabled: ADMIN_PASSWORD_HASH is not configured in server environment secrets.'
    });
  }

  if (String(email).trim().toLowerCase() !== adminEmail) {
    return res.status(401).json({ success: false, error: 'Invalid admin credentials' });
  }

  const isMatch = await bcrypt.compare(String(password), adminPasswordHash);
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Invalid admin credentials' });
  }

  const admin = {
    id: 1,
    email: ADMIN_EMAIL,
    role: 'Administrator',
    name: 'Sports System Admin'
  };
  const token = generateSessionToken({
    role: 'admin',
    id: 1,
    email: ADMIN_EMAIL,
    name: 'Sports System Admin'
  });
  return res.json({
    success: true,
    message: 'Admin login successful',
    token,
    admin
  });
});

// ---------------------------------------------------------------------------
// Student Sports Kit Details (Sizes) Endpoints
// ---------------------------------------------------------------------------

// GET /api/student/clothing?student_id=
app.get('/api/student/clothing', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  let targetStudentId = session.id;

  if (session.role === 'student') {
    // If student explicitly passes student_id, ensure it matches their own ID
    if (req.query.student_id && Number(req.query.student_id) !== session.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: You cannot view another student\'s clothing sizes'
      });
    }
    targetStudentId = session.id;
  } else if (session.role === 'college') {
    if (!req.query.student_id) {
      return res.status(400).json({ success: false, error: 'student_id is required' });
    }
    targetStudentId = Number(req.query.student_id);

    // Verify student belongs to this college
    if (isSupabaseConfigured) {
      const studentRec = await supabaseFetch('students', {
        query: `id=eq.${targetStudentId}&select=college_id`
      });
      if (!studentRec || studentRec.length === 0 || Number(studentRec[0].college_id) !== session.id) {
        return res.status(403).json({
          success: false,
          error: 'Access denied: This student does not belong to your college'
        });
      }
    }
  } else if (session.role === 'admin') {
    targetStudentId = req.query.student_id ? Number(req.query.student_id) : session.id;
  }

  if (isSupabaseConfigured) {
    try {
      const records = await supabaseFetch('student_clothing', {
        query: `student_id=eq.${targetStudentId}&select=*`
      });
      if (records && records.length > 0) {
        return res.json({
          success: true,
          clothing: records[0]
        });
      }
    } catch (err: any) {
      console.warn('Supabase clothing fetch warning:', err.message);
    }
  }

  const found = fallbackClothing.find(c => Number(c.student_id) === targetStudentId);
  return res.json({ success: true, clothing: found || null });
});

// POST /api/student/clothing/update
app.post('/api/student/clothing/update', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (session.role !== 'student') {
    return res.status(403).json({ success: false, error: 'Only logged-in students can update their clothing kit sizes' });
  }

  // Enforce caller cannot alter another student's record
  if (req.body.student_id && Number(req.body.student_id) !== session.id) {
    return res.status(403).json({
      success: false,
      error: 'Access denied: You cannot modify another student\'s clothing sizes'
    });
  }

  const { tshirt_size, jersey_size, tracksuit_size } = req.body || {};
  const validSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  const cleanTshirt = tshirt_size && validSizes.includes(tshirt_size) ? tshirt_size : 'M';
  const cleanJersey = jersey_size && validSizes.includes(jersey_size) ? jersey_size : 'M';
  const cleanTracksuit = tracksuit_size && validSizes.includes(tracksuit_size) ? tracksuit_size : 'L';

  const studentId = session.id;

  if (isSupabaseConfigured) {
    try {
      const existing = await supabaseFetch('student_clothing', {
        query: `student_id=eq.${studentId}&select=*`
      });

      let savedRecord;
      if (existing && existing.length > 0) {
        const updated = await supabaseFetch('student_clothing', {
          method: 'PATCH',
          query: `student_id=eq.${studentId}`,
          prefer: 'return=representation',
          body: {
            tshirt_size: cleanTshirt,
            jersey_size: cleanJersey,
            tracksuit_size: cleanTracksuit,
            updated_at: new Date().toISOString()
          }
        });
        savedRecord = updated?.[0] || {
          student_id: studentId,
          tshirt_size: cleanTshirt,
          jersey_size: cleanJersey,
          tracksuit_size: cleanTracksuit,
          updated_at: new Date().toISOString()
        };
      } else {
        const inserted = await supabaseFetch('student_clothing', {
          method: 'POST',
          prefer: 'return=representation',
          body: {
            student_id: studentId,
            tshirt_size: cleanTshirt,
            jersey_size: cleanJersey,
            tracksuit_size: cleanTracksuit,
            updated_at: new Date().toISOString()
          }
        });
        savedRecord = inserted?.[0] || {
          student_id: studentId,
          tshirt_size: cleanTshirt,
          jersey_size: cleanJersey,
          tracksuit_size: cleanTracksuit,
          updated_at: new Date().toISOString()
        };
      }

      // Also sync fallback cache
      let found = fallbackClothing.find(c => Number(c.student_id) === studentId);
      if (found) {
        found.tshirt_size = cleanTshirt;
        found.jersey_size = cleanJersey;
        found.tracksuit_size = cleanTracksuit;
        found.updated_at = new Date().toISOString();
      } else {
        fallbackClothing.push({
          id: fallbackClothing.length + 1,
          student_id: studentId,
          tshirt_size: cleanTshirt,
          jersey_size: cleanJersey,
          tracksuit_size: cleanTracksuit,
          updated_at: new Date().toISOString()
        });
      }

      return res.json({
        success: true,
        message: 'Sports kit details saved successfully',
        clothing: savedRecord
      });
    } catch (err: any) {
      console.error('Supabase clothing update failed:', err.message);
      const isRLS = err.code === '42501' || err.message?.includes('row-level security');
      return res.status(isRLS ? 403 : 500).json({
        success: false,
        persisted: false,
        error: isRLS
          ? 'Supabase Row Level Security blocked write to student_clothing. Server-side database access requires the SUPABASE_SERVICE_ROLE_KEY environment variable to write to tables with Row Level Security enabled.'
          : `Failed to save clothing sizes to Supabase database: ${err.message}`,
        details: err.details || err.message
      });
    }
  }

  // Fallback in-memory
  let found = fallbackClothing.find(c => Number(c.student_id) === studentId);
  if (found) {
    found.tshirt_size = cleanTshirt;
    found.jersey_size = cleanJersey;
    found.tracksuit_size = cleanTracksuit;
    found.updated_at = new Date().toISOString();
  } else {
    found = {
      id: fallbackClothing.length + 1,
      student_id: studentId,
      tshirt_size: cleanTshirt,
      jersey_size: cleanJersey,
      tracksuit_size: cleanTracksuit,
      updated_at: new Date().toISOString()
    };
    fallbackClothing.push(found);
  }

  return res.json({
    success: true,
    message: 'Sports kit details saved successfully',
    clothing: found
  });
});

// ---------------------------------------------------------------------------
// Student Certificates Endpoints
// ---------------------------------------------------------------------------

// GET /api/student/certificates?student_id=
app.get('/api/student/certificates', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  let targetStudentId = session.id;

  if (session.role === 'student') {
    if (req.query.student_id && Number(req.query.student_id) !== session.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: You cannot view another student\'s certificates'
      });
    }
    targetStudentId = session.id;
  } else if (session.role === 'college') {
    if (!req.query.student_id) {
      return res.status(400).json({ success: false, error: 'student_id is required' });
    }
    targetStudentId = Number(req.query.student_id);

    // Verify student belongs to this college
    if (isSupabaseConfigured) {
      const studentRec = await supabaseFetch('students', {
        query: `id=eq.${targetStudentId}&select=college_id`
      });
      if (!studentRec || studentRec.length === 0 || Number(studentRec[0].college_id) !== session.id) {
        return res.status(403).json({
          success: false,
          error: 'Access denied: This student does not belong to your college'
        });
      }
    }
  } else if (session.role === 'admin') {
    targetStudentId = req.query.student_id ? Number(req.query.student_id) : session.id;
  }

  if (isSupabaseConfigured) {
    try {
      const records = await supabaseFetch('student_certificates', {
        query: `student_id=eq.${targetStudentId}&order=id.desc&select=*`
      });
      if (records && records.length > 0) {
        return res.json({
          success: true,
          certificates: records
        });
      }
    } catch (err: any) {
      console.warn('Supabase certificates fetch warning:', err.message);
    }
  }

  const items = fallbackCertificates.filter(c => Number(c.student_id) === targetStudentId);
  return res.json({ success: true, certificates: items });
});

// POST /api/student/certificates/add
app.post('/api/student/certificates/add', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (session.role !== 'student') {
    return res.status(403).json({ success: false, error: 'Only logged-in students can add certificates' });
  }

  // Cross-student verification
  if (req.body.student_id && Number(req.body.student_id) !== session.id) {
    return res.status(403).json({
      success: false,
      error: 'Access denied: You cannot add certificates for another student'
    });
  }

  const { title, sport_name, achievement, date_received } = req.body || {};
  if (!title || !sport_name) {
    return res.status(400).json({ success: false, error: 'Certificate title and sport are required' });
  }

  const studentId = session.id;
  const entryPayload = {
    student_id: studentId,
    title: String(title).trim(),
    sport_name: String(sport_name).trim(),
    achievement: achievement ? String(achievement).trim() : '',
    date_received: date_received ? String(date_received).trim() : new Date().toISOString().split('T')[0]
  };

  if (isSupabaseConfigured) {
    try {
      const inserted = await supabaseFetch('student_certificates', {
        method: 'POST',
        prefer: 'return=representation',
        body: entryPayload
      });
      const record = inserted?.[0] || entryPayload;

      // Sync fallback cache
      fallbackCertificates.unshift({
        id: record.id || fallbackCertificates.length + 1,
        student_id: studentId,
        title: entryPayload.title,
        sport_name: entryPayload.sport_name,
        achievement: entryPayload.achievement,
        date_received: entryPayload.date_received,
        created_at: new Date().toISOString()
      });

      return res.status(201).json({
        success: true,
        message: 'Certificate added successfully',
        certificate: record
      });
    } catch (err: any) {
      console.error('Supabase add certificate failed:', err.message);
      const isRLS = err.code === '42501' || err.message?.includes('row-level security');
      return res.status(isRLS ? 403 : 500).json({
        success: false,
        persisted: false,
        error: isRLS
          ? 'Supabase Row Level Security blocked write to student_certificates. Server-side database access requires the SUPABASE_SERVICE_ROLE_KEY environment variable to write to tables with Row Level Security enabled.'
          : `Failed to save certificate to Supabase database: ${err.message}`,
        details: err.details || err.message
      });
    }
  }

  const newCert: StudentCertificate = {
    id: fallbackCertificates.length + 1,
    student_id: studentId,
    title: entryPayload.title,
    sport_name: entryPayload.sport_name,
    achievement: entryPayload.achievement,
    date_received: entryPayload.date_received,
    created_at: new Date().toISOString()
  };
  fallbackCertificates.unshift(newCert);

  return res.status(201).json({
    success: true,
    message: 'Certificate added successfully',
    certificate: newCert
  });
});

// ---------------------------------------------------------------------------
// College Portal Athletes Endpoint (Strict College Scoping)
// ---------------------------------------------------------------------------

// GET /api/college/students
app.get('/api/college/students', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (session.role !== 'college' && session.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Access denied: College authorization required' });
  }

  const collegeId = session.id;

  if (isSupabaseConfigured) {
    try {
      // Query students belonging to THIS college ONLY
      const dbStudents = await supabaseFetch('students', {
        query: `college_id=eq.${collegeId}&select=*`
      }) || [];

      const studentIds = dbStudents.map((s: any) => Number(s.id)).filter((id: number) => !isNaN(id));

      const dbSports = await supabaseFetch('sports', { query: 'select=*' }) || [];
      const dbClothing = await supabaseFetch('student_clothing', { query: 'select=*' }) || [];
      const dbCerts = await supabaseFetch('student_certificates', { query: 'select=*' }) || [];

      const sportsMap = new Map<number, Sport[]>();
      for (const sp of dbSports) {
        const sid = Number(sp.student_id);
        if (studentIds.includes(sid)) {
          if (!sportsMap.has(sid)) sportsMap.set(sid, []);
          sportsMap.get(sid)!.push(sp);
        }
      }

      const clothingMap = new Map<number, any>();
      for (const cl of dbClothing) {
        const sid = Number(cl.student_id);
        if (studentIds.includes(sid)) {
          clothingMap.set(sid, cl);
        }
      }

      const certsMap = new Map<number, any[]>();
      for (const cr of dbCerts) {
        const sid = Number(cr.student_id);
        if (studentIds.includes(sid)) {
          if (!certsMap.has(sid)) certsMap.set(sid, []);
          certsMap.get(sid)!.push(cr);
        }
      }

      const results = dbStudents.map((st: any) => {
        const normalized = normalizeStudent(st);
        const sid = Number(normalized.id);
        const fbCloth = fallbackClothing.find(c => Number(c.student_id) === sid) || null;
        const fbCerts = fallbackCertificates.filter(c => Number(c.student_id) === sid);
        const studentCerts = (certsMap.get(sid) && certsMap.get(sid)!.length > 0)
          ? certsMap.get(sid)!
          : fbCerts;

        return {
          ...normalized,
          sports: sportsMap.get(sid) || [],
          clothing: clothingMap.get(sid) || fbCloth,
          certificates: studentCerts
        };
      });

      return res.json({
        success: true,
        college_id: collegeId,
        count: results.length,
        students: results
      });
    } catch (err: any) {
      console.error('Supabase college students error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // Fallback in-memory
  const matchedStudents = fallbackStudents.filter(s => Number(s.college_id) === collegeId);
  const results = matchedStudents.map(st => {
    const sid = Number(st.id);
    return {
      ...normalizeStudent(st),
      sports: fallbackSports.filter(sp => Number(sp.student_id) === sid),
      clothing: fallbackClothing.find(cl => Number(cl.student_id) === sid) || null,
      certificates: fallbackCertificates.filter(cr => Number(cr.student_id) === sid)
    };
  });

  return res.json({
    success: true,
    college_id: collegeId,
    count: results.length,
    students: results
  });
});

// ---------------------------------------------------------------------------
// General Sports & Team Routes
// ---------------------------------------------------------------------------

// 5. POST /api/sports/add
app.post('/api/sports/add', async (req: Request, res: Response) => {
  // Authentication check: Require valid active session
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  // Authorization check: Only authenticated students can submit sports profiles
  if (session.role !== 'student') {
    return res.status(403).json({
      success: false,
      error: 'Access denied: Only authenticated students can add sports profiles'
    });
  }

  const { student_id, sport_name, skill_level, achievements } = req.body || {};
  if (!sport_name || !skill_level) {
    return res.status(400).json({
      success: false,
      error: 'sport_name and skill_level are required'
    });
  }

  // Derive student ID strictly from the authenticated session
  const numericStudentId = session.id;

  // Reject attempts to submit records for another student
  if (student_id !== undefined && student_id !== null && Number(student_id) !== numericStudentId) {
    return res.status(403).json({
      success: false,
      error: 'Access denied: You cannot add sports for another student'
    });
  }

  if (isSupabaseConfigured) {
    try {
      const sportEntry = {
        student_id: numericStudentId,
        sport_name: String(sport_name).trim(),
        skill_level: String(skill_level).trim(),
        achievements: achievements ? String(achievements).trim() : ''
      };

      const inserted = await supabaseFetch('sports', {
        method: 'POST',
        prefer: 'return=representation',
        body: sportEntry
      });

      const entry = inserted?.[0] || sportEntry;
      return res.status(201).json({
        success: true,
        message: 'Sport profile added successfully',
        sport: entry
      });
    } catch (err: any) {
      console.error('Supabase add sport error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  const newSport: Sport = {
    id: fallbackSports.length + 1,
    student_id: numericStudentId,
    sport_name,
    skill_level,
    achievements: achievements || '',
    created_at: new Date().toISOString()
  };
  fallbackSports.push(newSport);

  return res.status(201).json({
    success: true,
    message: 'Sport profile added successfully',
    sport: newSport
  });
});

// 6. GET /api/students
app.get('/api/students', async (_req: Request, res: Response) => {
  if (isSupabaseConfigured) {
    try {
      const dbStudents = await supabaseFetch('students', { query: 'select=*' }) || [];
      const dbSports = await supabaseFetch('sports', { query: 'select=*' }) || [];

      // Group sports by numeric student_id
      const sportsMap = new Map<number, Sport[]>();
      for (const sp of dbSports) {
        const sid = Number(sp.student_id);
        if (!isNaN(sid)) {
          if (!sportsMap.has(sid)) sportsMap.set(sid, []);
          sportsMap.get(sid)!.push(sp);
        }
      }

      const results = dbStudents.map((st: any) => {
        const normalized = normalizeStudent(st);
        const sid = Number(normalized.id);
        return {
          ...normalized,
          sports: sportsMap.get(sid) || []
        };
      });

      return res.json({
        success: true,
        count: results.length,
        students: results
      });
    } catch (err: any) {
      console.error('Supabase get students error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  const results = fallbackStudents.map(st => {
    const studentSports = fallbackSports.filter(sp => Number(sp.student_id) === Number(st.id));
    return {
      ...normalizeStudent(st),
      sports: studentSports
    };
  });

  return res.json({
    success: true,
    count: results.length,
    students: results
  });
});

// Diagnostic: GET /api/database/teams-schema
app.get('/api/database/teams-schema', async (req: Request, res: Response) => {
  const result: Record<string, any> = {
    isSupabaseConfigured,
    tableName: 'teams',
    schemaVerified: false,
    existingColumns: ['id', 'college_id', 'student_id', 'sport_name', 'team_status', 'practice_time'],
    genderColumnInSupabase: false,
    totalRecords: 0,
    sampleRecords: [],
    migrationSql: 'ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS gender TEXT DEFAULT NULL;',
    error: null
  };

  if (!isSupabaseConfigured) {
    return res.json({ ...result, message: 'Supabase URL/Key not configured, using fallback storage' });
  }

  try {
    const records = await supabaseFetch('teams', { query: 'select=*&limit=5' });
    if (Array.isArray(records)) {
      result.schemaVerified = true;
      result.sampleRecords = records.map((r: any) => ({
        id: r.id,
        college_id: r.college_id,
        student_id: r.student_id,
        sport_name: r.sport_name,
        team_status: r.team_status,
        practice_time: r.practice_time,
        gender: r.gender !== undefined ? r.gender : null
      }));

      // Count records
      const allRows = await supabaseFetch('teams', { query: 'select=id' });
      result.totalRecords = Array.isArray(allRows) ? allRows.length : records.length;

      // Test if gender column exists in Supabase
      try {
        const genderCheck = await supabaseFetch('teams', { query: 'select=id,gender&limit=1' });
        result.genderColumnInSupabase = Array.isArray(genderCheck);
      } catch (gErr: any) {
        result.genderColumnInSupabase = false;
        result.genderColumnNotice = gErr.message || 'gender column not yet present in Supabase cache';
      }
    }
    return res.json({ success: true, ...result });
  } catch (err: any) {
    result.error = err.message;
    return res.status(500).json({ success: false, ...result });
  }
});

// 6b. GET /api/college/teams (Strict College Scoping for Squads Dashboard)
app.get('/api/college/teams', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (session.role !== 'college' && session.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Access denied: College authorization required' });
  }

  const collegeId = session.id;

  if (isSupabaseConfigured) {
    try {
      const dbTeams = await supabaseFetch('teams', {
        query: `college_id=eq.${collegeId}&select=*`
      }) || [];

      // Query students belonging to THIS college ONLY
      const dbStudents = await supabaseFetch('students', {
        query: `college_id=eq.${collegeId}&select=*`
      }) || [];
      const studentMap = new Map<number, any>();
      for (const st of dbStudents) {
        studentMap.set(Number(st.id), normalizeStudent(st));
      }

      const dbClothing = await supabaseFetch('student_clothing', { query: 'select=*' }) || [];
      const clothingMap = new Map<number, any>();
      for (const cl of dbClothing) {
        clothingMap.set(Number(cl.student_id), cl);
      }

      const dbCerts = await supabaseFetch('student_certificates', { query: 'select=*' }) || [];
      const certsMap = new Map<number, any[]>();
      for (const cr of dbCerts) {
        const sid = Number(cr.student_id);
        if (!certsMap.has(sid)) certsMap.set(sid, []);
        certsMap.get(sid)!.push(cr);
      }

      const enrichedTeams = dbTeams.map((t: any) => {
        const sid = Number(t.student_id);
        const st = studentMap.get(sid) || { id: sid, name: `Student #${sid}`, student_name: `Student #${sid}` };
        const clothing = clothingMap.get(sid) || fallbackClothing.find(c => Number(c.student_id) === sid) || null;
        const certs = certsMap.get(sid) || fallbackCertificates.filter(c => Number(c.student_id) === sid);
        const fbTeam = fallbackTeams.find(fb => Number(fb.id) === Number(t.id));

        return {
          id: t.id,
          student_id: sid,
          college_id: Number(t.college_id),
          sport_name: t.sport_name,
          team_status: t.team_status || 'Selected',
          practice_time: t.practice_time || 'Practice schedule pending',
          gender: t.gender !== undefined ? t.gender : (fbTeam?.gender ?? null),
          created_at: t.created_at,
          student: {
            id: st.id,
            name: st.student_name || st.name,
            email: st.email || '',
            course: st.course || st.department || ''
          },
          clothing,
          certificates: certs
        };
      });

      return res.json({
        success: true,
        college_id: collegeId,
        count: enrichedTeams.length,
        teams: enrichedTeams
      });
    } catch (err: any) {
      console.error('Supabase college teams error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // Fallback in-memory
  const matchedTeams = fallbackTeams.filter(t => Number(t.college_id) === collegeId);
  const enrichedTeams = matchedTeams.map(t => {
    const sid = Number(t.student_id);
    const st = fallbackStudents.find(s => Number(s.id) === sid) || {
      id: sid,
      name: `Student #${sid}`,
      student_name: `Student #${sid}`,
      email: '',
      course: '',
      department: ''
    };
    const clothing = fallbackClothing.find(c => Number(c.student_id) === sid) || null;
    const certs = fallbackCertificates.filter(c => Number(c.student_id) === sid);
    return {
      ...t,
      gender: t.gender ?? null,
      student: {
        id: st.id,
        name: st.student_name || st.name,
        email: st.email || '',
        course: st.course || st.department || ''
      },
      clothing,
      certificates: certs
    };
  });

  return res.json({
    success: true,
    college_id: collegeId,
    count: enrichedTeams.length,
    teams: enrichedTeams
  });
});

// 7. POST /api/teams/create
app.post('/api/teams/create', async (req: Request, res: Response) => {
  // Backend Security: Only authenticated college or admin may create team selections
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (session.role === 'student') {
    return res.status(403).json({
      success: false,
      error: 'Access denied: Students cannot create or modify college team selections'
    });
  }

  const { student_id, sport_name, team_status, practice_time, gender, college_id } = req.body || {};
  if (student_id === undefined || student_id === null || !sport_name || !practice_time) {
    return res.status(400).json({
      success: false,
      error: 'student_id, sport_name, and practice_time are required'
    });
  }

  const numericStudentId = Number(student_id);
  const callerCollegeId = session.role === 'college' ? session.id : Number(college_id || 1);
  if (isNaN(numericStudentId)) {
    return res.status(400).json({ success: false, error: 'student_id must be an integer' });
  }

  // Validate gender strictly: Boys, Girls, or null/unassigned
  let cleanGender: string | null = null;
  if (gender !== undefined && gender !== null && gender !== '') {
    const gStr = String(gender).trim();
    if (gStr === 'Boys' || gStr === 'Girls') {
      cleanGender = gStr;
    } else {
      return res.status(400).json({
        success: false,
        error: 'Invalid gender squad. Allowed values: "Boys", "Girls", or null'
      });
    }
  }

  // Security Check: Verify student belongs to this college
  if (isSupabaseConfigured && session.role === 'college') {
    try {
      const studentRec = await supabaseFetch('students', {
        query: `id=eq.${numericStudentId}&select=college_id`
      });
      if (!studentRec || studentRec.length === 0 || Number(studentRec[0].college_id) !== callerCollegeId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied: This athlete does not belong to your college'
        });
      }
    } catch (verErr: any) {
      console.warn('Student college verification check failed:', verErr.message);
    }
  }

  if (isSupabaseConfigured) {
    try {
      const teamEntry: any = {
        student_id: numericStudentId,
        college_id: callerCollegeId,
        sport_name: String(sport_name).trim(),
        team_status: team_status || 'Selected',
        practice_time: String(practice_time).trim()
      };
      if (cleanGender) {
        teamEntry.gender = cleanGender;
      }

      let inserted;
      try {
        inserted = await supabaseFetch('teams', {
          method: 'POST',
          prefer: 'return=representation',
          body: teamEntry
        });
      } catch (supErr: any) {
        // If gender column is not yet in Supabase schema cache, retry insert without gender
        if (cleanGender && (supErr.code === 'PGRST204' || supErr.code === '42703' || supErr.message?.includes('gender'))) {
          console.warn('gender column not in Supabase schema cache yet. Persisting core team fields to Supabase.');
          delete teamEntry.gender;
          inserted = await supabaseFetch('teams', {
            method: 'POST',
            prefer: 'return=representation',
            body: teamEntry
          });
        } else {
          throw supErr;
        }
      }

      const entry = inserted?.[0] || teamEntry;
      entry.gender = cleanGender;

      // Keep in fallback cache
      fallbackTeams.push({
        id: entry.id || fallbackTeams.length + 1,
        student_id: numericStudentId,
        college_id: callerCollegeId,
        sport_name: String(sport_name).trim(),
        team_status: team_status || 'Selected',
        practice_time: String(practice_time).trim(),
        gender: cleanGender,
        created_at: new Date().toISOString()
      });

      return res.status(201).json({
        success: true,
        message: 'Team selection confirmed and roster updated',
        team: entry
      });
    } catch (err: any) {
      console.error('Supabase team creation error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  const newTeam: Team = {
    id: fallbackTeams.length + 1,
    student_id: numericStudentId,
    college_id: callerCollegeId,
    sport_name: String(sport_name).trim(),
    team_status: team_status || 'Selected',
    practice_time: String(practice_time).trim(),
    gender: cleanGender,
    created_at: new Date().toISOString()
  };
  fallbackTeams.push(newTeam);

  return res.status(201).json({
    success: true,
    message: 'Team selection confirmed and roster updated',
    team: newTeam
  });
});

// 7b. PATCH /api/teams/:id (Update Schedule, Squad Category, or Status)
app.patch('/api/teams/:id', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (session.role === 'student') {
    return res.status(403).json({
      success: false,
      error: 'Access denied: Students cannot modify college team selections'
    });
  }

  const teamId = Number(req.params.id);
  if (isNaN(teamId)) {
    return res.status(400).json({ success: false, error: 'Invalid team ID' });
  }

  const { practice_time, team_status, gender } = req.body || {};

  // Validate gender if passed
  let cleanGender: string | null | undefined = undefined;
  if (gender !== undefined) {
    if (gender === null || gender === '') {
      cleanGender = null;
    } else {
      const gStr = String(gender).trim();
      if (gStr === 'Boys' || gStr === 'Girls') {
        cleanGender = gStr;
      } else {
        return res.status(400).json({
          success: false,
          error: 'Invalid gender squad. Allowed values: "Boys", "Girls", or null'
        });
      }
    }
  }

  // Security Check: Verify team belongs to caller's college
  if (session.role === 'college') {
    if (isSupabaseConfigured) {
      try {
        const teamRec = await supabaseFetch('teams', {
          query: `id=eq.${teamId}&select=college_id`
        });
        if (!teamRec || teamRec.length === 0) {
          return res.status(404).json({ success: false, error: 'Team record not found' });
        }
        if (Number(teamRec[0].college_id) !== session.id) {
          return res.status(403).json({
            success: false,
            error: 'Access denied: You cannot modify team selections of another college'
          });
        }
      } catch (err: any) {
        console.error('Team college ownership check failed:', err);
      }
    } else {
      const fb = fallbackTeams.find(t => Number(t.id) === teamId);
      if (fb && Number(fb.college_id) !== session.id) {
        return res.status(403).json({
          success: false,
          error: 'Access denied: You cannot modify team selections of another college'
        });
      }
    }
  }

  const updates: any = {};
  if (practice_time !== undefined) updates.practice_time = String(practice_time).trim();
  if (team_status !== undefined) updates.team_status = String(team_status).trim();
  if (cleanGender !== undefined) updates.gender = cleanGender;

  if (isSupabaseConfigured) {
    try {
      let updated;
      try {
        updated = await supabaseFetch('teams', {
          method: 'PATCH',
          query: `id=eq.${teamId}`,
          prefer: 'return=representation',
          body: updates
        });
      } catch (supErr: any) {
        // If gender column not in Supabase schema cache yet, patch without gender
        if (updates.gender !== undefined && (supErr.code === 'PGRST204' || supErr.code === '42703' || supErr.message?.includes('gender'))) {
          const safeUpdates = { ...updates };
          delete safeUpdates.gender;
          updated = await supabaseFetch('teams', {
            method: 'PATCH',
            query: `id=eq.${teamId}`,
            prefer: 'return=representation',
            body: safeUpdates
          });
        } else {
          throw supErr;
        }
      }

      const rec = updated?.[0] || { id: teamId, ...updates };
      if (cleanGender !== undefined) rec.gender = cleanGender;

      // Update in fallback cache
      const fb = fallbackTeams.find(t => Number(t.id) === teamId);
      if (fb) {
        if (updates.practice_time) fb.practice_time = updates.practice_time;
        if (updates.team_status) fb.team_status = updates.team_status;
        if (cleanGender !== undefined) fb.gender = cleanGender;
      }

      return res.json({
        success: true,
        message: 'Team assignment updated successfully',
        team: rec
      });
    } catch (err: any) {
      console.error('Supabase team patch error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  const fb = fallbackTeams.find(t => Number(t.id) === teamId);
  if (!fb) {
    return res.status(404).json({ success: false, error: 'Team record not found' });
  }
  if (updates.practice_time) fb.practice_time = updates.practice_time;
  if (updates.team_status) fb.team_status = updates.team_status;
  if (cleanGender !== undefined) fb.gender = cleanGender;

  return res.json({
    success: true,
    message: 'Team assignment updated successfully',
    team: fb
  });
});

// 7c. DELETE /api/teams/:id (Safe Team Removal)
app.delete('/api/teams/:id', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (session.role === 'student') {
    return res.status(403).json({
      success: false,
      error: 'Access denied: Students cannot remove college team selections'
    });
  }

  const teamId = Number(req.params.id);
  if (isNaN(teamId)) {
    return res.status(400).json({ success: false, error: 'Invalid team ID' });
  }

  // Security Check: Verify team belongs to caller's college
  if (session.role === 'college') {
    if (isSupabaseConfigured) {
      try {
        const teamRec = await supabaseFetch('teams', {
          query: `id=eq.${teamId}&select=college_id`
        });
        if (!teamRec || teamRec.length === 0) {
          return res.status(404).json({ success: false, error: 'Team record not found' });
        }
        if (Number(teamRec[0].college_id) !== session.id) {
          return res.status(403).json({
            success: false,
            error: 'Access denied: You cannot remove team selections of another college'
          });
        }
      } catch (err: any) {
        console.error('Team college ownership check on delete failed:', err);
      }
    } else {
      const fb = fallbackTeams.find(t => Number(t.id) === teamId);
      if (fb && Number(fb.college_id) !== session.id) {
        return res.status(403).json({
          success: false,
          error: 'Access denied: You cannot remove team selections of another college'
        });
      }
    }
  }

  if (isSupabaseConfigured) {
    try {
      await supabaseFetch('teams', {
        method: 'DELETE',
        query: `id=eq.${teamId}`
      });

      // Remove from fallback cache
      const idx = fallbackTeams.findIndex(t => Number(t.id) === teamId);
      if (idx !== -1) fallbackTeams.splice(idx, 1);

      return res.json({
        success: true,
        message: 'Athlete successfully removed from team roster',
        id: teamId
      });
    } catch (err: any) {
      console.error('Supabase team delete error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  const idx = fallbackTeams.findIndex(t => Number(t.id) === teamId);
  if (idx !== -1) fallbackTeams.splice(idx, 1);

  return res.json({
    success: true,
    message: 'Athlete successfully removed from team roster',
    id: teamId
  });
});

// 8. GET /api/student/myteam?student_id=
app.get('/api/student/myteam', async (req: Request, res: Response) => {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  let targetStudentId: number;

  if (session.role === 'student') {
    // For student sessions, derive student ID strictly from authenticated session
    targetStudentId = session.id;
    // Reject attempts to view another student's team selections
    if (req.query.student_id && Number(req.query.student_id) !== session.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: You cannot view another student\'s team selections'
      });
    }
  } else if (session.role === 'college') {
    if (!req.query.student_id) {
      return res.status(400).json({ success: false, error: 'student_id query parameter is required' });
    }
    targetStudentId = Number(req.query.student_id);
    if (isNaN(targetStudentId)) {
      return res.status(400).json({ success: false, error: 'student_id must be an integer' });
    }

    // Verify student belongs to this college
    if (isSupabaseConfigured) {
      const studentRec = await supabaseFetch('students', {
        query: `id=eq.${targetStudentId}&select=college_id`
      });
      if (!studentRec || studentRec.length === 0 || Number(studentRec[0].college_id) !== session.id) {
        return res.status(403).json({
          success: false,
          error: 'Access denied: This student does not belong to your college'
        });
      }
    }
  } else if (session.role === 'admin') {
    if (!req.query.student_id) {
      return res.status(400).json({ success: false, error: 'student_id query parameter is required' });
    }
    targetStudentId = Number(req.query.student_id);
    if (isNaN(targetStudentId)) {
      return res.status(400).json({ success: false, error: 'student_id must be an integer' });
    }
  } else {
    return res.status(403).json({ success: false, error: 'Access denied: Unauthorized role' });
  }

  if (isSupabaseConfigured) {
    try {
      const records = await supabaseFetch('teams', {
        query: `student_id=eq.${targetStudentId}&select=*`
      });
      const enriched = (records || []).map((t: any) => {
        const fb = fallbackTeams.find(f => Number(f.id) === Number(t.id));
        return {
          ...t,
          gender: t.gender !== undefined ? t.gender : (fb?.gender ?? null)
        };
      });
      return res.json({
        success: true,
        student_id: targetStudentId,
        teams: enriched
      });
    } catch (err: any) {
      console.error('Supabase myteam error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  const userTeams = fallbackTeams.filter(t => Number(t.student_id) === targetStudentId);
  return res.json({
    success: true,
    student_id: targetStudentId,
    teams: userTeams
  });
});

// Helper route to get Python source files for code viewer in UI
app.get('/api/python-files', (_req: Request, res: Response) => {
  try {
    const configPy = fs.readFileSync(path.resolve('./config.py'), 'utf8');
    const appPy = fs.readFileSync(path.resolve('./app.py'), 'utf8');
    const requirementsTxt = fs.readFileSync(path.resolve('./requirements.txt'), 'utf8');
    const schemaSql = fs.readFileSync(path.resolve('./schema.sql'), 'utf8');

    return res.json({
      configPy,
      appPy,
      requirementsTxt,
      schemaSql
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa'
  });

  app.use(vite.middlewares);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    if (isSupabaseConfigured) {
      console.log('Connected to Supabase REST endpoint');
    }
  });
}

startServer();
