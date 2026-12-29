import { verifyToken } from '../utils/token.js';
import { findStudentById } from '../config/seedDemoStudent.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session' });
  }

  const student = findStudentById(decoded.sub);
  if (!student) {
    return res.status(401).json({ success: false, message: 'Student account not found' });
  }

  req.student = {
    id: student.id,
    name: student.name,
    email: student.email,
    role: student.role,
    program: student.program,
    isDemo: student.isDemo,
  };
  next();
}
