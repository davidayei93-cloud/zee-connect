import { jsPDF } from 'jspdf';

export function downloadCertificatePdf(certificate) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Outer canvas background
  doc.setFillColor(244, 246, 250);
  doc.rect(0, 0, width, height, 'F');

  // Inner white certificate sheet
  doc.setFillColor(255, 255, 255);
  doc.rect(12, 12, width - 24, height - 24, 'F');

  // Navy border frame
  doc.setDrawColor(23, 43, 69);
  doc.setLineWidth(1.2);
  doc.rect(15, 15, width - 30, height - 30);

  doc.setDrawColor(229, 234, 241);
  doc.setLineWidth(0.4);
  doc.rect(18, 18, width - 36, height - 36);

  // Top navy header accent strip
  doc.setFillColor(23, 43, 69);
  doc.rect(15, 15, width - 30, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('ZEE CONNECT', 26, 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('VERIFIED EXPERIENCE & COMPLETION CREDENTIAL', width - 26, 28, { align: 'right' });

  // Body title
  doc.setTextColor(37, 99, 235);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('CERTIFICATE OF COMPLETION', width / 2, 54, { align: 'center' });

  doc.setTextColor(104, 115, 134);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('This verifies that', width / 2, 66, { align: 'center' });

  // Participant name
  doc.setTextColor(23, 32, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.text(certificate.participantName || 'Participant', width / 2, 82, { align: 'center' });

  doc.setDrawColor(229, 234, 241);
  doc.line(70, 88, width - 70, 88);

  // Programme details
  doc.setTextColor(104, 115, 134);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('has successfully completed the verified programme', width / 2, 100, { align: 'center' });

  doc.setTextColor(23, 43, 69);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(certificate.programmeTitle || 'Programme', width / 2, 112, { align: 'center' });

  doc.setTextColor(104, 115, 134);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(
    `${certificate.programmeCategory || 'Experience'}  ·  Issued by ${certificate.issuerName || 'Verified Issuer'}`,
    width / 2,
    122,
    { align: 'center' }
  );

  // Metadata grid
  const yMeta = 144;
  doc.setFillColor(244, 246, 250);
  doc.rect(26, yMeta - 8, width - 52, 24, 'F');

  doc.setFontSize(8);
  doc.setTextColor(104, 115, 134);
  doc.text('PROGRAMME PERIOD', 34, yMeta);
  doc.text('DATE OF ISSUANCE', 110, yMeta);
  doc.text('CERTIFICATE ID', 175, yMeta);
  doc.text('CREDENTIAL STATUS', 240, yMeta);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(23, 32, 51);
  doc.text(`${certificate.startDate} to ${certificate.completionDate}`, 34, yMeta + 8);
  doc.text(certificate.issuedAt || '', 110, yMeta + 8);
  doc.text(certificate.certificateId || '', 175, yMeta + 8);

  if (certificate.status === 'revoked') {
    doc.setTextColor(220, 38, 38);
    doc.text('REVOKED', 240, yMeta + 8);
  } else {
    doc.setTextColor(22, 163, 106);
    doc.text('VALID & VERIFIED', 240, yMeta + 8);
  }

  // Footer verification URL
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://zeeconnect.app';
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const verifyLink = `${origin}${basePath}/verify/${certificate.certificateId}`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(104, 115, 134);
  doc.text(`Verify authenticity online: ${verifyLink}`, 26, height - 24);
  doc.text('Zee Connect · Connect. Experience. Advance.', width - 26, height - 24, { align: 'right' });

  doc.save(`ZeeConnect-Certificate-${certificate.certificateId}.pdf`);
}
