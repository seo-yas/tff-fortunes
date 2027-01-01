// Writes The Freckled Fork's name and address into a PNG's own details, as EXIF, XMP and plain text, since apps read different ones.
// The same words go in every picture: nothing about the guest.
const WHO = 'The Freckled Fork';
const SITE = 'https://thefreckledfork.com/';
const TITLE = 'My 2027 in food';
const ABOUT = `${TITLE}, by ${WHO}. Pull your own year at https://fortunes.thefreckledfork.com/2027/`;
const RIGHTS = `Copyright 2027 ${WHO}, ${SITE}`;

const bytes = (s) => new TextEncoder().encode(s);
const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
};
const u32 = (n) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n);

function crc(data) {
  let c = ~0;
  for (const b of data) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; }
  return ~c >>> 0;
}
const chunk = (type, data) => { const body = join(bytes(type), data); return join(u32(data.length), body, u32(crc(body))); };
const text = (key, value) => chunk('tEXt', bytes(`${key}\0${value}`));

// A big-endian TIFF block with plain text tags, in number order as the format asks.
function exif(tags) {
  const u16 = (n) => Uint8Array.of(n >>> 8, n);
  let at = 8 + 2 + tags.length * 12 + 4;
  const entries = [], values = [];
  for (const [tag, value] of tags) {
    const v = bytes(`${value}\0`.padEnd(value.length + 1 + ((value.length + 1) % 2), '\0'));
    entries.push(u16(tag), u16(2), u32(value.length + 1), u32(at));
    values.push(v);
    at += v.length;
  }
  return join(bytes('MM'), u16(42), u32(8), u16(tags.length), ...entries, u32(0), ...values);
}

const XMP = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/" photoshop:Credit="${WHO}" photoshop:Source="${SITE}" xmpRights:Marked="True" xmpRights:WebStatement="${SITE}"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${TITLE}</rdf:li></rdf:Alt></dc:title><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${ABOUT}</rdf:li></rdf:Alt></dc:description><dc:creator><rdf:Seq><rdf:li>${WHO}</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${RIGHTS}</rdf:li></rdf:Alt></dc:rights><Iptc4xmpCore:CreatorContactInfo rdf:parseType="Resource"><Iptc4xmpCore:CiUrlWork>${SITE}</Iptc4xmpCore:CiUrlWork></Iptc4xmpCore:CreatorContactInfo></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="r"?>`;

const HEAD = 33; // a PNG's signature and its first chunk; details go right after
export const FILE_NAME = 'the-freckled-fork-my-2027-in-food.png';
export function stamp(png) {
  return new Blob([png.slice(0, HEAD),
    chunk('eXIf', exif([[0x010e, ABOUT], [0x013b, WHO], [0x8298, RIGHTS]])),
    chunk('iTXt', bytes(`XML:com.adobe.xmp\0\0\0\0\0${XMP}`)),
    text('Title', TITLE), text('Author', WHO), text('Description', ABOUT), text('Copyright', RIGHTS), text('Source', SITE),
    png.slice(HEAD)], { type: 'image/png' });
}
