//! Minimal Mach-O reader/writer — just enough to turn an iOS arm64 binary
//! into one that macOS will load as a Mac Catalyst binary.
//!
//! What it does (same idea as PlayCover's `Macho.swift`):
//!   1. Fat/universal binary  -> keep only the arm64 slice.
//!   2. LC_VERSION_MIN_* / LC_BUILD_VERSION -> one LC_BUILD_VERSION with
//!      platform = MACCATALYST (6).
//!   3. `@rpath/libswiftUIKit.dylib` -> `/System/iOSSupport/usr/lib/swift/libswiftUIKit.dylib`
//!      (old apps that bundle their own Swift runtime).
//!   4. Optionally add an extra LC_LOAD_(WEAK_)DYLIB (e.g. a key-mapping dylib).
//!
//! Load commands are rebuilt in the header padding that the linker leaves
//! between the end of the load commands and the first section. If there is not
//! enough padding we refuse instead of corrupting the binary.

use std::fmt;

// ---- magic numbers -------------------------------------------------------
pub const MH_MAGIC_64: u32 = 0xfeed_facf;
pub const MH_MAGIC: u32 = 0xfeed_face;
pub const FAT_MAGIC: u32 = 0xcafe_babe;
pub const FAT_MAGIC_64: u32 = 0xcafe_babf;

pub const CPU_TYPE_ARM64: u32 = 0x0100_000c;
const CPU_SUBTYPE_MASK: u32 = 0x00ff_ffff;
const CPU_SUBTYPE_ARM64E: u32 = 2;

// ---- load commands -------------------------------------------------------
pub const LC_SEGMENT_64: u32 = 0x19;
pub const LC_LOAD_DYLIB: u32 = 0x0c;
pub const LC_ID_DYLIB: u32 = 0x0d;
pub const LC_LAZY_LOAD_DYLIB: u32 = 0x20;
pub const LC_LOAD_WEAK_DYLIB: u32 = 0x8000_0018;
pub const LC_REEXPORT_DYLIB: u32 = 0x8000_001f;
pub const LC_LOAD_UPWARD_DYLIB: u32 = 0x8000_0023;
pub const LC_VERSION_MIN_MACOSX: u32 = 0x24;
pub const LC_VERSION_MIN_IPHONEOS: u32 = 0x25;
pub const LC_ENCRYPTION_INFO_64: u32 = 0x2c;
pub const LC_VERSION_MIN_TVOS: u32 = 0x2f;
pub const LC_VERSION_MIN_WATCHOS: u32 = 0x30;
pub const LC_BUILD_VERSION: u32 = 0x32;

// ---- platforms -----------------------------------------------------------
pub const PLATFORM_MACOS: u32 = 1;
pub const PLATFORM_IOS: u32 = 2;
pub const PLATFORM_MACCATALYST: u32 = 6;

/// Versions PlayCover writes into the new LC_BUILD_VERSION (minos 11.0, sdk 14.0).
pub const CATALYST_MINOS: u32 = 0x000b_0000;
pub const CATALYST_SDK: u32 = 0x000e_0000;

pub const SWIFT_UIKIT_RPATH: &str = "@rpath/libswiftUIKit.dylib";
pub const SWIFT_UIKIT_SYSTEM: &str = "/System/iOSSupport/usr/lib/swift/libswiftUIKit.dylib";

const HEADER_SIZE: usize = 32; // sizeof(mach_header_64)

// ---- errors --------------------------------------------------------------
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MachError {
    NotMachO,
    Only32Bit,
    NoArm64Slice,
    NotArm64,
    Corrupt(&'static str),
    NoHeaderSpace { needed: usize, available: usize },
}

impl fmt::Display for MachError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            MachError::NotMachO => write!(f, "not a Mach-O file"),
            MachError::Only32Bit => write!(f, "32-bit binary (armv7) — Apple Silicon can't run it"),
            MachError::NoArm64Slice => write!(f, "universal binary has no arm64 slice"),
            MachError::NotArm64 => write!(f, "binary is not arm64"),
            MachError::Corrupt(why) => write!(f, "corrupt Mach-O: {why}"),
            MachError::NoHeaderSpace { needed, available } => write!(
                f,
                "not enough header padding to rewrite load commands (need {needed} bytes, have {available})"
            ),
        }
    }
}
impl std::error::Error for MachError {}

