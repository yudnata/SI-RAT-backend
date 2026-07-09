import prisma from '../../common/database.js';
import { NotFoundError, ValidationError, ForbiddenError } from '../../common/utils/errors.js';
import { uploadToCloudinary } from '../../common/cloudinary.js';
import { generateSKD } from '../../common/pdfGenerator.js';

/**
 * Generate unique submission number: SUB-YYYYMMDD-XXXX
 */
const generateSubmissionNumber = async () => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `SUB-${dateStr}`;

  const lastSubmission = await prisma.submission.findFirst({
    where: { submissionNumber: { startsWith: prefix } },
    orderBy: { submissionNumber: 'desc' },
  });

  let seq = 1;
  if (lastSubmission) {
    const lastSeq = parseInt(lastSubmission.submissionNumber.split('-').pop(), 10);
    seq = lastSeq + 1;
  }

  return `${prefix}-${String(seq).padStart(4, '0')}`;
};

// ─── MASYARAKAT ─────────────────────────────────────────────────────────────

export const createSubmission = async (userId, data) => {
  const service = await prisma.service.findUnique({ where: { id: data.serviceId } });
  if (!service) throw new NotFoundError('Layanan tidak ditemukan');
  if (!service.isActive) throw new ValidationError('Layanan ini sedang tidak aktif');

  // Determine initial status based on flow
  let initialStatus = 'DIPROSES';
  if (!service.needsKaling && service.needsKelurahan) {
    // Jalur C: langsung ke Kelurahan
    initialStatus = 'VERIFIKASI_KELURAHAN';
  } else if (service.needsKaling) {
    // Jalur A & B: via Kaling dulu
    initialStatus = 'VERIFIKASI_KALING';
  }

  const submissionNumber = await generateSubmissionNumber();

  const submission = await prisma.submission.create({
    data: {
      submissionNumber,
      userId,
      serviceId: data.serviceId,
      status: initialStatus,
      formData: data.formData || {},
    },
    include: {
      service: true,
      user: { select: { id: true, namaLengkap: true, nik: true, email: true } },
    },
  });

  // Auto attach user documents (KTP from profile or KK/others from UserDocument table)
  const requirements = service.requirements || [];
  const requirementKeys = service.requirementKeys || [];

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { namaLengkap: true, ktpUrl: true, ktpPublicId: true }
  });

  const userDocs = await prisma.userDocument.findMany({
    where: { userId }
  });

  const docAttachments = [];

  requirementKeys.forEach((key, index) => {
    const label = requirements[index] || key;

    if (key.toLowerCase() === 'ktp' && user && user.ktpUrl) {
      docAttachments.push({
        submissionId: submission.id,
        documentKey: key,
        documentLabel: label,
        fileUrl: user.ktpUrl,
        filePublicId: user.ktpPublicId || null,
        fileName: `KTP_${user.namaLengkap.replace(/\s+/g, '')}.jpg`,
        fileType: 'image/jpeg',
        fileSize: 1024 * 1024,
        isAutoAttached: true
      });
    } else {
      const matchDoc = userDocs.find(d => d.documentKey.toLowerCase() === key.toLowerCase());
      if (matchDoc) {
        docAttachments.push({
          submissionId: submission.id,
          documentKey: key,
          documentLabel: label,
          fileUrl: matchDoc.fileUrl,
          filePublicId: matchDoc.filePublicId || null,
          fileName: matchDoc.fileName,
          fileType: matchDoc.fileType,
          fileSize: matchDoc.fileSize,
          isAutoAttached: true
        });
      }
    }
  });

  if (docAttachments.length > 0) {
    await prisma.submissionDocument.createMany({
      data: docAttachments
    });
  }

  // Create timeline entry
  await prisma.submissionTimeline.create({
    data: {
      submissionId: submission.id,
      actorId: userId,
      action: 'DIAJUKAN',
      note: `Pengajuan ${service.name} oleh masyarakat`,
    },
  });

  // Log
  await prisma.systemLog.create({
    data: {
      actorId: userId,
      action: 'SUBMISSION_CREATED',
      entityType: 'submission',
      entityId: submission.id,
      details: { serviceSlug: service.slug, status: initialStatus },
    },
  });

  return submission;
};

