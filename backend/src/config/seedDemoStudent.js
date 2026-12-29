import { hashPassword } from '../utils/token.js';

const students = new Map();

export function seedDemoStudent() {
  const email = 'demo@careerpluse.edu';
  if (!students.has(email)) {
    students.set(email, {
      id: 'stu_demo_001',
      name: 'Aarav Sharma',
      email,
      passwordHash: hashPassword('Robotics@2026'),
      role: 'student',
      program: 'Robotics & IoT Master Engineering Program',
      isDemo: true,
      enrolledAt: '2026-01-15',
    });
  }
  return students.get(email);
}

export function findStudentByEmail(email) {
  return students.get(email?.toLowerCase().trim()) || null;
}

export function findStudentById(id) {
  for (const s of students.values()) {
    if (s.id === id) return s;
  }
  return null;
}