type R<T> = Result<T, MachError>;

// ---- small byte helpers --------------------------------------------------
fn le32(d: &[u8], off: usize) -> R<u32> {
    d.get(off..off + 4)
        .map(|b| u32::from_le_bytes(b.try_into().unwrap()))
        .ok_or(MachError::Corrupt("read past end of file"))
}
fn be32(d: &[u8], off: usize) -> R<u32> {
    d.get(off..off + 4)
        .map(|b| u32::from_be_bytes(b.try_into().unwrap()))
        .ok_or(MachError::Corrupt("read past end of file"))
}
fn le64(d: &[u8], off: usize) -> R<u64> {
    d.get(off..off + 8)
        .map(|b| u64::from_le_bytes(b.try_into().unwrap()))
        .ok_or(MachError::Corrupt("read past end of file"))
}
fn be64(d: &[u8], off: usize) -> R<u64> {
    d.get(off..off + 8)
        .map(|b| u64::from_be_bytes(b.try_into().unwrap()))
        .ok_or(MachError::Corrupt("read past end of file"))
}
fn put32(d: &mut [u8], off: usize, v: u32) {
    d[off..off + 4].copy_from_slice(&v.to_le_bytes());
}

// ---- file classification -------------------------------------------------
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    Thin64,
    Thin32,
    Fat,
    Other,
}

/// Cheap check on the first bytes of a file.
pub fn classify(head: &[u8]) -> Kind {
    if head.len() < 4 {
        return Kind::Other;
    }
    let le = u32::from_le_bytes(head[0..4].try_into().unwrap());
    let be = u32::from_be_bytes(head[0..4].try_into().unwrap());
    if le == MH_MAGIC_64 {
        Kind::Thin64
    } else if le == MH_MAGIC {
        Kind::Thin32
    } else if be == FAT_MAGIC || be == FAT_MAGIC_64 {
        // Java .class files share 0xcafebabe; they have a big "nfat_arch"
        // (the class version), real fat files have only a handful of slices.
        match be32(head, 4) {
            Ok(n) if n > 0 && n < 20 => Kind::Fat,
            _ => Kind::Other,
        }
    } else {
        Kind::Other
    }
}

/// Return a thin arm64 image. Fat files are reduced to their arm64 slice
/// (plain arm64 preferred over arm64e).
pub fn thin_arm64(data: &[u8]) -> R<Vec<u8>> {
    match classify(data) {
        Kind::Thin64 => {
            if le32(data, 4)? != CPU_TYPE_ARM64 {
                return Err(MachError::NotArm64);
            }
            Ok(data.to_vec())
        }
        Kind::Thin32 => Err(MachError::Only32Bit),
        Kind::Other => Err(MachError::NotMachO),
        Kind::Fat => {
            let is64 = be32(data, 0)? == FAT_MAGIC_64;
            let n = be32(data, 4)? as usize;
            let entry = if is64 { 32 } else { 20 };
            let mut best: Option<(usize, usize, bool)> = None; // (offset, size, is_arm64e)
            for i in 0..n {
                let e = 8 + i * entry;
                let cpu = be32(data, e)?;
                let sub = be32(data, e + 4)? & CPU_SUBTYPE_MASK;
                let (off, size) = if is64 {
                    (be64(data, e + 8)? as usize, be64(data, e + 16)? as usize)
                } else {
                    (be32(data, e + 8)? as usize, be32(data, e + 12)? as usize)
                };
                if cpu != CPU_TYPE_ARM64 {
                    continue;
                }
                let is_e = sub == CPU_SUBTYPE_ARM64E;
                if best.is_none() || (best.unwrap().2 && !is_e) {
                    best = Some((off, size, is_e));
                }
            }
            let (off, size, _) = best.ok_or(MachError::NoArm64Slice)?;
            let slice = data
                .get(off..off.checked_add(size).ok_or(MachError::Corrupt("slice overflow"))?)
                .ok_or(MachError::Corrupt("fat slice outside file"))?;
            if classify(slice) != Kind::Thin64 {
                return Err(MachError::Corrupt("fat slice is not a 64-bit Mach-O"));
            }
            Ok(slice.to_vec())
        }
    }
}

// ---- the thin 64-bit image ------------------------------------------------
#[derive(Debug, Clone, Copy)]
pub struct Cmd {
    pub offset: usize,
    pub cmd: u32,
    pub size: usize,
}