/**
 * List submissions for current masyarakat user
 */
export const getMySubmissions = async (userId, { page = 1, limit = 10, status } = {}) => {
  const where = { userId };
  if (status) where.status = status;

  const [submissions, total] = await Promise.all([
    prisma.submission.findMany({
      where,
      include: {
        service: { select: { id: true, slug: true, name: true, flow: true, flowSteps: true, needsKaling: true, needsKelurahan: true } },
        timeline: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { id: true, namaLengkap: true, role: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.submission.count({ where }),
  ]);

  return { submissions, total, page, limit };
};

/**
 * Get submission detail with timeline and documents
 */
export const getSubmissionDetail = async (submissionId, requestingUserId, requestingRole) => {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      service: true,
      user: { select: { id: true, namaLengkap: true, nik: true, email: true, noWhatsapp: true, alamat: true, tempatLahir: true, tanggalLahir: true, jenisKelamin: true, agama: true, pekerjaan: true, domisili: true } },
      documents: { orderBy: { createdAt: 'asc' } },
      timeline: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { id: true, namaLengkap: true, role: true } } } },
      assignedKaling: { select: { id: true, namaLengkap: true, area: true } },
      assignedKelurahan: { select: { id: true, namaLengkap: true, area: true } },
    },
  });

  if (!submission) throw new NotFoundError('Permohonan tidak ditemukan');

  // Access control
  if (requestingRole === 'MASYARAKAT' && submission.userId !== requestingUserId) {
    throw new ForbiddenError('Anda tidak memiliki akses ke permohonan ini');
  }

  return submission;
};

/**
 * Upload document for a submission
 */
export const uploadSubmissionDocument = async (submissionId, userId, file, documentKey, documentLabel) => {
  const submission = await prisma.submission.findFirst({
    where: { id: submissionId, userId },
  });
  if (!submission) throw new NotFoundError('Permohonan tidak ditemukan');

  const result = await uploadToCloudinary(file.buffer, {
    folder: `sirat/submissions/${submissionId}`,
  });

  const doc = await prisma.submissionDocument.create({
    data: {
      submissionId,
      documentKey,
      documentLabel,
      fileUrl: result.url,
      filePublicId: result.public_id,
      fileName: file.originalname,
      fileType: file.mimetype,
      fileSize: file.size,
      isAutoAttached: false,
    },
  });

  return doc;
};

/**
 * Get final document URL for download
 */
