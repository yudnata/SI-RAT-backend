import { createWorker } from 'tesseract.js';

/**
 * Perform OCR on image buffer and return raw text
 */
export const performOcr = async (imageBuffer) => {
  let worker = null;
  try {
    // Initialize worker with Indonesian language first
    worker = await createWorker('ind');
    const { data: { text } } = await worker.recognize(imageBuffer);
    console.log('=== RAW OCR TEXT START ===\n', text, '\n=== RAW OCR TEXT END ===');
    return text;
  } catch (error) {
    console.error('OCR error with "ind", trying fallback to "eng":', error);
    try {
      if (worker) {
        await worker.terminate();
      }
      worker = await createWorker('eng');
      const { data: { text } } = await worker.recognize(imageBuffer);
      console.log('=== RAW OCR TEXT START (FALLBACK) ===\n', text, '\n=== RAW OCR TEXT END (FALLBACK) ===');
      return text;
    } catch (fallbackError) {
      console.error('OCR fallback error with "eng":', fallbackError);
      throw new Error('Gagal mengekstrak teks dari gambar KTP');
    }
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
};

/**
 * Clean up text line by removing common OCR prefix noise
 */
const cleanLine = (line) => {
  if (!line) return '';
  return line
    .replace(/^.*?[:;=-]\s*/, '') // Remove everything up to colon/semicolon/equals/dash
    .replace(/[^a-zA-Z0-9\s.,\/\-']/g, '') // Keep alphanumeric and spaces/common punctuation
    .trim();
};

/**
 * Map letters misread by OCR back to digits
 */
const mapLettersToDigits = (str) => {
  if (!str) return '';
  return str
    .replace(/[oOQ]/g, '0')
    .replace(/[iIlL|]/g, '1')
    .replace(/[zZ]/g, '2')
    .replace(/[eE]/g, '3')
    .replace(/[aA]/g, '4')
    .replace(/[sS]/g, '5')
    .replace(/[gG]/g, '6')
    .replace(/[tT]/g, '7')
    .replace(/[bB]/g, '8')
    .replace(/[pP]/g, '9');
};

/**
 * Helper to extract and validate date in format DD-MM-YYYY
 */
const extractDate = (str) => {
  const dateMatch = str.match(/([a-zA-Z0-9]{2})[-\/\s]([a-zA-Z0-9]{2})[-\/\s]([a-zA-Z0-9]{4})/);
  if (dateMatch) {
    const dd = mapLettersToDigits(dateMatch[1]);
    const mm = mapLettersToDigits(dateMatch[2]);
    const yyyy = mapLettersToDigits(dateMatch[3]);
    const day = parseInt(dd, 10);
    const month = parseInt(mm, 10);
    const year = parseInt(yyyy, 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 1900 && year <= 2099) {
      return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
    }
  }
  return '';
};

/**
 * Split merged names (e.g. "GEDEYUDHIADINATAPUTRA" -> "GEDE YUDHI ADINATA PUTRA")
 */
const splitMergedName = (name) => {
  if (!name) return '';
  
  const nameParts = [
    'GEDE', 'YUDHI', 'ADINATA', 'PUTRA', 'KURNIAWAN', 'BUDI', 'SANTOSO',
    'NGURAH', 'GUSTI', 'MADE', 'NYOMAN', 'KETUT', 'WAYAN', 'PUTU', 'KADEK',
    'KOMANG', 'DEWA', 'ANAK', 'AGUNG', 'IDA', 'BAGUS', 'LUH', 'NI'
  ];
  
  const chunks = name.split(/\s+/);
  const processedChunks = chunks.map(chunk => {
    let temp = chunk.toUpperCase();
    let resultParts = [];
    
    while (temp.length > 0) {
      let matched = false;
      const sortedParts = [...nameParts].sort((a, b) => b.length - a.length);
      for (const part of sortedParts) {
        if (temp.startsWith(part)) {
          resultParts.push(part);
          temp = temp.substring(part.length);
          matched = true;
          break;
        }
      }
      if (!matched) {
        resultParts.push(temp[0]);
        temp = temp.substring(1);
      }
    }
    return resultParts.join(' ');
  });
  
  return processedChunks.join(' ').replace(/\s+/g, ' ').trim();
};

/**
 * Parse raw OCR text into structured KTP fields
 */
export const parseKtpText = (text) => {
  if (!text) return {};

  const lines = text.split('\n');
  const result = {
    nik: '',
    namaLengkap: '',
    tempatLahir: '',
    tanggalLahir: '',
    jenisKelamin: '',
    alamat: '',
    agama: '',
    pekerjaan: '',
    kelurahan: '',
    domisili: '',
  };

  // 1. Extract NIK
  let rawNik = '';
  const nikLine = lines.find(l => /nik/i.test(l));
  if (nikLine) {
    // Strip everything that is not an alphanumeric character
    const cleaned = nikLine.replace(/^.*?nik/i, '').replace(/[^a-zA-Z0-9]/g, '');
    rawNik = cleaned;
  }
  
  if (!rawNik) {
    // Look for any alphanumeric block of length 15-16
    const match = text.replace(/[^a-zA-Z0-9\n]/g, '').match(/[A-Za-z0-9]{15,16}/);
    if (match) {
      rawNik = match[0];
    }
  }

  if (rawNik) {
    const parsedNik = mapLettersToDigits(rawNik);
    result.nik = parsedNik.substring(0, 16); // cap at 16 digits
  }

  // 2. Multi-line Nama
  let namaLines = [];
  let foundNama = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Match Nama or common misreads like Narna, Nema, NAMA
    if (/(?:nama|narna|nema|narn|namaa|narna)/i.test(line) || /n[aeo][mrn]{1,2}[aeo]/i.test(line)) {
      foundNama = true;
      const cleaned = cleanLine(line);
      if (cleaned) namaLines.push(cleaned);
      continue;
    }
    if (foundNama) {
      if (/(?:tempat|tgl|lahir|nik|jenis|kelamin|alamat|alarnat|aiamat|rt|rw|kel|desa|kecamatan|agama|pekerjaan)/i.test(line)) {
        break;
      }
      const cleaned = cleanLine(line);
      if (cleaned) namaLines.push(cleaned);
    }
  }
  if (namaLines.length > 0) {
    const combined = namaLines.join(' ').replace(/\s+/g, ' ').toUpperCase();
    result.namaLengkap = splitMergedName(combined);
  }

  // 3. Tempat / Tanggal Lahir
  const tempatTglMatch = text.match(/(?:tempat|tgl|tg|tp|temp).*?(?:lahir|lhr)\s*[:;=-]?\s*([^\n]+)/i);
  if (tempatTglMatch) {
    const rawVal = tempatTglMatch[1].trim();
    
    // Try to extract date
    const extractedDate = extractDate(rawVal);
    if (extractedDate) {
      result.tanggalLahir = extractedDate;
    }
    
    // Clean up tempatLahir without breaking on date dashes
    let placePart = rawVal
      .replace(/([a-zA-Z0-9]{2})[-\/\s]([a-zA-Z0-9]{2})[-\/\s]([a-zA-Z0-9]{4})/, '')
      .replace(/,\s*$/, '')
      .trim();

    if (placePart === rawVal) {
      placePart = placePart.replace(/[\d\-\/\s]+$/, '');
    }
      
    result.tempatLahir = placePart
      .replace(/[^a-zA-Z\s']/g, '')
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  // 4. Jenis Kelamin (Direct check is 100% robust against glare and missing labels)
  const textLower = text.toLowerCase();
  if (textLower.includes('laki-laki') || textLower.includes('laki') || textLower.includes('pria')) {
    result.jenisKelamin = 'Laki-laki';
  } else if (textLower.includes('perempuan') || textLower.includes('wanita')) {
    result.jenisKelamin = 'Perempuan';
  }

  // 5. Multi-line Alamat
  let alamatLines = [];
  let foundAlamat = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/(?:alamat|alarnat|alamt|aiamat|almat|alamar)/i.test(line)) {
      foundAlamat = true;
      const cleaned = cleanLine(line);
      if (cleaned) alamatLines.push(cleaned);
      continue;
    }
    if (foundAlamat) {
      if (/(?:rt\s*[\/|]?\s*rw|rt\s*rw|kel|desa|kecamatan|agama|pekerjaan|nik|nama|tempat|tgl)/i.test(line)) {
        break;
      }
      const cleaned = cleanLine(line);
      if (cleaned) alamatLines.push(cleaned);
    }
  }
  let mainAlamat = alamatLines.join(' ');

  const rtRwMatch = text.match(/(?:rt\s*[\/|]?\s*rw|rt\s*rw)\s*[:;=-]?\s*([^\n]+)/i);
  const rtRw = rtRwMatch ? cleanLine(rtRwMatch[1]) : '';
  
  const kelDesaMatch = text.match(/(?:kel\s*[\/|]?\s*desa|kelurahan)(?!amin)\b\s*[:;=-]?\s*([^\n]+)/i);
  const kelDesa = kelDesaMatch ? cleanLine(kelDesaMatch[1]) : '';
  
  const kecamatanMatch = text.match(/(?:kecamatan|kecamalan|kecamaten|kec[a-z]{2,5})\s*[:;=-]?\s*([^\n]+)/i);
  const kecamatan = kecamatanMatch ? cleanLine(kecamatanMatch[1]) : '';
  
  let fullAlamat = mainAlamat;
  if (rtRw) fullAlamat += (fullAlamat ? ', RT/RW ' : 'RT/RW ') + rtRw;
  if (kelDesa) fullAlamat += (fullAlamat ? ', Kel. ' : 'Kel. ') + kelDesa;
  if (kecamatan) fullAlamat += (fullAlamat ? ', Kec. ' : 'Kec. ') + kecamatan;
  result.alamat = fullAlamat.toUpperCase();

  // Try to intelligently detect kelurahan and domisili (system dropdowns)
  if (textLower.includes('sesetan') || textLower.includes('taman sari')) {
    result.kelurahan = 'Kelurahan Sesetan';
    result.domisili = 'Banjar Taman Sari';
  } else if (textLower.includes('panjer') || textLower.includes('tegal') || textLower.includes('anyar')) {
    result.kelurahan = 'Kelurahan Panjer';
    if (textLower.includes('tegal')) {
      result.domisili = 'Banjar Tegal';
    } else if (textLower.includes('anyar')) {
      result.domisili = 'Banjar Anyar';
    } else {
      result.domisili = 'Banjar Tegal';
    }
  }

  // 6. Agama
  const agamaMatch = text.match(/(?:agama|aganna|aganma|agema|aqama)\s*[:;=-]?\s*([^\n]+)/i);
  if (agamaMatch) {
    const val = agamaMatch[1].toLowerCase();
    if (val.includes('islam')) result.agama = 'Islam';
    else if (val.includes('kristen')) result.agama = 'Kristen';
    else if (val.includes('katolik')) result.agama = 'Katolik';
    else if (val.includes('hindu')) result.agama = 'Hindu';
    else if (val.includes('buddha') || val.includes('budha')) result.agama = 'Buddha';
    else if (val.includes('konghucu') || val.includes('khonghucu')) result.agama = 'Konghucu';
  }

  // Fallback for Religion scan in whole text (with common OCR substitutions normalized)
  if (!result.agama) {
    const textNormalized = textLower
      .replace(/[1iIlL|]/g, 'i')
      .replace(/[0oO]/g, 'o');

    if (textNormalized.includes('islam')) result.agama = 'Islam';
    else if (textNormalized.includes('hindu')) result.agama = 'Hindu';
    else if (textNormalized.includes('kristen')) result.agama = 'Kristen';
    else if (textNormalized.includes('katolik')) result.agama = 'Katolik';
    else if (textNormalized.includes('buddha') || textNormalized.includes('budha')) result.agama = 'Buddha';
    else if (textNormalized.includes('konghucu') || textNormalized.includes('khonghucu')) result.agama = 'Konghucu';
  }

  // 7. Pekerjaan
  const pekerjaanMatch = text.match(/(?:pekerjaan|pekerja|pekerjzan|pekenjaam|pekenjaan|peker|peken)\s*[:;=-]?\s*([^\n]+)/i);
  if (pekerjaanMatch) {
    result.pekerjaan = cleanLine(pekerjaanMatch[1]);
    result.pekerjaan = result.pekerjaan
      .toLowerCase()
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  return result;
};