pub struct MachO {
    pub data: Vec<u8>,
}

#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct PatchReport {
    pub stripped_fat: bool,
    pub platform_before: Option<u32>,
    pub converted_platform: bool,
    pub rewrote_swift_uikit: bool,
    pub injected: Vec<String>,
}

impl PatchReport {
    pub fn changed(&self) -> bool {
        self.stripped_fat
            || self.converted_platform
            || self.rewrote_swift_uikit
            || !self.injected.is_empty()
    }
}

impl MachO {
    /// Parse a thin (or fat — it is thinned) arm64 Mach-O.
    pub fn parse(data: &[u8]) -> R<Self> {
        let data = thin_arm64(data)?;
        let m = MachO { data };
        m.commands()?; // validate early
        Ok(m)
    }

    pub fn filetype(&self) -> u32 {
        le32(&self.data, 12).unwrap_or(0)
    }
    fn ncmds(&self) -> R<usize> {
        Ok(le32(&self.data, 16)? as usize)
    }
    fn sizeofcmds(&self) -> R<usize> {
        Ok(le32(&self.data, 20)? as usize)
    }

    pub fn commands(&self) -> R<Vec<Cmd>> {
        let n = self.ncmds()?;
        let total = self.sizeofcmds()?;
        if HEADER_SIZE + total > self.data.len() {
            return Err(MachError::Corrupt("load commands larger than file"));
        }
        let mut out = Vec::with_capacity(n);
        let mut off = HEADER_SIZE;
        for _ in 0..n {
            let cmd = le32(&self.data, off)?;
            let size = le32(&self.data, off + 4)? as usize;
            if size < 8 || off + size > HEADER_SIZE + total {
                return Err(MachError::Corrupt("bad load command size"));
            }
            out.push(Cmd { offset: off, cmd, size });
            off += size;
        }
        Ok(out)
    }

    fn cmd_bytes(&self, c: &Cmd) -> &[u8] {
        &self.data[c.offset..c.offset + c.size]
    }

    /// First file offset used by section/segment data — load commands must end before it.
    pub fn commands_limit(&self) -> R<usize> {
        let mut limit = self.data.len();
        for c in self.commands()? {
            if c.cmd != LC_SEGMENT_64 {
                continue;
            }
            let b = self.cmd_bytes(&c);
            let fileoff = le64(b, 40)? as usize;
            let filesize = le64(b, 48)? as usize;
            let nsects = le32(b, 64)? as usize;
            if fileoff > 0 && filesize > 0 {
                limit = limit.min(fileoff);
            }
            for s in 0..nsects {
                let so = 72 + s * 80;
                let offset = le32(b, so + 48)? as usize;
                let flags = le32(b, so + 64)?;
                let ty = flags & 0xff;
                let zerofill = ty == 0x1 || ty == 0xc || ty == 0x12;
                if offset > 0 && !zerofill {
                    limit = limit.min(offset);
                }
            }
        }
        Ok(limit)
    }

    /// Bytes free between the end of the load commands and the first data.
    pub fn header_padding(&self) -> R<usize> {
        let end = HEADER_SIZE + self.sizeofcmds()?;
        Ok(self.commands_limit()?.saturating_sub(end))
    }

    /// Platform from LC_BUILD_VERSION, or inferred from LC_VERSION_MIN_*.
    pub fn platform(&self) -> R<Option<u32>> {
        for c in self.commands()? {
            match c.cmd {
                LC_BUILD_VERSION => return Ok(Some(le32(self.cmd_bytes(&c), 8)?)),
                LC_VERSION_MIN_IPHONEOS => return Ok(Some(PLATFORM_IOS)),
                LC_VERSION_MIN_MACOSX => return Ok(Some(PLATFORM_MACOS)),
                LC_VERSION_MIN_TVOS => return Ok(Some(3)),
                LC_VERSION_MIN_WATCHOS => return Ok(Some(4)),
                _ => {}
            }
        }
        Ok(None)
    }

    /// FairPlay-encrypted App Store binaries have cryptid != 0 and can't run.
    pub fn is_encrypted(&self) -> R<bool> {
        for c in self.commands()? {
            if c.cmd == LC_ENCRYPTION_INFO_64 {
                return Ok(le32(self.cmd_bytes(&c), 16)? != 0);
            }
        }
        Ok(false)
    }