export const getDownloadUrl = async (submissionId, userId, role) => {
  const where = { id: submissionId, status: 'SELESAI' };
  if (role === 'MASYARAKAT') {
    where.userId = userId;
  }

  const submission = await prisma.submission.findFirst({
    where,
    include: {
      timeline: {
        where: { action: { in: ['SELESAI', 'DIVALIDASI_KELURAHAN', 'DIVERIFIKASI_KALING'] } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!submission) throw new NotFoundError('Permohonan tidak ditemukan atau belum selesai');

  // Find the final signed document from timeline
  const signedEntry = submission.timeline.find((t) => t.signedDocumentUrl);
  if (!signedEntry) throw new NotFoundError('Dokumen akhir belum tersedia');

  return { url: signedEntry.signedDocumentUrl, submissionNumber: submission.submissionNumber };
};

// ─── KALING ─────────────────────────────────────────────────────────────────

/**
 * Get pending submissions for Kaling verification
 */
export const getKalingPending = async (kalingUserId, { page = 1, limit = 10 } = {}) => {
  const kalingUser = await prisma.user.findUnique({ where: { id: kalingUserId } });

  const where = {
    status: 'VERIFIKASI_KALING',
    service: { needsKaling: true },
  };

  if (kalingUser && kalingUser.area) {
    where.user = { domisili: kalingUser.area };
  }

  const [submissions, total] = await Promise.all([
    prisma.submission.findMany({
      where,
      include: {
        service: { select: { id: true, slug: true, name: true, flow: true, flowSteps: true, needsKaling: true, needsKelurahan: true } },
        user: { select: { id: true, namaLengkap: true, nik: true, alamat: true, domisili: true } },
        documents: true,
      },
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.submission.count({ where }),
  ]);

  return { submissions, total, page, limit };
};

/**
 * Kaling approves a submission
 * - If needsKelurahan: forward to Kelurahan
 * - If !needsKelurahan: mark as SELESAI
 */
export const kalingApprove = async (submissionId, kalingUserId, { note, signedFileBuffer, signedFileName, signedFileMimetype, signedFileSize }) => {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: { service: true },
  });

  if (!submission) throw new NotFoundError('Permohonan tidak ditemukan');
  if (submission.status !== 'VERIFIKASI_KALING') {
    throw new ValidationError('Permohonan tidak dalam status menunggu verifikasi Kaling');
  }

  // Upload signed document to Cloudinary
  let signedDocumentUrl = null;
  if (signedFileBuffer) {
    const uploadResult = await uploadToCloudinary(signedFileBuffer, {
      folder: `sirat/submissions/${submissionId}/kaling-signed`,
    });
    signedDocumentUrl = uploadResult.url;
  }

  const needsKelurahan = submission.service.needsKelurahan;
  const newStatus = needsKelurahan ? 'VERIFIKASI_KELURAHAN' : 'SELESAI';

  // Update submission
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status: newStatus,
      assignedKalingId: kalingUserId,
    },
  });

  // Create timeline entries
  await prisma.submissionTimeline.create({
    data: {
      submissionId,
      actorId: kalingUserId,
      action: 'DIVERIFIKASI_KALING',
      note: note || 'Diverifikasi oleh Kepala Lingkungan',
      signedDocumentUrl,
      signatureMethod: 'upload_fisik',
    },
  });

  if (needsKelurahan) {
    await prisma.submissionTimeline.create({
      data: {
        submissionId,
        actorId: kalingUserId,
        action: 'DITERUSKAN_KE_KELURAHAN',
        note: 'Diteruskan ke Kelurahan untuk proses selanjutnya',
      },
    });
  } else {
    await prisma.submissionTimeline.create({
      data: {
        submissionId,
        actorId: kalingUserId,
        action: 'SELESAI',
        note: 'Surat pengantar diterbitkan oleh Kepala Lingkungan',
        signedDocumentUrl,
      },
    });
  }

  // Log
  await prisma.systemLog.create({
    data: {
      actorId: kalingUserId,
      action: needsKelurahan ? 'KALING_APPROVE_FORWARD' : 'KALING_APPROVE_PUBLISH',
      entityType: 'submission',
      entityId: submissionId,
    },
  });

  return { status: newStatus, forwarded: needsKelurahan };
};

/**
 * Kaling rejects a submission
 */
export const kalingReject = async (submissionId, kalingUserId, reason) => {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
  });

  if (!submission) throw new NotFoundError('Permohonan tidak ditemukan');
  if (submission.status !== 'VERIFIKASI_KALING') {
    throw new ValidationError('Permohonan tidak dalam status menunggu verifikasi Kaling');
  }

  await prisma.submission.update({
    where: { id: submissionId },
    data: { status: 'DITOLAK', assignedKalingId: kalingUserId },
  });

  await prisma.submissionTimeline.create({
    data: {
      submissionId,
      actorId: kalingUserId,
      action: 'DITOLAK_KALING',
      note: reason,
    },
  });

  await prisma.systemLog.create({
    data: {
      actorId: kalingUserId,
      action: 'KALING_REJECT',
      entityType: 'submission',
      entityId: submissionId,
      details: { reason },
    },
  });

  return { status: 'DITOLAK' };
};

/**
 * Kaling verification history
 */
