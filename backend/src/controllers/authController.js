import { findStudentByEmail } from '../config/seedDemoStudent.js';
import { signToken, verifyPassword } from '../utils/token.js';

export function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const student = findStudentByEmail(email);
  if (!student || !verifyPassword(password, student.passwordHash)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = signToken({ sub: student.id, email: student.email, role: student.role });
  return res.status(200).json({
    success: true,
    token,
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      role: student.role,
      program: student.program,
      isDemo: student.isDemo,
    },
  });
}

export function getMe(req, res) {
  return res.status(200).json({ success: true, student: req.student });
}

export function logout(req, res) {
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
}
