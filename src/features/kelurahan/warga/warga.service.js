import prisma from '../../../common/database.js';
import bcrypt from 'bcryptjs';
import { NotFoundError } from '../../../common/utils/errors.js';
import { sendEmail } from '../../../common/utils/email.js';

export const getWargaQueue = async (kelurahanArea) => {
  const filter = { role: 'MASYARAKAT' };
  if (kelurahanArea) {
    filter.kelurahan = kelurahanArea;
  }
  return prisma.user.findMany({
    where: filter,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      namaLengkap: true,
      nik: true,
      email: true,
      noWhatsapp: true,
      domisili: true,
      alamat: true,
      ktpUrl: true,
      isVerified: true,
      isActive: true,
      createdAt: true,
    },
  });
};

export const verifyWarga = async (wargaId, isVerified, password = null) => {
  const citizen = await prisma.user.findFirst({
    where: { id: wargaId, role: 'MASYARAKAT' },
  });

  if (!citizen) throw new NotFoundError('Warga tidak ditemukan');

  const updateData = { isVerified };

  // If password is provided, hash it and update
  if (isVerified && password) {
    updateData.passwordHash = await bcrypt.hash(password, 10);
  }

  const updatedCitizen = await prisma.user.update({
    where: { id: wargaId },
    data: updateData,
    select: {
      id: true,
      namaLengkap: true,
      nik: true,
      email: true,
      noWhatsapp: true,
      domisili: true,
      kelurahan: true,
      alamat: true,
      isVerified: true,
    },
  });

  // If verified successfully, send notification email
  if (isVerified && updatedCitizen.email) {
    const subject = '[SI-RAT] Akun Warga Anda Telah Aktif & Terverifikasi';
    const textContent = `Halo ${updatedCitizen.namaLengkap},

Selamat! Pendaftaran akun warga Anda di aplikasi SI-RAT telah disetujui dan diverifikasi oleh pihak Kelurahan / Kepala Lingkungan.

Berikut adalah rincian profil akun Anda:
- Nama Lengkap: ${updatedCitizen.namaLengkap}
- NIK         : ${updatedCitizen.nik}
- Email       : ${updatedCitizen.email}
- Kelurahan   : ${updatedCitizen.kelurahan || '-'}
- Lingkungan  : ${updatedCitizen.domisili || '-'}
- Alamat      : ${updatedCitizen.alamat || '-'}

${password ? `Pihak kelurahan telah memperbarui password login Anda.
Password login sementara Anda: ${password}

Harap segera masuk ke portal SI-RAT dan ubah password Anda di menu Pengaturan.` : `Akun Anda sekarang telah aktif dan Anda dapat login menggunakan password yang telah Anda daftarkan sebelumnya.`}

Salam Hangat,
Kantor Kelurahan & Kepala Lingkungan SI-RAT`;

    const htmlContent = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #2b6cb0; border-bottom: 2px solid #edf2f7; padding-bottom: 10px; margin-top: 0;">Akun Warga SI-RAT Telah Aktif</h2>
        <p>Halo <strong>${updatedCitizen.namaLengkap}</strong>,</p>
        <p>Selamat! Pendaftaran akun warga Anda di aplikasi <strong>SI-RAT</strong> telah disetujui dan diverifikasi oleh pihak Kelurahan / Kepala Lingkungan.</p>
        
        <div style="background-color: #f7fafc; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4299e1;">
          <h3 style="margin-top: 0; font-size: 14px; color: #4a5568; text-transform: uppercase; letter-spacing: 0.05em;">Detail Profil Akun:</h3>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 4px 0; color: #718096; width: 140px;">Nama Lengkap</td><td style="padding: 4px 0; font-weight: 600;">${updatedCitizen.namaLengkap}</td></tr>
            <tr><td style="padding: 4px 0; color: #718096;">NIK</td><td style="padding: 4px 0; font-weight: 600; font-family: monospace;">${updatedCitizen.nik}</td></tr>
            <tr><td style="padding: 4px 0; color: #718096;">Email</td><td style="padding: 4px 0;">${updatedCitizen.email}</td></tr>
            <tr><td style="padding: 4px 0; color: #718096;">Kelurahan</td><td style="padding: 4px 0;">${updatedCitizen.kelurahan || '-'}</td></tr>
            <tr><td style="padding: 4px 0; color: #718096;">Lingkungan/Banjar</td><td style="padding: 4px 0;">${updatedCitizen.domisili || '-'}</td></tr>
            <tr><td style="padding: 4px 0; color: #718096;">Alamat</td><td style="padding: 4px 0;">${updatedCitizen.alamat || '-'}</td></tr>
          </table>
        </div>

        ${password ? `
          <div style="background-color: #fffaf0; padding: 15px; border-radius: 8px; border: 1px dashed #dd6b20; margin: 20px 0;">
            <p style="margin-top: 0; font-weight: bold; color: #dd6b20;">Password Login Sementara Anda:</p>
            <p style="font-size: 18px; font-weight: bold; color: #2d3748; margin: 10px 0; font-family: monospace; background-color: #f7fafc; padding: 8px; border-radius: 4px; display: inline-block;">
              ${password}
            </p>
            <p style="margin-bottom: 0; font-size: 12px; color: #718096;">* Harap segera masuk ke portal SI-RAT dan ubah password Anda di menu Pengaturan demi alasan keamanan.</p>
          </div>
        ` : `
          <p>Akun Anda sekarang telah aktif dan Anda dapat masuk ke aplikasi menggunakan password yang didaftarkan saat registrasi awal.</p>
        `}

        <div style="margin-top: 30px; text-align: center;">
          <a href="http://localhost:5173/dashboard/login" style="background-color: #3182ce; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            Masuk Ke Dashboard Warga
          </a>
        </div>

        <hr style="border: 0; border-top: 1px solid #edf2f7; margin: 30px 0;" />
        <p style="font-size: 11px; color: #a0aec0; text-align: center; margin-bottom: 0;">
          Email ini dikirimkan secara otomatis oleh sistem SI-RAT.<br />
          Kantor Kelurahan & Lingkungan Adat Setempat.
        </p>
      </div>
    `;

    // Non-blocking trigger of sendEmail to ensure API responds fast
    sendEmail({
      to: updatedCitizen.email,
      subject,
      text: textContent,
      html: htmlContent,
    }).catch(err => console.error('Error firing email from service:', err));
  }

  return updatedCitizen;
};