    /// Names of all linked dylibs.
    pub fn dylibs(&self) -> R<Vec<(u32, String)>> {
        let mut v = vec![];
        for c in self.commands()? {
            if is_dylib_cmd(c.cmd) {
                v.push((c.cmd, dylib_name(self.cmd_bytes(&c))?));
            }
        }
        Ok(v)
    }

    /// Replace all load commands. Fails if the new commands don't fit in the
    /// header padding or if the bytes we'd grow into aren't zero.
    fn write_commands(&mut self, cmds: &[Vec<u8>]) -> R<()> {
        let old_end = HEADER_SIZE + self.sizeofcmds()?;
        let new_size: usize = cmds.iter().map(|c| c.len()).sum();
        let new_end = HEADER_SIZE + new_size;
        let limit = self.commands_limit()?;
        if new_end > limit {
            return Err(MachError::NoHeaderSpace {
                needed: new_size,
                available: limit - HEADER_SIZE,
            });
        }
        if new_end > old_end && self.data[old_end..new_end].iter().any(|&b| b != 0) {
            return Err(MachError::NoHeaderSpace {
                needed: new_end - old_end,
                available: 0,
            });
        }
        let mut off = HEADER_SIZE;
        for c in cmds {
            self.data[off..off + c.len()].copy_from_slice(c);
            off += c.len();
        }
        for b in &mut self.data[new_end..old_end.max(new_end)] {
            *b = 0;
        }
        put32(&mut self.data, 16, cmds.len() as u32);
        put32(&mut self.data, 20, new_size as u32);
        Ok(())
    }

    /// Apply all PlayCover-style fixes. `inject` = extra dylib install names to add.
    pub fn patch(&mut self, inject: &[String], weak: bool) -> R<PatchReport> {
        let mut rep = PatchReport {
            platform_before: self.platform()?,
            ..Default::default()
        };
        let mut cmds: Vec<Vec<u8>> = vec![];
        let mut existing: Vec<String> = vec![];
        let mut had_catalyst = false;

        for c in self.commands()? {
            let bytes = self.cmd_bytes(&c).to_vec();
            match c.cmd {
                LC_BUILD_VERSION if le32(&bytes, 8)? == PLATFORM_MACCATALYST => {
                    had_catalyst = true;
                    cmds.push(bytes);
                }
                LC_BUILD_VERSION
                | LC_VERSION_MIN_IPHONEOS
                | LC_VERSION_MIN_MACOSX
                | LC_VERSION_MIN_TVOS
                | LC_VERSION_MIN_WATCHOS => {
                    rep.converted_platform = true; // dropped, re-added below
                }
                cmd if is_dylib_cmd(cmd) => {
                    let name = dylib_name(&bytes)?;
                    if name == SWIFT_UIKIT_RPATH {
                        cmds.push(dylib_cmd(cmd, SWIFT_UIKIT_SYSTEM, &bytes));
                        rep.rewrote_swift_uikit = true;
                        existing.push(SWIFT_UIKIT_SYSTEM.to_string());
                    } else {
                        existing.push(name);
                        cmds.push(bytes);
                    }
                }
                _ => cmds.push(bytes),
            }
        }
        if !had_catalyst {
            cmds.push(build_version_cmd(PLATFORM_MACCATALYST, CATALYST_MINOS, CATALYST_SDK));
            rep.converted_platform = true;
        }
        for name in inject {
            if !existing.iter().any(|e| e == name) {
                let ty = if weak { LC_LOAD_WEAK_DYLIB } else { LC_LOAD_DYLIB };
                cmds.push(new_dylib_cmd(ty, name));
                rep.injected.push(name.clone());
            }
        }
        if rep.converted_platform || rep.rewrote_swift_uikit || !rep.injected.is_empty() {
            self.write_commands(&cmds)?;
        }
        Ok(rep)
    }
}

fn is_dylib_cmd(cmd: u32) -> bool {
    matches!(
        cmd,
        LC_LOAD_DYLIB
            | LC_LOAD_WEAK_DYLIB
            | LC_REEXPORT_DYLIB
            | LC_LAZY_LOAD_DYLIB
            | LC_LOAD_UPWARD_DYLIB
            | LC_ID_DYLIB
    )
}

