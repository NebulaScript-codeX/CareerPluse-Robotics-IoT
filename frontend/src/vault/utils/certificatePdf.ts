import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import {
  CAREERPLUSE_LOGO_URL,
  CATEGORY_META,
  type CertificateRecord,
} from '../shared/types';
import { snapshotEngine } from '../three/snapshotRenderer';

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Generates a crisp, landscape A4 verifiable engineering portfolio PDF certificate
 * containing the original CareerPluse logo, real 3D PBR rendered badge artifact,
 * SHA-256 verification hash, and scannable verification QR code.
 */
export async function exportVerifiableCertificatePdf(
  cert: CertificateRecord,
  verifyBaseUrl = window.location.origin,
): Promise<string> {
  const verifyUrl = `${verifyBaseUrl}/?verify=${encodeURIComponent(cert.certificateId)}&studentId=${encodeURIComponent(cert.studentId)}`;

  // Generate high-res QR code, real Three.js 3D badge render, and load original logo in parallel
  const [qrDataUrl, badgeDataUrl, logoDataUrl] = await Promise.all([
    QRCode.toDataURL(verifyUrl, {
      width: 320,
      margin: 1,
      color: { dark: '#0d0f12', light: '#ffffff' },
    }),
    snapshotEngine.getBadgeSnapshot(cert.achievementId, 'claimed'),
    loadImageAsDataUrl(CAREERPLUSE_LOGO_URL),
  ]);

  // Landscape A4: 297 x 210 mm
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const W = 297;
  const H = 210;

  // Clean crisp white architectural background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, H, 'F');

  // Subtle right drafting studio panel behind 3D artifact
  doc.setFillColor(246, 247, 249);
  doc.rect(192, 16, 89, 178, 'F');

  // Precision double outer frame
  doc.setDrawColor(13, 15, 18);
  doc.setLineWidth(0.6);
  doc.rect(10, 10, W - 20, H - 20);

  doc.setDrawColor(220, 224, 232);
  doc.setLineWidth(0.25);
  doc.rect(13.5, 13.5, W - 27, H - 27);

  // Subtle yellow engineering corner registration marks (#F2B705)
  doc.setFillColor(242, 183, 5);
  doc.rect(10, 10, 18, 2.2, 'F');
  doc.rect(10, 10, 2.2, 18, 'F');
  doc.rect(W - 28, H - 12.2, 18, 2.2, 'F');
  doc.rect(W - 12.2, H - 28, 2.2, 18, 'F');

  // Hairline divider separating main copy and 3D artifact panel
  doc.setDrawColor(224, 227, 234);
  doc.setLineWidth(0.3);
  doc.line(192, 16, 192, 194);

  // Header using ORIGINAL CareerPluse logo asset
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'JPEG', 23, 20, 21, 21);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(90, 98, 112);
    doc.text('ROBOTICS & IoT MASTER ENGINEERING PROGRAM', 47, 31.5);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(13, 15, 18);
    doc.text('CAREERPLUSE', 24, 29.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(90, 98, 112);
    doc.text('ROBOTICS & IoT MASTER ENGINEERING PROGRAM', 24, 33.2);
  }

  // Credential kicker
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(168, 122, 0);
  doc.text('VERIFIED ACHIEVEMENT CERTIFICATE', 24, 52);

  // Thin yellow accent rule
  doc.setFillColor(242, 183, 5);
  doc.rect(24, 55, 24, 1.1, 'F');

  // Recipient block
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 98, 112);
  doc.text('This certifies that', 24, 67);

  doc.setFont('times', 'bolditalic');
  doc.setFontSize(31);
  doc.setTextColor(13, 15, 18);
  doc.text(cert.studentName, 24, 79);

  // Refined gold accent rule under recipient name
  doc.setDrawColor(242, 183, 5);
  doc.setLineWidth(0.6);
  doc.line(24, 81.8, 128, 81.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 98, 112);
  doc.text(
    `${cert.cohort}  ·  ${cert.location}  ·  Rank at issuance: ${cert.engineeringRankName}`,
    24,
    86,
  );

  // Achievement award line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 98, 112);
  doc.text('has fulfilled all verified engineering requirements and earned the distinction', 24, 100);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(13, 15, 18);
  doc.text(cert.achievementTitle, 24, 110);

  // Category & module line
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(90, 98, 112);
  doc.text(
    `${CATEGORY_META[cert.category].label.toUpperCase()}  ·  ${cert.rarity.toUpperCase()} TIER  ·  ${cert.syllabusModule}`,
    24,
    117,
  );

  // Description wrapped cleanly
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(62, 70, 82);
  const descLines = doc.splitTextToSize(cert.description, 154);
  doc.text(descLines, 24, 126);

  // Metadata metrics row
  doc.setDrawColor(227, 230, 236);
  doc.setLineWidth(0.3);
  doc.line(24, 146, 178, 146);

  const issuedDate = new Date(cert.claimedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const drawField = (x: number, label: string, val: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 108, 123);
    doc.text(label.toUpperCase(), x, 153);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(13, 15, 18);
    doc.text(val, x, 159);
  };

  drawField(24, 'XP Awarded', `+${cert.xpAwarded.toLocaleString()} XP`);
  drawField(68, 'Verified Total XP', `${cert.totalXpAtIssuance.toLocaleString()} / 18,000 XP`);
  drawField(128, 'Date Issued', issuedDate);

  // Signature block + Certificate ID / Hash
  doc.setDrawColor(13, 15, 18);
  doc.setLineWidth(0.35);
  doc.line(24, 178, 86, 178);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(13, 15, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(13, 15, 18);
  doc.text('Program Director · CareerPluse Labs', 24, 181.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 108, 123);
  doc.text('Robotics, Embedded Systems & IoT Faculty Board', 24, 185.5);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.6);
  doc.setTextColor(115, 122, 136);
  doc.text('CareerPluse · By Heal Bharat Services', 24, 189.2);

  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(13, 15, 18);
  doc.text(`STUDENT ID:     ${cert.studentId}`, 102, 175.2);
  doc.text(`CERTIFICATE ID: ${cert.certificateId}`, 102, 179.4);
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(90, 98, 112);
  doc.text(`SHA-256: ${cert.verificationHash.slice(0, 32)}`, 102, 183.6);
  doc.text(`         ${cert.verificationHash.slice(32)}`, 102, 186.8);

  // RIGHT PANEL: Studio-framed real 3D rendered badge + QR Verification Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 108, 123);
  doc.text('3D COLLECTIBLE ARTIFACT', 236.5, 29, { align: 'center' });

  // Soft circular framing reticle
  doc.setDrawColor(218, 222, 230);
  doc.setLineWidth(0.35);
  doc.circle(236.5, 73, 33);
  doc.setDrawColor(242, 183, 5);
  doc.setLineWidth(0.6);
  doc.circle(236.5, 73, 35.5);

  if (badgeDataUrl) {
    doc.addImage(badgeDataUrl, 'PNG', 206.5, 43, 60, 60);
  }

  // Subtle horizontal divider inside right panel
  doc.setDrawColor(220, 224, 232);
  doc.setLineWidth(0.25);
  doc.line(204, 118, 269, 118);

  // QR Verification Box
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(216.5, 126, 40, 40, 2, 2, 'FD');
  doc.addImage(qrDataUrl, 'PNG', 219, 128.5, 35, 35);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(13, 15, 18);
  doc.text('Scan to Verify Authenticity', 236.5, 173, { align: 'center' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(90, 98, 112);
  doc.text(cert.certificateId, 236.5, 178, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(120, 128, 142);
  doc.text('CareerPluse Verified Credential Registry', 236.5, 184, { align: 'center' });

  const safeSlug = cert.achievementId.replace(/[^a-z0-9-]/gi, '-');
  const filename = `CareerPluse-${safeSlug}-${cert.certificateId}.pdf`;
  doc.save(filename);
  return filename;
}
