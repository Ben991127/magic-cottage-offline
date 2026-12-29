"""Check DEX, ZIP integrity, alignment and the standalone asset manifest."""
import sys
from pathlib import Path
from struct import unpack
from zipfile import ZipFile, ZIP_STORED

if not __debug__:
    raise RuntimeError("Run checks without Python optimization")
assets = Path('app')
names = Path('assets.txt').read_text(encoding='utf-8').splitlines()
dex = Path('build/android/dex/classes.dex')

with ZipFile(sys.argv[1]) as apk:
    assert apk.testzip() is None
    for entry in apk.infolist():
        apk.fp.seek(entry.header_offset)
        sig, _, flags, method, _, _, crc, size, raw_size, name, extra = unpack('<4s5H3I2H', apk.fp.read(30))
        assert sig == b'PK\x03\x04' and flags == entry.flag_bits and method == entry.compress_type
        assert apk.fp.read(name).decode() == entry.filename and '\\' not in entry.filename
        data_offset = apk.fp.tell() + extra
        if flags & 8:
            apk.fp.seek(data_offset + entry.compress_size)
            crc, = unpack('<I', apk.fp.read(4))
            if crc == 0x08074b50:
                crc, = unpack('<I', apk.fp.read(4))
            size, raw_size = unpack('<II', apk.fp.read(8))
        assert (crc, size, raw_size) == (entry.CRC, entry.compress_size, entry.file_size), entry.filename
        if entry.filename in ('classes.dex', 'resources.arsc'):
            assert method == ZIP_STORED and data_offset % 4 == 0, entry.filename
    code = apk.read('classes.dex')
    assert code == dex.read_bytes()
    assert b'Lstudio/magiccottage/offline/MainActivity;' in code
    assert b'CottageBackup' in code and b'onShowFileChooser' in code
    assert len(apk.namelist()) == len(set(apk.namelist()))
    assert 'index.html' in names and len(names) == len(set(names))
    assert {f for f in apk.namelist() if f.startswith('assets/')} == {'assets/' + n for n in names}
    for name in names:
        assert apk.read('assets/' + name) == (assets / name).read_bytes(), name
    print('PASS DEX, ZIP headers, alignment and bundled assets')