fn dylib_name(cmd: &[u8]) -> R<String> {
    let off = le32(cmd, 8)? as usize;
    let raw = cmd.get(off..).ok_or(MachError::Corrupt("dylib name offset"))?;
    let end = raw.iter().position(|&b| b == 0).unwrap_or(raw.len());
    Ok(String::from_utf8_lossy(&raw[..end]).into_owned())
}

fn pad8(n: usize) -> usize {
    (n + 7) & !7
}

/// dylib_command with a new name, keeping timestamp/versions from `orig`.
fn dylib_cmd(cmd: u32, name: &str, orig: &[u8]) -> Vec<u8> {
    let mut v = new_dylib_cmd(cmd, name);
    v[12..24].copy_from_slice(&orig[12..24]);
    v
}

fn new_dylib_cmd(cmd: u32, name: &str) -> Vec<u8> {
    let size = pad8(24 + name.len() + 1);
    let mut v = vec![0u8; size];
    put32(&mut v, 0, cmd);
    put32(&mut v, 4, size as u32);
    put32(&mut v, 8, 24); // name offset
    put32(&mut v, 12, 2); // timestamp
    put32(&mut v, 16, 0x0001_0000); // current_version 1.0.0
    put32(&mut v, 20, 0x0001_0000); // compatibility_version 1.0.0
    v[24..24 + name.len()].copy_from_slice(name.as_bytes());
    v
}

fn build_version_cmd(platform: u32, minos: u32, sdk: u32) -> Vec<u8> {
    let mut v = vec![0u8; 24];
    put32(&mut v, 0, LC_BUILD_VERSION);
    put32(&mut v, 4, 24);
    put32(&mut v, 8, platform);
    put32(&mut v, 12, minos);
    put32(&mut v, 16, sdk);
    put32(&mut v, 20, 0); // ntools
    v
}

pub fn platform_name(p: Option<u32>) -> &'static str {
    match p {
        Some(1) => "macOS",
        Some(2) => "iOS",
        Some(3) => "tvOS",
        Some(4) => "watchOS",
        Some(6) => "Mac Catalyst",
        Some(7) => "iOS Simulator",
        Some(_) => "other",
        None => "none",
    }
}

// ---- tests ---------------------------------------------------------------
#[cfg(test)]
mod tests {
    use super::*;

    /// Build a tiny fake iOS executable: __TEXT with one section at 0x1000,
    /// LC_VERSION_MIN_IPHONEOS, encryption info, and a libswiftUIKit link.
    fn fake_ios(cryptid: u32) -> Vec<u8> {
        let mut cmds: Vec<Vec<u8>> = vec![];
        // LC_SEGMENT_64 __TEXT with 1 section
        let mut seg = vec![0u8; 72 + 80];
        put32(&mut seg, 0, LC_SEGMENT_64);
        put32(&mut seg, 4, (72 + 80) as u32);
        seg[8..14].copy_from_slice(b"__TEXT");
        seg[48..56].copy_from_slice(&0x2000u64.to_le_bytes()); // filesize
        put32(&mut seg, 64, 1); // nsects
        seg[72..78].copy_from_slice(b"__text");
        put32(&mut seg, 72 + 48, 0x1000); // section offset
        cmds.push(seg);
        // LC_VERSION_MIN_IPHONEOS
        let mut vm = vec![0u8; 16];
        put32(&mut vm, 0, LC_VERSION_MIN_IPHONEOS);
        put32(&mut vm, 4, 16);
        put32(&mut vm, 8, 0x000c_0000);
        cmds.push(vm);
        // LC_ENCRYPTION_INFO_64
        let mut enc = vec![0u8; 24];
        put32(&mut enc, 0, LC_ENCRYPTION_INFO_64);
        put32(&mut enc, 4, 24);
        put32(&mut enc, 16, cryptid);
        cmds.push(enc);
        cmds.push(new_dylib_cmd(LC_LOAD_DYLIB, SWIFT_UIKIT_RPATH));
        cmds.push(new_dylib_cmd(LC_LOAD_DYLIB, "/usr/lib/libSystem.B.dylib"));

        let mut d = vec![0u8; 0x2000];
        put32(&mut d, 0, MH_MAGIC_64);
        put32(&mut d, 4, CPU_TYPE_ARM64);
        put32(&mut d, 12, 2); // MH_EXECUTE
        put32(&mut d, 16, cmds.len() as u32);
        put32(&mut d, 20, cmds.iter().map(|c| c.len()).sum::<usize>() as u32);
        let mut off = 32;
        for c in &cmds {
            d[off..off + c.len()].copy_from_slice(c);
            off += c.len();
        }
        d[0x1000..0x1004].copy_from_slice(&[0xde, 0xad, 0xbe, 0xef]);
        d
    }