export const getKalingHistory = async (kalingUserId, { page = 1, limit = 10 } = {}) => {
  const where = {
    assignedKalingId: kalingUserId,
    status: { in: ['VERIFIKASI_KELURAHAN', 'SELESAI', 'DITOLAK'] },
  };

  const [submissions, total] = await Promise.all([
    prisma.submission.findMany({
      where,
      include: {
        service: { select: { id: true, slug: true, name: true, flow: true } },
        user: { select: { id: true, namaLengkap: true, nik: true } },
        timeline: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { namaLengkap: true, role: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.submission.count({ where }),
  ]);

  return { submissions, total, page, limit };
};

// ─── KELURAHAN ──────────────────────────────────────────────────────────────

/**
 * Get pending submissions for Kelurahan validation
 */
export const getKelurahanPending = async (kelurahanUserId, { page = 1, limit = 10 } = {}) => {
  const kelurahanUser = await prisma.user.findUnique({ where: { id: kelurahanUserId } });

  const where = { status: 'VERIFIKASI_KELURAHAN' };

  if (kelurahanUser && kelurahanUser.area) {
    where.user = { kelurahan: kelurahanUser.area };
  }

  const [submissions, total] = await Promise.all([
    prisma.submission.findMany({
      where,
      include: {
        service: { select: { id: true, slug: true, name: true, flow: true, flowSteps: true, needsKaling: true, needsKelurahan: true } },
        user: { select: { id: true, namaLengkap: true, nik: true, alamat: true, domisili: true, tempatLahir: true, tanggalLahir: true, jenisKelamin: true, agama: true, pekerjaan: true } },
        documents: true,
        assignedKaling: { select: { id: true, namaLengkap: true, area: true } },
        timeline: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { namaLengkap: true, role: true } } } },
      },
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.submission.count({ where }),
  ]);

  return { submissions, total, page, limit };
};

/**
 * Kelurahan validates/publishes a submission
 * method: 'tte' (with passphrase) or 'upload_fisik' (with file)
 */
export const kelurahanValidate = async (submissionId, kelurahanUserId, { method, passphrase, note, nomorSurat, signedFileBuffer, signedFileName, signedFileMimetype }) => {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      service: true,
      user: {
        select: {
          namaLengkap: true, nik: true, tempatLahir: true, tanggalLahir: true,
          jenisKelamin: true, agama: true, pekerjaan: true, alamat: true, domisili: true,
        },
      },
      assignedKaling: { select: { namaLengkap: true, area: true } },
    },
  });

  if (!submission) throw new NotFoundError('Permohonan tidak ditemukan');
  if (submission.status !== 'VERIFIKASI_KELURAHAN') {
    throw new ValidationError('Permohonan tidak dalam status menunggu validasi Kelurahan');
  }

  const kelurahanUser = await prisma.user.findUnique({
    where: { id: kelurahanUserId },
    select: { namaLengkap: true, area: true },
  });

  let signedDocumentUrl = null;

  if (method === 'tte') {
    // Validate TTE passphrase
    const validPassphrase = process.env.TTE_PASSPHRASE || 'admin123';
    if (!passphrase) {
      throw new ValidationError('Passphrase TTE wajib diisi');
    }
    if (passphrase !== validPassphrase) {
      throw new ValidationError('Passphrase TTE tidak valid');
    }

    // Generate real PDF for supported service templates
    const serviceSlug = submission.service.slug;
    const formData = typeof submission.formData === 'string' ? JSON.parse(submission.formData) : (submission.formData || {});
    const kelurahanArea = kelurahanUser?.area || '';
    // Extract kelurahan name from "Kelurahan Sesetan" → "Sesetan"
    const kelurahanName = kelurahanArea.replace(/^Kelurahan\s*/i, '') || 'Sesetan';

    let pdfBuffer = null;

    if (serviceSlug === 'domisili') {
      pdfBuffer = await generateSKD({
        submissionNumber: submission.submissionNumber,
        nomorSurat: nomorSurat || '—',
        tanggalTerbit: new Date(),
        pemohon: submission.user,
        formData,
        lurah: kelurahanUser,
        kaling: submission.assignedKaling,
        kelurahan: kelurahanName,
        kecamatan: 'Denpasar Selatan',
        kota: 'Denpasar',
      });
    }

    if (pdfBuffer) {
      const uploadResult = await uploadToCloudinary(pdfBuffer, {
        folder: `sirat/submissions/${submissionId}/surat-resmi`,
      });
      signedDocumentUrl = uploadResult.url;
    } else {
      // Fallback for services without PDF template yet
      signedDocumentUrl = `https://tte-signed.sirat.id/${submission.submissionNumber}.pdf`;
    }
  } else if (method === 'upload_fisik') {
    if (!signedFileBuffer) {
      throw new ValidationError('File surat fisik wajib diunggah');
    }
    const uploadResult = await uploadToCloudinary(signedFileBuffer, {
      folder: `sirat/submissions/${submissionId}/kelurahan-signed`,
    });
    signedDocumentUrl = uploadResult.url;
  }

  // Update submission
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status: 'SELESAI',
      assignedKelurahanId: kelurahanUserId,
    },
  });

  // Create timeline
  await prisma.submissionTimeline.create({
    data: {
      submissionId,
      actorId: kelurahanUserId,
      action: 'DIVALIDASI_KELURAHAN',
      note: note || `Divalidasi oleh Kelurahan menggunakan ${method === 'tte' ? 'TTE/BSrE' : 'Upload Fisik'}${nomorSurat ? ` | No. Surat: ${nomorSurat}` : ''}`,
      signedDocumentUrl,
      signatureMethod: method,
    },
  });

  await prisma.submissionTimeline.create({
    data: {
      submissionId,
      actorId: kelurahanUserId,
      action: 'SELESAI',
      note: 'Surat resmi telah diterbitkan',
      signedDocumentUrl,
    },
  });

  // Log
  await prisma.systemLog.create({
    data: {
      actorId: kelurahanUserId,
      action: 'KELURAHAN_VALIDATE',
      entityType: 'submission',
      entityId: submissionId,
      details: { method, nomorSurat },
    },
  });

  return { status: 'SELESAI', signedDocumentUrl };
};

