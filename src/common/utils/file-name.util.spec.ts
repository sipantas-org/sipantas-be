import {
  buildUniqueFileName,
  sanitizeKebabPath,
  toKebabCase,
} from './file-name.util.js';

describe('file-name.util', () => {
  describe('toKebabCase', () => {
    it('mengubah spasi, underscore, dan camelCase menjadi kebab-case', () => {
      expect(toKebabCase('Foto Kerusakan Rumah')).toBe('foto-kerusakan-rumah');
      expect(toKebabCase('pondasi_SloofUtama')).toBe('pondasi-sloof-utama');
    });

    it('menghapus karakter spesial dan tanda hubung di awal/akhir', () => {
      expect(toKebabCase('  --Foto@Rumah#1!--  ')).toBe('foto-rumah1');
    });

    it('mengembalikan string kosong bila tidak ada karakter alfanumerik', () => {
      expect(toKebabCase('!@#$%')).toBe('');
    });
  });

  describe('sanitizeKebabPath', () => {
    it('menormalkan setiap segmen path (slash dan backslash) serta membuang segmen kosong', () => {
      expect(sanitizeKebabPath('/Survei Lapangan\\Pondasi_Sloof//')).toBe(
        'survei-lapangan/pondasi-sloof',
      );
    });

    it('mengembalikan string kosong jika seluruh segmen tidak valid', () => {
      expect(sanitizeKebabPath('///...///')).toBe('');
    });
  });

  describe('buildUniqueFileName', () => {
    beforeEach(() => {
      vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
      vi.spyOn(Math, 'random').mockReturnValue(0.123456789);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('membuat nama file unik dari originalName dan mempertahankan ekstensi', () => {
      const result = buildUniqueFileName('Foto Kerusakan.jpg');
      expect(result).toBe('foto-kerusakan-1700000000000-123456789.jpg');
    });

    it('memakai customName tanpa ekstensi bawaan bila diberikan', () => {
      const result = buildUniqueFileName('raw.png', 'Bukti Rumah.jpeg');
      expect(result).toBe('bukti-rumah-1700000000000-123456789.png');
    });

    it('memakai fallback "file" bila nama hasil sanitasi kosong', () => {
      const result = buildUniqueFileName('@@@.pdf');
      expect(result).toBe('file-1700000000000-123456789.pdf');
    });

    it('menangani originalName tanpa ekstensi', () => {
      const result = buildUniqueFileName('dokumen');
      expect(result).toBe('dokumen-1700000000000-123456789');
    });
  });
});
