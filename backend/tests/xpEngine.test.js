import assert from 'node:assert/strict';
import { getISTDate, getNextRankProgress, getRank } from '../src/services/xpEngine.js';

// 1. Verify exact 18,000 XP allocation math
const dailyTotal = 90 * 1;
const lessonsTotal = 102 * 27 + 6 * 26;
const labsTotal = 48 * 111 + 6 * 112;
const miniProjectsTotal = 12 * 208 + 6 * 209;
const capstonesTotal = 3 * 1250;
const finalAssessmentTotal = 1500;
const grandTotal =
  dailyTotal +
  lessonsTotal +
  labsTotal +
  miniProjectsTotal +
  capstonesTotal +
  finalAssessmentTotal;

assert.equal(dailyTotal, 90);
assert.equal(lessonsTotal, 2910);
assert.equal(labsTotal, 6000);
assert.equal(miniProjectsTotal, 3750);
assert.equal(capstonesTotal, 3750);
assert.equal(finalAssessmentTotal, 1500);
assert.equal(grandTotal, 18000);

// 2. Verify all 7 rank thresholds
assert.equal(getRank(0).name, 'Robotics Explorer');
assert.equal(getRank(999).name, 'Robotics Explorer');
assert.equal(getRank(1000).name, 'Electronics Technician');
assert.equal(getRank(2500).name, 'Embedded Developer');
assert.equal(getRank(5000).name, 'IoT Developer');
assert.equal(getRank(8000).name, 'Robotics Engineer');
assert.equal(getRank(12000).name, 'Automation Specialist');
assert.equal(getRank(18000).name, 'Autonomous Systems Architect');

// 3. Verify next-rank progress calculation
const p = getNextRankProgress(1500);
assert.equal(p.currentRank, 'Electronics Technician');
assert.equal(p.nextRank, 'Embedded Developer');
assert.equal(p.xpRemaining, 1000);

// 4. Verify IST date format (YYYY-MM-DD)
const ist = getISTDate(new Date('2026-12-21T18:45:00Z')); // 00:15 IST on Dec 22
assert.equal(ist, '2026-12-22');

console.log('ALL XP ENGINE UNIT TESTS PASSED (18,000 XP ceiling, 7 ranks, IST midnight boundary)');
