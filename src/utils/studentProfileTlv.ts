import { StudentCardProfile } from '../types';

function encodeUtf8(str: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i += 1) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f),
        );
        i += 1;
      }
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return bytes;
}

function decodeUtf8(bytes: Uint8Array): string {
  let result = '';
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if ((b1 & 0x80) === 0) {
      result += String.fromCharCode(b1);
    } else if ((b1 & 0xe0) === 0xc0) {
      const b2 = bytes[i++] & 0x3f;
      result += String.fromCharCode(((b1 & 0x1f) << 6) | b2);
    } else if ((b1 & 0xf0) === 0xe0) {
      const b2 = bytes[i++] & 0x3f;
      const b3 = bytes[i++] & 0x3f;
      result += String.fromCharCode(((b1 & 0x0f) << 12) | (b2 << 6) | b3);
    } else {
      const b2 = bytes[i++] & 0x3f;
      const b3 = bytes[i++] & 0x3f;
      const b4 = bytes[i++] & 0x3f;
      const code =
        (((b1 & 0x07) << 18) | (b2 << 12) | (b3 << 6) | b4) - 0x10000;
      result += String.fromCharCode(
        0xd800 + (code >> 10),
        0xdc00 + (code & 0x3ff),
      );
    }
  }
  return result;
}

/**
 * Bộ đóng gói & tách bóc hồ sơ sinh viên theo chuẩn TLV của StudentCardApplet:
 *   Version(1B = 0x01) | [Tag(1B) | Len(1B) | UTF-8 Value(Len B)]*
 */
export class StudentProfileTlv {
  static readonly schemaVersion = 0x01;
  static readonly maxBytes = 1024;
  static readonly chunkSize = 200;

  static readonly tagStudentCode = 0x01;
  static readonly tagFullName = 0x02;
  static readonly tagEmail = 0x03;
  static readonly tagFaculty = 0x04;
  static readonly tagMajor = 0x05;
  static readonly tagClassName = 0x06;
  static readonly tagAcademicYear = 0x07;

  static encodeHex(profile: StudentCardProfile): string {
    const bytes: number[] = [StudentProfileTlv.schemaVersion];
    let fieldCount = 0;

    const writeField = (tag: number, value?: string) => {
      const trimmed = value?.trim();
      if (!trimmed) return;
      const encoded = encodeUtf8(trimmed);
      if (encoded.length > 255) {
        throw new Error(
          `Trường tag 0x${tag.toString(16)} vượt quá 255 bytes.`,
        );
      }
      bytes.push(tag, encoded.length, ...encoded);
      fieldCount += 1;
    };

    writeField(StudentProfileTlv.tagStudentCode, profile.studentCode);
    writeField(StudentProfileTlv.tagFullName, profile.fullName);
    writeField(StudentProfileTlv.tagEmail, profile.email);
    writeField(StudentProfileTlv.tagFaculty, profile.faculty);
    writeField(StudentProfileTlv.tagMajor, profile.major);
    writeField(StudentProfileTlv.tagClassName, profile.className);
    writeField(StudentProfileTlv.tagAcademicYear, profile.academicYear);

    if (fieldCount === 0) {
      throw new Error(
        'Cần ít nhất một trường thông tin sinh viên để đóng gói TLV.',
      );
    }

    if (bytes.length > StudentProfileTlv.maxBytes) {
      throw new Error(
        `Dữ liệu TLV dài ${bytes.length} bytes, vượt giới hạn ${StudentProfileTlv.maxBytes} bytes của thẻ.`,
      );
    }

    return bytes
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join('');
  }

  static decodeHex(tlvHex: string): StudentCardProfile {
    const normalized = tlvHex.replace(/\s+/g, '').toUpperCase();
    if (
      !normalized ||
      !/^[0-9A-F]+$/.test(normalized) ||
      normalized.length % 2 !== 0
    ) {
      throw new Error('Chuỗi TLV HEX không hợp lệ.');
    }

    const bytes = new Uint8Array(normalized.length / 2);
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = parseInt(normalized.slice(i * 2, i * 2 + 2), 16);
    }

    if (bytes.length < 3) {
      throw new Error('Payload TLV quá ngắn.');
    }
    if (bytes[0] !== StudentProfileTlv.schemaVersion) {
      throw new Error(`Không hỗ trợ version TLV profile: ${bytes[0]}.`);
    }

    const profile: StudentCardProfile = {};
    let pos = 1;
    while (pos < bytes.length) {
      if (pos + 2 > bytes.length) {
        throw new Error('Header Tag/Length TLV bị cắt cụt.');
      }
      const tag = bytes[pos];
      const len = bytes[pos + 1];
      pos += 2;
      if (pos + len > bytes.length) {
        throw new Error(`Độ dài TLV (tag=${tag}) vượt quá payload.`);
      }
      const value = decodeUtf8(bytes.subarray(pos, pos + len));
      pos += len;

      switch (tag) {
        case StudentProfileTlv.tagStudentCode:
          profile.studentCode = value;
          break;
        case StudentProfileTlv.tagFullName:
          profile.fullName = value;
          break;
        case StudentProfileTlv.tagEmail:
          profile.email = value;
          break;
        case StudentProfileTlv.tagFaculty:
          profile.faculty = value;
          break;
        case StudentProfileTlv.tagMajor:
          profile.major = value;
          break;
        case StudentProfileTlv.tagClassName:
          profile.className = value;
          break;
        case StudentProfileTlv.tagAcademicYear:
          profile.academicYear = value;
          break;
      }
    }

    return profile;
  }

  static buildSetProfileApduChunksHex(
    profile: StudentCardProfile,
    size: number = StudentProfileTlv.chunkSize,
  ): string[] {
    if (size <= 0 || size > 255) {
      throw new Error('chunkSize phải nằm trong khoảng 1..255 bytes.');
    }
    const tlvHex = StudentProfileTlv.encodeHex(profile);
    const totalBytes = tlvHex.length / 2;
    const commands: string[] = [];

    for (let offset = 0; offset < totalBytes; offset += size) {
      const end = offset + size < totalBytes ? offset + size : totalBytes;
      const chunkHex = tlvHex.slice(offset * 2, end * 2);
      const chunkBytes = end - offset;
      const cla = end === totalBytes ? '80' : '90';
      const lcHex = chunkBytes.toString(16).padStart(2, '0').toUpperCase();
      commands.push(`${cla}400000${lcHex}${chunkHex}`);
    }

    return commands;
  }

  static buildSetProfileApduHex(profile: StudentCardProfile): string {
    const chunks = StudentProfileTlv.buildSetProfileApduChunksHex(profile);
    if (chunks.length > 1) {
      throw new Error(
        'Dữ liệu vượt quá 200 bytes; hãy dùng buildSetProfileApduChunksHex().',
      );
    }
    return chunks[0];
  }

  static buildGetProfileApduHex(
    offset = 0,
    size: number = StudentProfileTlv.chunkSize,
  ): string {
    if (offset < 0 || offset > 0xffff) {
      throw new Error('Offset đọc profile không hợp lệ.');
    }
    const p1 = ((offset >> 8) & 0xff)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
    const p2 = (offset & 0xff).toString(16).padStart(2, '0').toUpperCase();
    const le = size.toString(16).padStart(2, '0').toUpperCase();
    return `8041${p1}${p2}${le}`;
  }
}