/**
 * Kelurahan rejects a submission
 */
export const kelurahanReject = async (submissionId, kelurahanUserId, reason) => {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
  });

  if (!submission) throw new NotFoundError('Permohonan tidak ditemukan');
  if (submission.status !== 'VERIFIKASI_KELURAHAN') {
    throw new ValidationError('Permohonan tidak dalam status menunggu validasi Kelurahan');
  }

  await prisma.submission.update({
    where: { id: submissionId },
    data: { status: 'DITOLAK', assignedKelurahanId: kelurahanUserId },
  });

  await prisma.submissionTimeline.create({
    data: {
      submissionId,
      actorId: kelurahanUserId,
      action: 'DITOLAK_KELURAHAN',
      note: reason,
    },
  });

  await prisma.systemLog.create({
    data: {
      actorId: kelurahanUserId,
      action: 'KELURAHAN_REJECT',
      entityType: 'submission',
      entityId: submissionId,
      details: { reason },
    },
  });

  return { status: 'DITOLAK' };
};

export const getKelurahanHistory = async (kelurahanUserId, { page = 1, limit = 10 } = {}) => {
  const kelurahanUser = await prisma.user.findUnique({ where: { id: kelurahanUserId } });

  const where = {
    status: { in: ['SELESAI', 'DITOLAK'] },
  };

  if (kelurahanUser && kelurahanUser.area) {
    where.user = { kelurahan: kelurahanUser.area };
  }

  const [submissions, total] = await Promise.all([
    prisma.submission.findMany({
      where,
      include: {
        service: { select: { id: true, slug: true, name: true, flow: true } },
        user: { select: { id: true, namaLengkap: true, nik: true } },
        timeline: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { namaLengkap: true, role: true } } } },
        assignedKaling: { select: { namaLengkap: true, area: true } },
      },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.submission.count({ where }),
  ]);

  return { submissions, total, page, limit };
};
