import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

/**
 * Generate Surat Keterangan Domisili (SKD) as a PDF Buffer.
 *
 * @param {Object} data
 * @param {string} data.submissionNumber
 * @param {string} data.nomorSurat
 * @param {Date}   data.tanggalTerbit
 * @param {Object} data.pemohon - { namaLengkap, nik, tempatLahir, tanggalLahir, jenisKelamin, agama, pekerjaan, alamat }
 * @param {Object} data.formData - { alamatDomisili, tinggalSejak, keperluan }
 * @param {Object} data.lurah - { namaLengkap }
 * @param {Object} data.kaling - { namaLengkap, area }
 * @param {string} data.kelurahan
 * @param {string} data.kecamatan
 * @param {string} data.kota
 * @returns {Promise<Buffer>}
 */
export async function generateSKD(data) {
  const {
    submissionNumber,
    nomorSurat,
    tanggalTerbit,
    pemohon,
    formData,
    lurah,
    kaling,
    kelurahan = 'Sesetan',
    kecamatan = 'Denpasar Selatan',
    kota = 'Denpasar',
  } = data;

  // ─── QR Code ──────────────────────────────────────────────────────
  const verifyUrl = `https://sirat.id/verify/${submissionNumber}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 120,
    margin: 1,
    color: { dark: '#1e3a5f', light: '#ffffff' },
  });
  // Convert data-URL → raw Buffer
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  // ─── Helpers ──────────────────────────────────────────────────────
  const formatDate = (d) => {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];
    const date = d instanceof Date ? d : new Date(d);
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  // ─── Build PDF ────────────────────────────────────────────────────
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 60, right: 60 },
      info: {
        Title: `Surat Keterangan Domisili - ${pemohon.namaLengkap}`,
        Author: `Kelurahan ${kelurahan}`,
        Subject: submissionNumber,
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageW = doc.page.width;
    const contentW = pageW - 120; // 60 + 60 margins
    const centerX = pageW / 2;

    // ─── KOP SURAT ──────────────────────────────────────────────────
    doc.fontSize(11).font('Helvetica-Bold');
    doc.text('PEMERINTAH KOTA DENPASAR', 60, 50, { align: 'center', width: contentW });
    doc.fontSize(9).font('Helvetica');
    doc.text(`KECAMATAN ${kecamatan.toUpperCase()}`, { align: 'center', width: contentW });
    doc.fontSize(14).font('Helvetica-Bold');
    doc.text(`KELURAHAN ${kelurahan.toUpperCase()}`, { align: 'center', width: contentW });
    doc.fontSize(8).font('Helvetica');
    doc.text(`Jalan Raya Sesetan, Denpasar, Bali 80223`, { align: 'center', width: contentW });
    doc.text(`Telp: (0361) 123456 | Email: kelurahan.${kelurahan.toLowerCase()}@denpasarkota.go.id`, { align: 'center', width: contentW });

    // Garis ganda
    const lineY = doc.y + 8;
    doc.moveTo(60, lineY).lineTo(pageW - 60, lineY).lineWidth(2).stroke('#000');
    doc.moveTo(60, lineY + 3).lineTo(pageW - 60, lineY + 3).lineWidth(0.5).stroke('#000');

    // ─── JUDUL SURAT ────────────────────────────────────────────────
    doc.moveDown(1.5);
    doc.fontSize(13).font('Helvetica-Bold');
    doc.text('SURAT KETERANGAN DOMISILI', 60, doc.y, { align: 'center', width: contentW, underline: true });
    doc.fontSize(10).font('Helvetica');
    doc.text(`Nomor: ${nomorSurat || '—'}`, { align: 'center', width: contentW });

    // ─── PARAGRAF PEMBUKA ───────────────────────────────────────────
    doc.moveDown(1.5);
    doc.fontSize(11).font('Helvetica');
    doc.text(
      `Yang bertanda tangan di bawah ini, Lurah ${kelurahan}, Kecamatan ${kecamatan}, Kota ${kota}, Provinsi Bali, menerangkan dengan sebenarnya bahwa:`,
      60,
      doc.y,
      { align: 'justify', width: contentW, lineGap: 3 },
    );

    // ─── DATA PEMOHON (tabel) ───────────────────────────────────────
    doc.moveDown(1);
    const labelX = 80;
    const sepX = 230;
    const valX = 240;
    const rowH = 18;
    let ry = doc.y;

    const rows = [
      ['Nama Lengkap', pemohon.namaLengkap || '—'],
      ['NIK', pemohon.nik || '—'],
      ['Tempat / Tanggal Lahir', `${pemohon.tempatLahir || '—'}, ${pemohon.tanggalLahir ? formatDate(pemohon.tanggalLahir) : '—'}`],
      ['Jenis Kelamin', pemohon.jenisKelamin || '—'],
      ['Agama', pemohon.agama || '—'],
      ['Pekerjaan', pemohon.pekerjaan || '—'],
      ['Alamat (KTP)', pemohon.alamat || '—'],
      ['Alamat Domisili Saat Ini', formData.alamatDomisili || '—'],
      ['Tinggal Sejak', formData.tinggalSejak ? formatDate(formData.tinggalSejak) : '—'],
    ];

    doc.font('Helvetica').fontSize(10);
    for (const [label, value] of rows) {
      doc.text(label, labelX, ry, { continued: false });
      doc.text(':', sepX, ry, { continued: false });
      doc.font('Helvetica-Bold').text(value, valX, ry, { width: contentW - (valX - 60) });
      doc.font('Helvetica');
      ry += rowH;
      // If content pushed doc.y further (multi-line value), sync
      if (doc.y > ry) ry = doc.y;
    }

    // ─── PARAGRAF KETERANGAN ────────────────────────────────────────
    doc.moveDown(1);
    const keperluan = formData.keperluan || 'keperluan administrasi';
    doc.fontSize(11).font('Helvetica');
    doc.text(
      `Berdasarkan pengecekan dan rekomendasi dari Kepala Lingkungan ${kaling?.area || '—'} (${kaling?.namaLengkap || '—'}), yang bersangkutan benar berdomisili di alamat tersebut di atas.`,
      60,
      doc.y,
      { align: 'justify', width: contentW, lineGap: 3 },
    );
    doc.moveDown(0.5);
    doc.text(
      `Surat keterangan ini dibuat untuk keperluan: ${keperluan}.`,
      60,
      doc.y,
      { align: 'justify', width: contentW, lineGap: 3 },
    );
    doc.moveDown(0.5);
    doc.text(
      'Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.',
      60,
      doc.y,
      { align: 'justify', width: contentW, lineGap: 3 },
    );

    // ─── TTD & QR ───────────────────────────────────────────────────
    doc.moveDown(2);
    const ttdX = pageW - 60 - 200; // align right
    const ttdY = doc.y;

    doc.fontSize(10).font('Helvetica');
    doc.text(`Denpasar, ${formatDate(tanggalTerbit || new Date())}`, ttdX, ttdY, { width: 200, align: 'center' });
    doc.text(`Lurah ${kelurahan}`, ttdX, doc.y, { width: 200, align: 'center' });

    // QR Code (small, bottom-left)
    const qrY = ttdY;
    doc.image(qrBuffer, 60, qrY, { width: 72, height: 72 });
    doc.fontSize(6).font('Helvetica');
    doc.text('Scan untuk verifikasi keaslian', 60, qrY + 74, { width: 72, align: 'center' });
    doc.text(submissionNumber, 60, doc.y, { width: 72, align: 'center' });

    // Space for signature
    doc.moveDown(3);
    const signNameY = qrY + 70;
    doc.fontSize(11).font('Helvetica-Bold');
    doc.text((lurah?.namaLengkap || 'LURAH').toUpperCase(), ttdX, signNameY, { width: 200, align: 'center', underline: true });
    doc.fontSize(8).font('Helvetica');
    doc.text('Ditandatangani secara elektronik', ttdX, doc.y + 2, { width: 200, align: 'center' });
    doc.text('melalui Sistem Informasi Rakyat (SI-RAT)', ttdX, doc.y, { width: 200, align: 'center' });

    // ─── FOOTER ─────────────────────────────────────────────────────
    const footerY = doc.page.height - 40;
    doc.fontSize(7).font('Helvetica').fillColor('#888');
    doc.text(
      `Dokumen ini diterbitkan secara elektronik oleh SI-RAT (Sistem Informasi Rakyat). Verifikasi: ${verifyUrl}`,
      60,
      footerY,
      { align: 'center', width: contentW },
    );

    doc.end();
  });
}
