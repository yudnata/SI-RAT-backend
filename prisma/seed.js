import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const SALT_ROUNDS = 10;

async function main() {
  console.log('Start seeding...');

  // Hash passwords
  const adminPasswordHash = await bcrypt.hash('admin123', SALT_ROUNDS);
  const staffPasswordHash = await bcrypt.hash('staff123', SALT_ROUNDS);
  const userPasswordHash = await bcrypt.hash('budi123', SALT_ROUNDS);

  // 1. Clean database
  await prisma.systemLog.deleteMany({});
  await prisma.submissionTimeline.deleteMany({});
  await prisma.submissionDocument.deleteMany({});
  await prisma.submission.deleteMany({});
  await prisma.userDocument.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.service.deleteMany({});

  console.log('Database cleaned.');

  // 2. Create Users
  // Super Admin
  const admin = await prisma.user.create({
    data: {
      namaLengkap: 'Super Admin SI-RAT',
      nik: '0000000000000000',
      email: 'admin@sirat.id',
      passwordHash: adminPasswordHash,
      role: 'SUPER_ADMIN',
      isActive: true,
      isVerified: true,
    },
  });

  // Kelurahan Staff
  const kelurahan = await prisma.user.create({
    data: {
      namaLengkap: 'Lurah Panjer',
      nik: '1111111111111111',
      email: 'lurah.panjer@sirat.id',
      passwordHash: staffPasswordHash,
      role: 'KELURAHAN',
      area: 'Kelurahan Panjer',
      isActive: true,
      isVerified: true,
    },
  });

  // Kaling Staff Tegal
  const kalingTegal = await prisma.user.create({
    data: {
      namaLengkap: 'Bpk. Herman (Kaling Tegal)',
      nik: '2222222222222222',
      email: 'herman.kaling@sirat.id',
      passwordHash: staffPasswordHash,
      role: 'KALING',
      area: 'Banjar Tegal',
      isActive: true,
      isVerified: true,
    },
  });

  // Kaling Staff Anyar
  const kalingAnyar = await prisma.user.create({
    data: {
      namaLengkap: 'Bpk. Darma (Kaling Anyar)',
      nik: '3333333333333333',
      email: 'darma.kaling@sirat.id',
      passwordHash: staffPasswordHash,
      role: 'KALING',
      area: 'Banjar Anyar',
      isActive: true,
      isVerified: true,
    },
  });

  // Masyarakat User (Budi Santoso)
  const budi = await prisma.user.create({
    data: {
      namaLengkap: 'Budi Santoso',
      nik: '3275012304920005',
      email: 'budi@sirat.id',
      noWhatsapp: '081234567890',
      passwordHash: userPasswordHash,
      role: 'MASYARAKAT',
      domisili: 'Banjar Anyar',
      alamat: 'Jl. Kamboja No. 5, Banjar Anyar, Kel. Panjer, Denpasar',
      tempatLahir: 'Denpasar',
      tanggalLahir: '1992-04-12',
      jenisKelamin: 'Laki-laki',
      agama: 'Hindu',
      pekerjaan: 'Karyawan Swasta',
      isActive: true,
      isVerified: true, // Already verified by Lurah
    },
  });

  // Non-verified Masyarakat User
  const siti = await prisma.user.create({
    data: {
      namaLengkap: 'Siti Maemunah',
      nik: '3271044410950001',
      email: 'siti@sirat.id',
      noWhatsapp: '081234567891',
      passwordHash: userPasswordHash,
      role: 'MASYARAKAT',
      domisili: 'Banjar Tegal',
      alamat: 'Jl. Kamboja No. 15, Banjar Tegal, Kel. Panjer, Denpasar',
      tempatLahir: 'Surabaya',
      tanggalLahir: '1995-10-10',
      jenisKelamin: 'Perempuan',
      agama: 'Islam',
      pekerjaan: 'Ibu Rumah Tangga',
      isActive: true,
      isVerified: false, // Pending verification
    },
  });

  console.log('Users created.');

  // 3. Create Services
  const services = [
    {
      slug: 'domisili',
      name: 'Surat Keterangan Domisili',
      tags: ['KELURAHAN', 'KEPENDUDUKAN'],
      requirements: ['Fotokopi KTP', 'Fotokopi KK'],
      requirementKeys: ['ktp', 'kk'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'alamatDomisili', label: 'Alamat Domisili Saat Ini', type: 'textarea', placeholder: 'Jl. Kamboja No. 5, Banjar Anyar, Denpasar' },
        { name: 'tinggalSejak', label: 'Tinggal Sejak Tanggal', type: 'date' },
        { name: 'keperluan', label: 'Keperluan Surat Domisili', type: 'text', placeholder: 'Pendaftaran Sekolah Anak' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'sktm',
      name: 'Surat Keterangan Tidak Mampu (SKTM)',
      tags: ['KELURAHAN', 'SOSIAL & EKONOMI'],
      requirements: ['Fotokopi KTP', 'Fotokopi KK', 'Surat Pernyataan Kurang Mampu (Bermaterai)'],
      requirementKeys: ['ktp', 'kk', 'pernyataan'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'penghasilan', label: 'Penghasilan Bulanan (Rp)', type: 'text', placeholder: '1.500.000' },
        { name: 'tanggungan', label: 'Jumlah Tanggungan', type: 'text', placeholder: '3 orang' },
        { name: 'keperluan', label: 'Keperluan SKTM', type: 'text', placeholder: 'Pengajuan beasiswa pendidikan anak' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'nikah',
      name: 'Surat Pengantar Nikah',
      tags: ['KELURAHAN', 'KEPENDUDUKAN'],
      requirements: ['Fotokopi KTP', 'Fotokopi KK', 'Akta Kelahiran'],
      requirementKeys: ['ktp', 'kk', 'aktaLahir'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'namaCalonPasangan', label: 'Nama Calon Pasangan', type: 'text', placeholder: 'Nama lengkap calon pasangan' },
        { name: 'tanggalRencanaNikah', label: 'Tanggal Rencana Nikah', type: 'date' },
        { name: 'statusPerkawinan', label: 'Status Perkawinan Saat Ini', type: 'select', options: ['Belum Menikah', 'Cerai Hidup', 'Cerai Mati'] }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'kelahiran',
      name: 'Surat Keterangan Kelahiran',
      tags: ['KELURAHAN', 'KEPENDUDUKAN'],
      requirements: ['Surat Keterangan dari Bidan/RS', 'Fotokopi KTP Orang Tua', 'Fotokopi KK'],
      requirementKeys: ['suratBidan', 'ktp', 'kk'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'namaBayi', label: 'Nama Bayi', type: 'text', placeholder: 'Nama lengkap bayi' },
        { name: 'tanggalLahirBayi', label: 'Tanggal Lahir Bayi', type: 'date' },
        { name: 'tempatLahirBayi', label: 'Tempat Lahir Bayi', type: 'text', placeholder: 'RSUD Wangaya, Denpasar' },
        { name: 'namaIbu', label: 'Nama Ibu', type: 'text', placeholder: 'Nama lengkap ibu' },
        { name: 'namaAyah', label: 'Nama Ayah', type: 'text', placeholder: 'Nama lengkap ayah' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'kematian',
      name: 'Surat Keterangan Kematian',
      tags: ['KELURAHAN', 'KEPENDUDUKAN'],
      requirements: ['Surat Keterangan dari Puskesmas/RS', 'Fotokopi KTP Almarhum', 'Fotokopi KK'],
      requirementKeys: ['suratRS', 'ktp', 'kk'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'namaAlmarhum', label: 'Nama Almarhum/Almarhumah', type: 'text', placeholder: 'Nama lengkap yang meninggal' },
        { name: 'tanggalMeninggal', label: 'Tanggal Meninggal Dunia', type: 'date' },
        { name: 'tempatMeninggal', label: 'Tempat Meninggal', type: 'text', placeholder: 'Rumah / Rumah Sakit' },
        { name: 'sebabKematian', label: 'Sebab Kematian', type: 'select', options: ['Sakit', 'Kecelakaan', 'Lainnya'] }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'pindah',
      name: 'Surat Keterangan Pindah',
      tags: ['KELURAHAN', 'KEPENDUDUKAN'],
      requirements: ['Fotokopi KTP', 'Fotokopi KK'],
      requirementKeys: ['ktp', 'kk'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'alamatTujuan', label: 'Alamat Tujuan Pindah', type: 'textarea', placeholder: 'Alamat lengkap tujuan pindah' },
        { name: 'alasanPindah', label: 'Alasan Pindah', type: 'select', options: ['Pekerjaan', 'Pendidikan', 'Keluarga', 'Keamanan', 'Lainnya'] },
        { name: 'jumlahPindah', label: 'Jumlah Anggota yang Ikut Pindah', type: 'text', placeholder: '3 orang' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'sku',
      name: 'Surat Keterangan Usaha (SKU)',
      tags: ['KELURAHAN', 'SOSIAL & EKONOMI'],
      requirements: ['Fotokopi KTP', 'Fotokopi KK', 'Surat Pernyataan Memiliki Usaha (Bermaterai)'],
      requirementKeys: ['ktp', 'kk', 'pernyataan'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'namaUsaha', label: 'Nama Usaha', type: 'text', placeholder: 'Warung Makan Bahari' },
        { name: 'jenisUsaha', label: 'Jenis Usaha', type: 'text', placeholder: 'Kuliner / Perdagangan' },
        { name: 'alamatUsaha', label: 'Alamat Usaha', type: 'textarea', placeholder: 'Jl. Raya Sesetan No. 12, Denpasar' },
        { name: 'tahunBerdiri', label: 'Tahun Berdiri Usaha', type: 'text', placeholder: '2020' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'belum_menikah',
      name: 'Surat Keterangan Belum Menikah',
      tags: ['KALING SAJA', 'KEPENDUDUKAN'],
      requirements: ['Fotokopi KTP', 'Fotokopi KK', 'Surat Pernyataan Belum Menikah (Bermaterai)'],
      requirementKeys: ['ktp', 'kk', 'pernyataan'],
      flow: 'Masyarakat ➔ Kaling',
      flowSteps: ['masyarakat', 'kaling'],
      needsKaling: true,
      needsKelurahan: false,
      specificFields: [
        { name: 'keperluan', label: 'Keperluan Surat', type: 'text', placeholder: 'Persyaratan melamar pekerjaan' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'ktp_kk',
      name: 'Surat Pengantar Pembuatan KTP/KK',
      tags: ['KELURAHAN', 'KEPENDUDUKAN'],
      requirements: ['Dokumen pendukung sesuai keperluan'],
      requirementKeys: ['ktp'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'jenisPermohonan', label: 'Jenis Permohonan', type: 'select', options: ['KTP Baru', 'KTP Hilang/Rusak', 'KK Baru', 'KK Perubahan'] },
        { name: 'keperluan', label: 'Keperluan', type: 'text', placeholder: 'Pembuatan KTP baru karena usia 17 tahun' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'waris',
      name: 'Surat Keterangan Ahli Waris',
      tags: ['KELURAHAN', 'UMUM'],
      requirements: ['Akta Kematian Pewaris', 'Fotokopi KTP Ahli Waris', 'Fotokopi KK', 'Surat Pernyataan Ahli Waris (Bermaterai)'],
      requirementKeys: ['aktaKematian', 'ktp', 'kk', 'pernyataan'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'namaPewaris', label: 'Nama Pewaris (Almarhum)', type: 'text', placeholder: 'Nama lengkap almarhum' },
        { name: 'hubunganDenganPewaris', label: 'Hubungan dengan Pewaris', type: 'select', options: ['Anak', 'Istri/Suami', 'Orang Tua', 'Saudara Kandung'] },
        { name: 'namaSaksi1', label: 'Nama Saksi 1', type: 'text', placeholder: 'Nama lengkap saksi pertama' },
        { name: 'namaSaksi2', label: 'Nama Saksi 2', type: 'text', placeholder: 'Nama lengkap saksi kedua' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'izin_keramaian',
      name: 'Surat Pengantar Izin Keramaian',
      tags: ['KALING SAJA', 'UMUM'],
      requirements: ['Fotokopi KTP', 'Detail Susunan Acara'],
      requirementKeys: ['ktp'],
      flow: 'Masyarakat ➔ Kaling',
      flowSteps: ['masyarakat', 'kaling'],
      needsKaling: true,
      needsKelurahan: false,
      specificFields: [
        { name: 'namaAcara', label: 'Nama Acara', type: 'text', placeholder: 'Upacara Adat Ngaben' },
        { name: 'tanggalAcara', label: 'Tanggal Acara', type: 'date' },
        { name: 'lokasiAcara', label: 'Lokasi Acara', type: 'textarea', placeholder: 'Banjar Tegal Gundul, Denpasar Selatan' },
        { name: 'estimasiTamu', label: 'Estimasi Jumlah Tamu', type: 'text', placeholder: '200 orang' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'beda_nama',
      name: 'Surat Keterangan Beda Nama',
      tags: ['KELURAHAN', 'UMUM'],
      requirements: ['Dokumen yang memuat nama berbeda', 'Fotokopi KTP', 'Fotokopi KK'],
      requirementKeys: ['dokumenBedaNama', 'ktp', 'kk'],
      flow: 'Masyarakat ➔ Kaling ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kaling', 'kelurahan'],
      needsKaling: true,
      needsKelurahan: true,
      specificFields: [
        { name: 'namaDiDokumen', label: 'Nama di Dokumen Lain', type: 'text', placeholder: 'Nama yang tercantum berbeda' },
        { name: 'namaDiKTP', label: 'Nama Sesuai KTP', type: 'text', placeholder: 'Nama di KTP/KK saat ini' },
        { name: 'dokumenYangBerbeda', label: 'Jenis Dokumen yang Berbeda', type: 'text', placeholder: 'Ijazah SD / Sertifikat Tanah' }
      ],
      templateType: 'pengantar_rtrw',
      isActive: true,
    },
    {
      slug: 'masih_hidup',
      name: 'Surat Keterangan Masih Hidup',
      tags: ['KELURAHAN', 'UMUM'],
      requirements: ['Fotokopi KTP', 'Fotokopi KK'],
      requirementKeys: ['ktp', 'kk'],
      flow: 'Masyarakat ➔ Kelurahan',
      flowSteps: ['masyarakat', 'kelurahan'],
      needsKaling: false,
      needsKelurahan: true,
      specificFields: [
        { name: 'keperluan', label: 'Keperluan Surat', type: 'text', placeholder: 'Pencairan dana pensiun' }
      ],
      templateType: 'keterangan_kelurahan',
      isActive: true,
    }
  ];

  for (const s of services) {
    await prisma.service.create({
      data: s,
    });
  }

  console.log('Services seeded.');

  // 4. Create some initial submissions to mock verification screens for testing
  const skuService = await prisma.service.findUnique({ where: { slug: 'sku' } });
  const domisiliService = await prisma.service.findUnique({ where: { slug: 'domisili' } });
  const belumMenikahService = await prisma.service.findUnique({ where: { slug: 'belum_menikah' } });
  const masihHidupService = await prisma.service.findUnique({ where: { slug: 'masih_hidup' } });

  // Submission 1: SKU for Kaling (from Andi Wijaya - simulated via SITIs account or directly budi)
  await prisma.submission.create({
    data: {
      submissionNumber: 'SUB-20261024-0001',
      userId: budi.id,
      serviceId: skuService.id,
      status: 'VERIFIKASI_KALING',
      formData: {
        namaUsaha: 'Warung Makan Bahari',
        jenisUsaha: 'Kuliner',
        alamatUsaha: 'Jl. Tukad Badung No. 12, Banjar Tegal',
        tahunBerdiri: '2020',
        tempatLahir: 'Denpasar',
        tanggalLahir: '1995-04-25',
        jenisKelamin: 'Laki-laki',
        agama: 'Hindu',
        pekerjaan: 'Wiraswasta',
        alamat: 'Jl. Tukad Badung No. 12, Banjar Tegal, Kel. Panjer, Denpasar',
        keperluan: 'Pengurusan izin usaha warung makan untuk pengajuan KUR BRI',
      },
      documents: {
        create: [
          { documentKey: 'ktp', documentLabel: 'Fotokopi KTP', fileUrl: 'https://res.cloudinary.com/demo/image/upload/v1580588471/sample.jpg', fileName: 'KTP_AndiWijaya.jpg', fileType: 'image/jpeg', fileSize: 102400 },
          { documentKey: 'kk', documentLabel: 'Fotokopi KK', fileUrl: 'https://res.cloudinary.com/demo/image/upload/v1580588471/sample.jpg', fileName: 'KK_AndiWijaya.pdf', fileType: 'application/pdf', fileSize: 204800 },
        ]
      },
      timeline: {
        create: {
          actorId: budi.id,
          action: 'DIAJUKAN',
          note: 'Pengajuan Surat Keterangan Usaha (SKU)'
        }
      }
    }
  });

  // Submission 2: Domisili for Kaling -> Kelurahan
  await prisma.submission.create({
    data: {
      submissionNumber: 'SUB-20261024-0002',
      userId: budi.id,
      serviceId: domisiliService.id,
      status: 'VERIFIKASI_KELURAHAN',
      assignedKalingId: kalingAnyar.id,
      formData: {
        alamatDomisili: 'Jl. Pulau Saelus Gg. II No. 4, Banjar Anyar, Denpasar',
        tinggalSejak: '2015-05-10',
        keperluan: 'Pendaftaran sekolah anak ke SD Negeri setempat',
        tempatLahir: 'Surabaya',
        tanggalLahir: '1992-06-03',
        jenisKelamin: 'Perempuan',
        agama: 'Islam',
        pekerjaan: 'Ibu Rumah Tangga',
        alamat: 'Jl. Pulau Saelus Gg. II No. 4, Banjar Anyar, Kel. Panjer, Denpasar',
      },
      documents: {
        create: [
          { documentKey: 'ktp', documentLabel: 'Fotokopi KTP', fileUrl: 'https://res.cloudinary.com/demo/image/upload/v1580588471/sample.jpg', fileName: 'KTP_SitiHalimah.jpg', fileType: 'image/jpeg', fileSize: 102400 },
          { documentKey: 'kk', documentLabel: 'Fotokopi KK', fileUrl: 'https://res.cloudinary.com/demo/image/upload/v1580588471/sample.jpg', fileName: 'KK_SitiHalimah.pdf', fileType: 'application/pdf', fileSize: 204800 },
        ]
      },
      timeline: {
        createMany: {
          data: [
            { actorId: budi.id, action: 'DIAJUKAN', note: 'Pengajuan Domisili', createdAt: new Date(Date.now() - 1000 * 60 * 60) },
            { actorId: kalingAnyar.id, action: 'DIVERIFIKASI_KALING', note: 'Data lengkap & terverifikasi fisik', signedDocumentUrl: 'https://res.cloudinary.com/demo/image/upload/v1580588471/sample.jpg', signatureMethod: 'upload_fisik', createdAt: new Date(Date.now() - 1000 * 60 * 30) },
            { actorId: kalingAnyar.id, action: 'DITERUSKAN_KE_KELURAHAN', note: 'Diteruskan ke Kelurahan', createdAt: new Date(Date.now() - 1000 * 60 * 29) }
          ]
        }
      }
    }
  });

  // Submission 3: Masih Hidup (Jalur C - langsung Kelurahan)
  await prisma.submission.create({
    data: {
      submissionNumber: 'SUB-20261024-0003',
      userId: budi.id,
      serviceId: masihHidupService.id,
      status: 'VERIFIKASI_KELURAHAN',
      formData: {
        keperluan: 'Pencairan dana pensiun bulanan',
        tempatLahir: 'Denpasar',
        tanggalLahir: '1950-12-27',
        jenisKelamin: 'Perempuan',
        agama: 'Hindu',
        pekerjaan: 'Pensiunan',
        alamat: 'Jl. Diponegoro No. 15, Kel. Panjer, Denpasar',
      },
      documents: {
        create: [
          { documentKey: 'ktp', documentLabel: 'Fotokopi KTP', fileUrl: 'https://res.cloudinary.com/demo/image/upload/v1580588471/sample.jpg', fileName: 'KTP_NiLuhPutuAyu.jpg', fileType: 'image/jpeg', fileSize: 102400 },
          { documentKey: 'kk', documentLabel: 'Fotokopi KK', fileUrl: 'https://res.cloudinary.com/demo/image/upload/v1580588471/sample.jpg', fileName: 'KK_NiLuhPutuAyu.pdf', fileType: 'application/pdf', fileSize: 204800 },
        ]
      },
      timeline: {
        create: {
          actorId: budi.id,
          action: 'DIAJUKAN',
          note: 'Pengajuan Surat Keterangan Masih Hidup'
        }
      }
    }
  });

  console.log('Dummy submissions seeded.');
  console.log('Seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
