import crypto from 'node:crypto';
import StudentProfile from '../models/StudentProfile.js';
import LessonProgress from '../models/LessonProgress.js';
import LabProgress from '../models/LabProgress.js';
import ProjectSubmission from '../models/ProjectSubmission.js';
import CapstoneSubmission from '../models/CapstoneSubmission.js';
import Certificate from '../models/Certificate.js';
import Course from '../models/Course.js';
import { getISTDate, getOrCreateProfile, getStreakStatus } from '../services/xpEngine.js';

const CERTIFICATION_REQUIREMENTS = {
  modules: 18,
  lessons: 108,
  labs: 54,
  miniProjects: 18,
  capstones: 3,
};

function makeOfficialCertId() {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  const year = new Date().getUTCFullYear();
  return `CP-RIOT-${year}-${rand}`;
}

async function computeEligibilityData(studentId) {
  const [course, completedLessons, completedLabs, completedProjects, completedCapstones] =
    await Promise.all([
      Course.findOne({ code: 'ROBOTICS_IOT_90D' }).lean(),
      LessonProgress.find({ studentId, status: 'completed' }).lean(),
      LabProgress.find({ studentId, passed: true }).lean(),
      ProjectSubmission.find({ studentId, status: 'completed' }).lean(),
      CapstoneSubmission.find({ studentId, status: 'completed' }).lean(),
    ]);

  // Count completed modules (6 lessons + 3 labs + 1 mini project)
  const modStats = {};
  for (let i = 1; i <= 18; i += 1) {
    modStats[i] = { lessons: 0, labs: 0, project: false };
  }
  for (const l of completedLessons) {
    if (modStats[l.moduleId]) modStats[l.moduleId].lessons += 1;
  }
  for (const lb of completedLabs) {
    if (modStats[lb.moduleId]) modStats[lb.moduleId].labs += 1;
  }
  for (const p of completedProjects) {
    if (modStats[p.moduleId]) modStats[p.moduleId].project = true;
  }
  let completedModules = 0;
  for (let i = 1; i <= 18; i += 1) {
    if (modStats[i].lessons >= 6 && modStats[i].labs >= 3 && modStats[i].project) {
      completedModules += 1;
    }
  }

  const reqs = {
    modules: course?.totalModules || CERTIFICATION_REQUIREMENTS.modules,
    lessons: course?.totalLessons || CERTIFICATION_REQUIREMENTS.lessons,
    labs: course?.totalLabs || CERTIFICATION_REQUIREMENTS.labs,
    miniProjects: course?.totalMiniProjects || CERTIFICATION_REQUIREMENTS.miniProjects,
    capstones: course?.totalCapstones || CERTIFICATION_REQUIREMENTS.capstones,
  };

  const checklist = [
    {
      key: 'modules',
      label: 'Modules Completed',
      completed: completedModules,
      required: reqs.modules,
      met: completedModules >= reqs.modules,
    },
    {
      key: 'lessons',
      label: 'Lessons Completed',
      completed: completedLessons.length,
      required: reqs.lessons,
      met: completedLessons.length >= reqs.lessons,
    },
    {
      key: 'labs',
      label: 'Practical Labs Validated',
      completed: completedLabs.length,
      required: reqs.labs,
      met: completedLabs.length >= reqs.labs,
    },
    {
      key: 'miniProjects',
      label: 'Mini Projects Submitted',
      completed: completedProjects.length,
      required: reqs.miniProjects,
      met: completedProjects.length >= reqs.miniProjects,
    },
    {
      key: 'capstones',
      label: 'Capstone Projects Completed',
      completed: completedCapstones.length,
      required: reqs.capstones,
      met: completedCapstones.length >= reqs.capstones,
    },
  ];

  const totalReq = checklist.reduce((a, r) => a + r.required, 0);
  const totalDone = checklist.reduce((a, r) => a + Math.min(r.completed, r.required), 0);
  const eligibilityPercent = totalReq > 0 ? Math.min(100, Math.round((totalDone / totalReq) * 100)) : 0;
  const eligible = checklist.every((r) => r.met);

  return {
    eligible,
    eligibilityPercent,
    checklist,
    programTitle: course?.title || 'Robotics & IoT Master Engineering Program',
    counts: {
      completedModules,
      totalModules: reqs.modules,
      completedLessons: completedLessons.length,
      totalLessons: reqs.lessons,
      completedLabs: completedLabs.length,
      totalLabs: reqs.labs,
      completedProjects: completedProjects.length,
      totalProjects: reqs.miniProjects,
      completedCapstones: completedCapstones.length,
      totalCapstones: reqs.capstones,
    },
  };
}

