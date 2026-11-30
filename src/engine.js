/* ---------- Silksong save reader (no libraries) ----------
   A save is a .NET BinaryFormatter string: fixed 22-byte header, 7-bit length,
   base64 text, 0x0B. The base64 is AES-256-ECB/PKCS7 encrypted JSON. */
const SaveReader = (() => {
  const KEY = new TextEncoder().encode('UKu52ePUBwetZ9wNX88o54dnfKRu0T1l');
  const HEADER = [0, 1, 0, 0, 0, 255, 255, 255, 255, 1, 0, 0, 0, 0, 0, 0, 0, 6, 1, 0, 0, 0];

  // GF(2^8) tables, S-box and inverse S-box
  const exp = new Uint8Array(256), log = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    exp[i] = x; log[x] = i;
    x ^= (x << 1) ^ (x & 0x80 ? 0x11b : 0);
  }
  const mul = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
  const S = new Uint8Array(256), SI = new Uint8Array(256);
  const rotl = (x, n) => ((x << n) | (x >> (8 - n))) & 0xff;
  for (let a = 0; a < 256; a++) {
    const inv = a ? exp[(255 - log[a]) % 255] : 0;
    const s = inv ^ rotl(inv, 1) ^ rotl(inv, 2) ^ rotl(inv, 3) ^ rotl(inv, 4) ^ 0x63;
    S[a] = s; SI[s] = a;
  }
  const M9 = new Uint8Array(256), M11 = new Uint8Array(256), M13 = new Uint8Array(256), M14 = new Uint8Array(256);
  for (let a = 0; a < 256; a++) { M9[a] = mul(a, 9); M11[a] = mul(a, 11); M13[a] = mul(a, 13); M14[a] = mul(a, 14); }

  function expandKey(key) {               // AES-256: Nk = 8, 15 round keys
    const w = new Uint8Array(240);
    w.set(key);
    let rcon = 1;
    for (let i = 8; i < 60; i++) {
      let t0 = w[4 * i - 4], t1 = w[4 * i - 3], t2 = w[4 * i - 2], t3 = w[4 * i - 1];
      if (i % 8 === 0) {
        const t = t0;
        t0 = S[t1] ^ rcon; t1 = S[t2]; t2 = S[t3]; t3 = S[t];
        rcon = ((rcon << 1) ^ (rcon & 0x80 ? 0x1b : 0)) & 0xff;
      } else if (i % 8 === 4) {
        t0 = S[t0]; t1 = S[t1]; t2 = S[t2]; t3 = S[t3];
      }
      w[4 * i] = w[4 * i - 32] ^ t0; w[4 * i + 1] = w[4 * i - 31] ^ t1;
      w[4 * i + 2] = w[4 * i - 30] ^ t2; w[4 * i + 3] = w[4 * i - 29] ^ t3;
    }
    return w;
  }
  const W = expandKey(KEY);

  function decryptEcb(data) {
    if (data.length % 16) throw new Error('Encrypted data has the wrong length.');
    const out = new Uint8Array(data.length), s = new Uint8Array(16), t = new Uint8Array(16);
    for (let o = 0; o < data.length; o += 16) {
      for (let i = 0; i < 16; i++) s[i] = data[o + i] ^ W[224 + i];
      for (let r = 13; r >= 0; r--) {
        t.set(s);                                   // inverse shift rows + inverse sub bytes
        for (let c = 0; c < 4; c++)
          for (let row = 0; row < 4; row++)
            s[row + 4 * c] = SI[t[row + 4 * ((c - row + 4) & 3)]];
        for (let i = 0; i < 16; i++) s[i] ^= W[16 * r + i];
        if (r === 0) break;
        for (let c = 0; c < 16; c += 4) {           // inverse mix columns
          const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
          s[c] = M14[a0] ^ M11[a1] ^ M13[a2] ^ M9[a3];
          s[c + 1] = M9[a0] ^ M14[a1] ^ M11[a2] ^ M13[a3];
          s[c + 2] = M13[a0] ^ M9[a1] ^ M14[a2] ^ M11[a3];
          s[c + 3] = M11[a0] ^ M13[a1] ^ M9[a2] ^ M14[a3];
        }
      }
      out.set(s, o);
    }
    const pad = out[out.length - 1];
    if (pad < 1 || pad > 16) throw new Error('Could not decrypt the save (bad padding).');
    return out.subarray(0, out.length - pad);
  }

  function b64ToBytes(b64) {
    const bin = atob(b64.trim());
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }

  function parseDat(u) {
    for (let i = 0; i < HEADER.length; i++)
      if (u[i] !== HEADER[i]) throw new Error('This is not a Silksong save file (userN.dat).');
    let p = HEADER.length, len = 0, shift = 0, c;
    do { c = u[p++]; len += (c & 0x7f) * 2 ** shift; shift += 7; } while (c & 0x80);
    if (p + len + 1 !== u.length || u[u.length - 1] !== 0x0b)
      throw new Error('The save file looks incomplete. If the game was saving, try again in a moment.');
    let b64 = '';
    for (let i = p; i < p + len; i += 8192) b64 += String.fromCharCode.apply(null, u.subarray(i, Math.min(i + 8192, p + len)));
    const json = new TextDecoder('utf-8').decode(decryptEcb(b64ToBytes(b64)));
    return JSON.parse(json);
  }

  // Accepts userN.dat, a decrypted .json, or a restore-point file ({"data": "<base64 .dat>"}).
  function read(bytes) {
    const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u[0] === 0x7b) {                                  // '{'
      const obj = JSON.parse(new TextDecoder('utf-8').decode(u));
      if (obj.playerData) return obj;
      if (typeof obj.data === 'string') return parseDat(b64ToBytes(obj.data));
      throw new Error('This JSON file is not a Silksong save.');
    }
    return parseDat(u);
  }
  return { read };
})();