    fn fat(slices: &[(u32, u32, &[u8])]) -> Vec<u8> {
        let mut out = vec![];
        out.extend(FAT_MAGIC.to_be_bytes());
        out.extend((slices.len() as u32).to_be_bytes());
        let mut off = 0x4000u32;
        let mut body = vec![];
        for (cpu, sub, s) in slices {
            out.extend(cpu.to_be_bytes());
            out.extend(sub.to_be_bytes());
            out.extend(off.to_be_bytes());
            out.extend((s.len() as u32).to_be_bytes());
            out.extend(14u32.to_be_bytes());
            body.push((off, *s));
            off += s.len() as u32;
        }
        out.resize(0x4000, 0);
        for (_, s) in body {
            out.extend_from_slice(s);
        }
        out
    }

    #[test]
    fn converts_ios_to_catalyst() {
        let mut m = MachO::parse(&fake_ios(0)).unwrap();
        assert_eq!(m.platform().unwrap(), Some(PLATFORM_IOS));
        let rep = m.patch(&[], true).unwrap();
        assert!(rep.converted_platform && rep.rewrote_swift_uikit);
        assert_eq!(m.platform().unwrap(), Some(PLATFORM_MACCATALYST));
        let libs: Vec<String> = m.dylibs().unwrap().into_iter().map(|d| d.1).collect();
        assert!(libs.contains(&SWIFT_UIKIT_SYSTEM.to_string()));
        assert!(!libs.contains(&SWIFT_UIKIT_RPATH.to_string()));
        // section data untouched
        assert_eq!(&m.data[0x1000..0x1004], &[0xde, 0xad, 0xbe, 0xef]);
        // second run is a no-op
        let rep2 = m.patch(&[], true).unwrap();
        assert!(!rep2.changed());
    }

    #[test]
    fn detects_encryption() {
        assert!(MachO::parse(&fake_ios(1)).unwrap().is_encrypted().unwrap());
        assert!(!MachO::parse(&fake_ios(0)).unwrap().is_encrypted().unwrap());
    }

    #[test]
    fn injects_dylib_once() {
        let mut m = MachO::parse(&fake_ios(0)).unwrap();
        let name = "@executable_path/Frameworks/Keys.dylib".to_string();
        let rep = m.patch(&[name.clone()], true).unwrap();
        assert_eq!(rep.injected, vec![name.clone()]);
        let rep2 = m.patch(&[name.clone()], true).unwrap();
        assert!(rep2.injected.is_empty());
        assert!(m
            .dylibs()
            .unwrap()
            .iter()
            .any(|(c, n)| *c == LC_LOAD_WEAK_DYLIB && *n == name));
    }

    #[test]
    fn refuses_when_no_room() {
        let mut m = MachO::parse(&fake_ios(0)).unwrap();
        let huge = "x".repeat(5000);
        assert!(matches!(
            m.patch(&[huge], true),
            Err(MachError::NoHeaderSpace { .. })
        ));
    }

    #[test]
    fn thins_fat_prefers_plain_arm64() {
        let a = fake_ios(0);
        let mut e = fake_ios(0);
        e[0x1000] = 0x11; // mark the arm64e slice
        let x86 = vec![0u8; 64];
        let f = fat(&[(0x0100_0007, 3, &x86), (CPU_TYPE_ARM64, 2, &e), (CPU_TYPE_ARM64, 0, &a)]);
        assert_eq!(classify(&f), Kind::Fat);
        let thin = thin_arm64(&f).unwrap();
        assert_eq!(thin, a);
        let only_x86 = fat(&[(0x0100_0007, 3, &x86)]);
        assert_eq!(thin_arm64(&only_x86), Err(MachError::NoArm64Slice));
    }

    #[test]
    fn rejects_garbage() {
        assert_eq!(classify(b"PK\x03\x04"), Kind::Other);
        assert!(MachO::parse(b"hello world").is_err());
        let mut bad = fake_ios(0);
        put32(&mut bad, 20, 0xffff_fff0); // sizeofcmds too big
        assert!(MachO::parse(&bad).is_err());
    }
}