export async function getStudentProfileFull(req, res) {
  try {
    const studentId = req.student.id;
    let profile = await StudentProfile.findOne({ studentId }).lean();
    if (!profile) {
      profile = await StudentProfile.create({
        studentId,
        fullName: req.student.fullName || req.student.name || 'Student Engineer',
        email: req.student.email || '',
      });
      profile = profile.toObject();
    }

    const [xpProfile, streak, elig, certificates] = await Promise.all([
      getOrCreateProfile(studentId),
      getStreakStatus(studentId),
      computeEligibilityData(studentId),
      Certificate.find({ studentId }).sort({ claimedAt: -1 }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        profile: {
          ...profile,
          fullName: profile.fullName || req.student.fullName || req.student.name || 'Student Engineer',
          email: profile.email || req.student.email || '',
          enrollmentDate: xpProfile.enrollmentStartDate || xpProfile.createdAt || new Date().toISOString(),
          programName: elig.programTitle,
          istDate: getISTDate(),
        },
        stats: elig.counts,
        overallPercent: elig.eligibilityPercent,
        streak,
        certificates,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function updateStudentProfile(req, res) {
  try {
    const studentId = req.student.id;
    const allowed = {};
    if (typeof req.body.fullName === 'string') allowed.fullName = req.body.fullName.trim().slice(0, 80);
    if (typeof req.body.bio === 'string') allowed.bio = req.body.bio.trim().slice(0, 500);
    if (typeof req.body.avatarUrl === 'string') allowed.avatarUrl = req.body.avatarUrl.trim().slice(0, 500);
    if (typeof req.body.githubUrl === 'string') allowed.githubUrl = req.body.githubUrl.trim().slice(0, 200);
    if (typeof req.body.linkedinUrl === 'string') allowed.linkedinUrl = req.body.linkedinUrl.trim().slice(0, 200);
    if (typeof req.body.portfolioUrl === 'string') allowed.portfolioUrl = req.body.portfolioUrl.trim().slice(0, 200);
    if (Array.isArray(req.body.skills)) {
      allowed.skills = req.body.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
    }
    if (Array.isArray(req.body.interests)) {
      allowed.interests = req.body.interests.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
    }

    const updated = await StudentProfile.findOneAndUpdate(
      { studentId },
      { $set: { studentId, ...allowed } },
      { upsert: true, returnDocument: 'after' }
    ).lean();

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
}

export async function getCertificationEligibility(req, res) {
  try {
    const studentId = req.student.id;
    const [elig, existingCert] = await Promise.all([
      computeEligibilityData(studentId),
      Certificate.findOne({ studentId, achievementId: 'master-program-certificate' }).lean(),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        ...elig,
        issuedCertificate: existingCert || null,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function issueProgramCertificate(req, res) {
  try {
    const studentId = req.student.id;
    const existing = await Certificate.findOne({
      studentId,
      achievementId: 'master-program-certificate',
    }).lean();
    if (existing) {
      return res.status(200).json({ success: true, alreadyIssued: true, certificate: existing });
    }

    const elig = await computeEligibilityData(studentId);
    if (!elig.eligible) {
      return res.status(400).json({
        success: false,
        message: 'All configured course requirements must be completed before issuing the certificate.',
        checklist: elig.checklist,
      });
    }

    const [profile, xpProfile] = await Promise.all([
      StudentProfile.findOne({ studentId }).lean(),
      getOrCreateProfile(studentId),
    ]);

    const certificateId = makeOfficialCertId();
    const verificationHash = crypto
      .createHash('sha256')
      .update(`${certificateId}|${studentId}|master-program-certificate`)
      .digest('hex')
      .slice(0, 24)
      .toUpperCase();

    const created = await Certificate.create({
      certificateId,
      verificationHash,
      studentId,
      studentName: profile?.fullName || req.student.fullName || req.student.name || 'Student Engineer',
      cohort: 'Robotics & IoT Master Cohort',
      location: 'India',
      achievementId: 'master-program-certificate',
      achievementTitle: 'Robotics & IoT Master Engineering Program',
      category: 'advanced',
      rarity: 'master',
      syllabusModule: 'Complete 90-Day Engineering Program',
      description: 'Awarded for completing all required modules, lessons, practical labs, mini projects, and capstones.',
      xpAwarded: xpProfile.currentXPBalance || 0,
      claimedAt: new Date(),
      engineeringRankName: xpProfile.currentRank || 'Autonomous Systems Architect',
      engineeringRankLevel: 7,
      totalXpAtIssuance: xpProfile.currentXPBalance || 0,
      issuer: 'CareerPluse Robotics & IoT Academy',
      program: elig.programTitle,
    });

    return res.status(201).json({ success: true, alreadyIssued: false, certificate: created });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function listStudentCertifications(req, res) {
  try {
    const certs = await Certificate.find({ studentId: req.student.id })
      .sort({ claimedAt: -1 })
      .lean();
    return res.status(200).json({ success: true, data: certs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function verifyPublicCertificate(req, res) {
  try {
    const certificateId = String(req.params.certificateId || '').trim();
    const cert = await Certificate.findOne({ certificateId }).lean();
    if (!cert) {
      return res.status(404).json({ valid: false, status: 'NOT_FOUND', message: 'Certificate not found.' });
    }
    return res.status(200).json({
      valid: true,
      status: 'VERIFIED',
      certificate: {
        certificateId: cert.certificateId,
        studentName: cert.studentName,
        program: cert.program,
        achievementTitle: cert.achievementTitle,
        issuedAt: cert.claimedAt,
        issuer: cert.issuer,
        verificationHash: cert.verificationHash,
      },
    });
  } catch (err) {
    return res.status(500).json({ valid: false, status: 'ERROR', message: err.message });
  }
}
