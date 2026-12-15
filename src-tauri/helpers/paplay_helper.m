// Injected into converted apps by `paplay install` (copied to Frameworks/PaPlayHelper.dylib).
// Applies the per-app settings stored in the bundle's `paplay-settings.json` at launch:
//   { "windowWidth": number|null, "windowHeight": number|null,
//     "hideTitlebar": bool, "deviceModel": "default"|"iphone"|"ipad",
//     "orientation": "default"|"portrait"|"landscape",
//     "keymap": [{ "key": "w", "x": 0..1000, "y": 0..1000 }] }
// Every key is optional; a missing file, missing key or invalid JSON means the default. The default
// device reports an iPad with a 3x screen, so apps load their sharpest video and images.
#import <TargetConditionals.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <sys/utsname.h>
#import <sys/sysctl.h>
#import <string.h>
#import <errno.h>
#import <stdlib.h>
#import <mach-o/dyld.h>
#import <mach-o/getsect.h>
#import <mach/mach_time.h>
#import <objc/message.h>
#import <dlfcn.h>
#import <Security/Security.h>
#import <os/lock.h>
#import <unistd.h>
#import <stdio.h>

#if TARGET_OS_MACCATALYST
// Parsed settings. Plain statics so the dyld-interposed C functions below can read them
// without touching ObjC (they may run before our constructor, so every field defaults to "off").
static BOOL gHideTitlebar = NO;
static CGFloat gWinW = 0, gWinH = 0;
static int gOrient = 0;                  // 0 = leave as is, 1 = portrait (taller than wide), 2 = landscape
static int gDevice = 0;                  // 0 = none, 1 = iPhone, 2 = iPad: gives the window its shape
static const char *gMachine = NULL;      // spoofed hw.machine / utsname.machine, NULL = real one
static const char *gBoard = NULL;        // spoofed hw.model (board id), NULL = real one
static NSString *gModel = nil;           // spoofed -[UIDevice model]
static BOOL gDebug = NO;                 // PAPLAY_HELPER_DEBUG=1 logs what the helper did (NSLog)

#define PPLog(...) do { if (gDebug) NSLog(@"[PaPlayHelper] " __VA_ARGS__); } while (0)

// Settings ship inside the app bundle; try the resource lookup first, then the bundle root
// (Catalyst bundles keep resources under Contents/Resources, which pathForResource handles).
static NSDictionary *PPLoadSettings(void) {
    NSBundle *b = NSBundle.mainBundle;
    NSString *path = [b pathForResource:@"paplay-settings" ofType:@"json"];
    if (!path) path = [b.bundlePath stringByAppendingPathComponent:@"paplay-settings.json"];
    NSData *data = [NSData dataWithContentsOfFile:path];
    if (!data) return nil;
    id obj = [NSJSONSerialization JSONObjectWithData:data options:0 error:nil];
    return [obj isKindOfClass:NSDictionary.class] ? obj : nil;
}

static CGFloat PPNumber(id v) {
    return [v isKindOfClass:NSNumber.class] ? [v doubleValue] : 0;
}

// Title bar: hidden title and no toolbar, so content pinned near the top isn't cut off.
static void PPHideTitlebar(UIWindowScene *scene) {
    UITitlebar *titlebar = scene.titlebar;
    titlebar.titleVisibility = UITitlebarTitleVisibilityHidden;
    titlebar.toolbar = nil;
    PPLog(@"hid title bar of %@", scene);
}

// Screen points per UIKit point: Catalyst shows the iPad idiom at 77%. Not derived from the scene's
// systemFrame/bounds, which disagree while macOS is still restoring the previous window frame.
static CGFloat PPPointScale(void) {
    return UIDevice.currentDevice.userInterfaceIdiom == UIUserInterfaceIdiomMac ? 1 : 0.77;
}

// Shrinks `size` (UIKit points), keeping its shape, until the window fits the usable screen area.
static CGSize PPFitToScreen(UIWindowScene *scene, CGSize size) {
    CGFloat k = PPPointScale();
    // AppKit's screen (without menu bar and Dock) is only reachable through the runtime.
    id screen = [(id)NSClassFromString(@"NSScreen") valueForKey:@"mainScreen"];
    CGSize vis = [[screen valueForKey:@"visibleFrame"] CGRectValue].size;
    if (!(vis.width > 0 && vis.height > 0)) {
        CGSize full = scene.screen.bounds.size;
        vis = CGSizeMake(full.width * k - 80, full.height * k - 80);
    }
    if (!(vis.width > 0 && vis.height > 0)) return size;
    CGFloat f = MIN(1, MIN(vis.width / (size.width * k), vis.height / (size.height * k)));
    PPLog(@"fit %@: visible %@, k %.4f, f %.4f", NSStringFromCGSize(size), NSStringFromCGSize(vis), k, f);
    return CGSizeMake(MAX(1, floor(size.width * f)), MAX(1, floor(size.height * f)));
}

static void PPPinWindowSize(UISceneSizeRestrictions *restrictions, CGSize size) {
    CGSize maximum = restrictions.maximumSize;
    // Expand the current maximum first if the new minimum would fall outside it.
    if (maximum.width < size.width || maximum.height < size.height) {
        maximum = CGSizeMake(MAX(maximum.width, size.width), MAX(maximum.height, size.height));
        restrictions.maximumSize = maximum;
    }
    if (!CGSizeEqualToSize(restrictions.minimumSize, size)) restrictions.minimumSize = size;
    if (!CGSizeEqualToSize(maximum, size)) restrictions.maximumSize = size;
}

// Portrait/landscape lock the window to that shape; the app default stays resizable.
static BOOL PPUsesFixedSize(void) {
    return gOrient != 0;
}

static void PPUnlockSize(UISceneSizeRestrictions *r, CGSize size) {
    r.maximumSize = CGSizeMake(100000, 100000);
    r.minimumSize = CGSizeMake(MIN(size.width, 320), MIN(size.height, 240));
}

// Resizes the window without touching its limits: pinning them and relaxing afterwards leaves
// macOS holding the pinned size as the window's minimum. macOS can restore the previous window
// frame after the first request, so it is checked again during the first few seconds.
static void PPSetStartSize(UIWindowScene *scene, CGSize size) API_AVAILABLE(macCatalyst(16.0)) {
    for (int i = 0; i < 4; i++) {
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)((0.5 + i) * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            CGSize fitted = PPFitToScreen(scene, size);
            CGFloat k = PPPointScale();
            CGRect frame = scene.effectiveGeometry.systemFrame;
            CGSize wanted = CGSizeMake(fitted.width * k, fitted.height * k);
            if (fabs(frame.size.width - wanted.width) < 2 && fabs(frame.size.height - wanted.height) < 2) return;
            frame.size = wanted;
            [scene requestGeometryUpdateWithPreferences:[[UIWindowSceneGeometryPreferencesMac alloc] initWithSystemFrame:frame]
                                           errorHandler:^(NSError *error) { PPLog(@"start size: %@", error); }];
        });
    }
}

// Locked scenes recheck their constraints on connection, activation and key window. With the app
// default, a custom size or device preset only sets the starting size and the window stays resizable.
static void PPSizeWindow(UIWindowScene *scene) {
    UISceneSizeRestrictions *r = scene.sizeRestrictions;
    if (!r) return;
    BOOL lock = PPUsesFixedSize();
    CGSize size = CGSizeMake(gWinW, gWinH);
    BOOL preset = (size.width > 0 && size.height > 0) || gDevice;
    if (!(size.width > 0 && size.height > 0)) {
        if (gDevice) {
            // Same sizes as SIZE_PRESETS in AppSettingsDialog.tsx
            size = gDevice == 1 ? CGSizeMake(430, 932) : CGSizeMake(1024, 1366);
        } else {
            size = scene.coordinateSpace.bounds.size;
            // Early notifications can report an empty scene; wait for a later one.
            if (size.width < 100 || size.height < 100) return;
        }
    }
    if (gOrient) {
        CGFloat lo = MIN(size.width, size.height), hi = MAX(size.width, size.height);
        size = gOrient == 1 ? CGSizeMake(lo, hi) : CGSizeMake(hi, lo);
    }
    if (lock) {
        PPPinWindowSize(r, PPFitToScreen(scene, size));
        if (@available(macCatalyst 16.0, *)) {
            if (r.allowsFullScreen) r.allowsFullScreen = NO;
        }
        return;
    }

    static NSHashTable *sized;   // once per scene; weak so closed windows don't leak
    if (!sized) sized = [NSHashTable weakObjectsHashTable];
    if ([sized containsObject:scene]) return;
    [sized addObject:scene];
    PPUnlockSize(r, size);
    if (@available(macCatalyst 16.0, *)) {
        r.allowsFullScreen = YES;
        if (preset) PPSetStartSize(scene, size);
    } else if (preset) {
        PPPinWindowSize(r, PPFitToScreen(scene, size));
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.5 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
            PPUnlockSize(r, size);
        });
    }
}

static void PPApplyScene(UIScene *scene) {
    if (![scene isKindOfClass:UIWindowScene.class]) return;
    // Skip system scenes (the menu bar scene etc.); only the app's own windows are touched.
    if (![scene.session.role isEqualToString:UIWindowSceneSessionRoleApplication]) return;
    UIWindowScene *ws = (UIWindowScene *)scene;
    if (gHideTitlebar) PPHideTitlebar(ws);
    PPSizeWindow(ws);
}

// Device spoof: apps branch on the model string to pick phone vs tablet layouts.
//
// The idiom (-[UIDevice userInterfaceIdiom], UITraitCollection) is deliberately NOT spoofed:
// tested on a real converted app, answering "phone" makes its own layout code loop forever on the
// main thread, so the window never appears.
//
// Only calls that come from the app's own code (its executable and embedded frameworks) see the
// spoofed values. Calls coming from system images (UIKit, Foundation, Metal, ...) keep seeing
// the real device, so UIKit's own layout is never confused. The check has to be cheap: we
// record the __TEXT range of every non-system image (the app's executable and embedded
// frameworks); a caller is "system" when its return address falls in none of them. The table is
// rebuilt when the number of loaded images changes (a late dlopen).
typedef struct { uintptr_t lo, hi; } PPRange;
typedef struct { int count; uint32_t images; PPRange r[]; } PPTable;
static PPTable *volatile gTable = NULL;

static PPTable *PPBuildTable(void) {
    uint32_t n = _dyld_image_count();
    PPTable *t = malloc(sizeof(PPTable) + n * sizeof(PPRange));
    t->count = 0;
    t->images = n;
    for (uint32_t i = 0; i < n; i++) {
        const char *path = _dyld_get_image_name(i);
        if (!path || strncmp(path, "/System/", 8) == 0 || strncmp(path, "/usr/lib/", 9) == 0 ||
            strncmp(path, "/Library/Apple/", 15) == 0 || strncmp(path, "/usr/libexec/", 13) == 0) continue;
        const struct mach_header_64 *mh = (const struct mach_header_64 *)_dyld_get_image_header(i);
        unsigned long size = 0;
        uint8_t *text = mh ? getsegmentdata(mh, "__TEXT", &size) : NULL;   // address already includes the slide
        if (!text || !size) continue;
        t->r[t->count].lo = (uintptr_t)text;
        t->r[t->count].hi = (uintptr_t)text + size;
        t->count++;
    }
    gTable = t;                       // old tables are leaked on purpose: readers may still hold them
    return t;
}

static BOOL PPCallerIsSystem(void *ra) {
    PPTable *t = gTable;
    if (!t || t->images != _dyld_image_count()) t = PPBuildTable();
    uintptr_t a = (uintptr_t)ra;
    for (int i = 0; i < t->count; i++) if (a >= t->r[i].lo && a < t->r[i].hi) return NO;
    return YES;
}

static NSString *(*gOrigModel)(id, SEL);
static NSString *(*gOrigLocalizedModel)(id, SEL);
static NSString *pp_model(id self, SEL _cmd) {
    return PPCallerIsSystem(__builtin_return_address(0)) ? gOrigModel(self, _cmd) : gModel;
}
static NSString *pp_localizedModel(id self, SEL _cmd) {
    return PPCallerIsSystem(__builtin_return_address(0)) ? gOrigLocalizedModel(self, _cmd) : gModel;
}

static void PPSwizzle(Class cls, SEL sel, IMP imp, IMP *orig) {
    Method m = class_getInstanceMethod(cls, sel);
    if (!m) return;
    *orig = method_setImplementation(m, imp);
}

static CGFloat PPScale3(__unused id screen, __unused SEL sel) { return 3; }
static CGRect PPNativeBounds3(UIScreen *screen, __unused SEL sel) {
    CGSize s = screen.bounds.size;
    return CGRectMake(0, 0, s.width * 3, s.height * 3);
}
// UIKit renders at 3x and macOS scales the result down to the window.
static void PPSpoofScale(void) {
    method_setImplementation(class_getInstanceMethod(UIScreen.class, @selector(scale)), (IMP)PPScale3);
    method_setImplementation(class_getInstanceMethod(UIScreen.class, @selector(nativeScale)), (IMP)PPScale3);
    method_setImplementation(class_getInstanceMethod(UIScreen.class, @selector(nativeBounds)), (IMP)PPNativeBounds3);
}

static void PPSpoofDevice(NSString *kind) {
    BOOL phone = [kind isEqualToString:@"iphone"];
    if (!phone && ![kind isEqualToString:@"ipad"]) return;
    gMachine = phone ? "iPhone16,2" : "iPad13,8";      // iPhone 15 Pro Max / iPad Pro 12.9" (5th gen)
    gBoard = phone ? "D84AP" : "J522AP";               // what hw.model reports on those devices
    gModel = phone ? @"iPhone" : @"iPad";
    PPLog(@"spoofing device as %s", gMachine);
    PPBuildTable();
    PPSwizzle(UIDevice.class, @selector(model), (IMP)pp_model, (IMP *)&gOrigModel);
    PPSwizzle(UIDevice.class, @selector(localizedModel), (IMP)pp_localizedModel, (IMP *)&gOrigLocalizedModel);
}

// dyld interposing: swaps these in for every other image's uname/sysctl calls (not this
// dylib's own, so calling the real function from inside is safe). Pass-through unless spoofed,
// and system images keep seeing the real hardware (see PPCallerIsSystem).
static int pp_uname(struct utsname *u) {
    void *ra = __builtin_return_address(0);
    int rc = uname(u);
    if (rc == 0 && gMachine && u && !PPCallerIsSystem(ra)) strlcpy(u->machine, gMachine, sizeof(u->machine));
    return rc;
}

static int pp_sysctlbyname(const char *name, void *oldp, size_t *oldlenp, void *newp, size_t newlen) {
    const char *spoof = NULL;
    if (gMachine && name && oldlenp && newp == NULL) {
        if (strcmp(name, "hw.machine") == 0) spoof = gMachine;
        else if (strcmp(name, "hw.model") == 0) spoof = gBoard;
    }
    if (spoof && !PPCallerIsSystem(__builtin_return_address(0))) {
        size_t need = strlen(spoof) + 1;
        if (oldp == NULL) { *oldlenp = need; return 0; }      // size query
        if (*oldlenp < need) { *oldlenp = need; errno = ENOMEM; return -1; }
        memcpy(oldp, spoof, need);
        *oldlenp = need;
        return 0;
    }
    return sysctlbyname(name, oldp, oldlenp, newp, newlen);
}

// sysctl({CTL_HW, HW_MACHINE / HW_MODEL}) is the numeric spelling of the same query.
static int pp_sysctl(int *mib, u_int miblen, void *oldp, size_t *oldlenp, void *newp, size_t newlen) {
    if (gMachine && mib && miblen == 2 && mib[0] == CTL_HW && oldlenp && newp == NULL &&
        (mib[1] == HW_MACHINE || mib[1] == HW_MODEL) && !PPCallerIsSystem(__builtin_return_address(0))) {
        const char *spoof = mib[1] == HW_MACHINE ? gMachine : gBoard;
        size_t need = strlen(spoof) + 1;
        if (oldp == NULL) { *oldlenp = need; return 0; }
        if (*oldlenp < need) { *oldlenp = need; errno = ENOMEM; return -1; }
        memcpy(oldp, spoof, need);
        *oldlenp = need;
        return 0;
    }
    return sysctl(mib, miblen, oldp, oldlenp, newp, newlen);
}

#define PP_INTERPOSE(rep, orig) \
    __attribute__((used)) static struct { const void *r; const void *o; } _pp_interpose_##orig \
    __attribute__((section("__DATA,__interpose"))) = { (const void *)(rep), (const void *)(orig) }
PP_INTERPOSE(pp_uname, uname);
PP_INTERPOSE(pp_sysctlbyname, sysctlbyname);
PP_INTERPOSE(pp_sysctl, sysctl);

// Keychain. The app is signed ad hoc, so it has no keychain-access-groups entitlement (and AMFI
// kills an ad-hoc app that claims one): every SecItem call fails with errSecMissingEntitlement
// (-34018), and sign-in SDKs that keep their tokens in the keychain can't log in. Like PlayCover's
// PlayChain, the app's own SecItem calls are answered from a file instead:
// Application Support/PaPlayKeychain/<bundle id>.plist (inside the app's container), mode 0600.
// Calls from system images keep the real keychain.
static os_unfair_lock gKCLock = OS_UNFAIR_LOCK_INIT;
static NSMutableArray<NSMutableDictionary *> *gKCItems;   // loaded on first use
static NSString *const kPPKCId = @"pp_id";                 // our own key: the persistent ref

static BOOL PPKCPlistValue(id v) {
    return [v isKindOfClass:NSString.class] || [v isKindOfClass:NSData.class] ||
           [v isKindOfClass:NSNumber.class] || [v isKindOfClass:NSDate.class];
}

// Search, return and use options, values and the attributes the file can't honour don't
// describe an item, so they neither get stored nor filter a search.
static BOOL PPKCControlKey(NSString *k) {
    static NSSet *skip;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        skip = [NSSet setWithObjects:(id)kSecClass, (id)kSecAttrAccessGroup, (id)kSecAttrSynchronizable,
                (id)kSecAttrAccessible, (id)kSecAttrAccessControl, (id)kSecUseDataProtectionKeychain,
                (id)kSecAttrIsPermanent, (id)kSecAttrTokenID, kPPKCId, nil];
    });
    return ![k isKindOfClass:NSString.class] || [skip containsObject:k] || [k hasPrefix:@"m_"] ||
           [k hasPrefix:@"r_"] || [k hasPrefix:@"u_"] || [k hasPrefix:@"v_"];
}

// Tags and key types arrive as strings from one caller and data or numbers from another.
static NSData *PPKCBytes(id v) {
    if ([v isKindOfClass:NSData.class]) return v;
    if ([v isKindOfClass:NSString.class]) return [v dataUsingEncoding:NSUTF8StringEncoding];
    if ([v isKindOfClass:NSNumber.class]) return [[v stringValue] dataUsingEncoding:NSUTF8StringEncoding];
    return nil;
}

static BOOL PPKCEqual(id a, id b) {
    if ([a isEqual:b]) return YES;
    NSData *x = PPKCBytes(a);
    return x && [x isEqual:PPKCBytes(b)];
}

static NSString *PPKCPath(void) {
    NSString *base = NSSearchPathForDirectoriesInDomains(NSApplicationSupportDirectory, NSUserDomainMask, YES).firstObject;
    if (!base) base = [NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support"];
    // Named after the app: without the sandbox every app shares the same Application Support
    NSString *name = [(NSBundle.mainBundle.bundleIdentifier ?: @"app") stringByAppendingString:@".plist"];
    return [[base stringByAppendingPathComponent:@"PaPlayKeychain"] stringByAppendingPathComponent:name];
}

static NSMutableArray<NSMutableDictionary *> *PPKCItems(void) {   // gKCLock held
    if (gKCItems) return gKCItems;
    gKCItems = [NSMutableArray array];
    NSData *d = [NSData dataWithContentsOfFile:PPKCPath()];
    id list = d ? [NSPropertyListSerialization propertyListWithData:d options:NSPropertyListMutableContainers
                                                             format:NULL error:NULL] : nil;
    if ([list isKindOfClass:NSArray.class]) {
        for (id item in list) {
            if ([item isKindOfClass:NSMutableDictionary.class]) [gKCItems addObject:item];
        }
    }
    return gKCItems;
}

// Written to a private temporary file and renamed over the old one, so it is never half
// written or readable by others.
static OSStatus PPKCSave(void) {   // gKCLock held
    NSString *path = PPKCPath();
    NSFileManager *fm = NSFileManager.defaultManager;
    [fm createDirectoryAtPath:path.stringByDeletingLastPathComponent withIntermediateDirectories:YES
                   attributes:@{NSFilePosixPermissions: @0700} error:NULL];
    NSData *d = [NSPropertyListSerialization dataWithPropertyList:gKCItems format:NSPropertyListBinaryFormat_v1_0
                                                          options:0 error:NULL];
    NSString *tmp = [path stringByAppendingFormat:@".%@", NSUUID.UUID.UUIDString];
    if (!d || ![fm createFileAtPath:tmp contents:d attributes:@{NSFilePosixPermissions: @0600}]) return errSecIO;
    if (rename(tmp.fileSystemRepresentation, path.fileSystemRepresentation) != 0) {
        unlink(tmp.fileSystemRepresentation);
        return errSecIO;
    }
    return errSecSuccess;
}

// Copies the attributes that describe an item, and its value, into `item`.
static OSStatus PPKCTakeAttributes(NSDictionary *from, NSMutableDictionary *item) {
    [from enumerateKeysAndObjectsUsingBlock:^(id k, id v, BOOL *stop) {
        if (!PPKCControlKey(k) && PPKCPlistValue(v)) item[k] = v;
    }];
    id data = from[(id)kSecValueData];
    id ref = from[(id)kSecValueRef];
    if ([data isKindOfClass:NSData.class]) {
        item[(id)kSecValueData] = data;
    } else if (ref && CFGetTypeID((__bridge CFTypeRef)ref) == SecKeyGetTypeID()) {
        // A key is kept as its external representation plus the attributes needed to rebuild it
        SecKeyRef key = (__bridge SecKeyRef)ref;
        NSData *rep = CFBridgingRelease(SecKeyCopyExternalRepresentation(key, NULL));
        if (!rep) return errSecParam;
        NSDictionary *attrs = CFBridgingRelease(SecKeyCopyAttributes(key));
        [attrs enumerateKeysAndObjectsUsingBlock:^(id k, id v, BOOL *stop) {
            if (!item[k] && !PPKCControlKey(k) && PPKCPlistValue(v)) item[k] = v;
        }];
        item[(id)kSecValueData] = rep;
    } else if (ref && CFGetTypeID((__bridge CFTypeRef)ref) == SecCertificateGetTypeID()) {
        item[(id)kSecValueData] = CFBridgingRelease(SecCertificateCopyData((__bridge SecCertificateRef)ref));
    }
    return errSecSuccess;
}

static NSArray<NSMutableDictionary *> *PPKCMatch(NSDictionary *q) {   // gKCLock held
    id cls = q[(id)kSecClass];
    id pref = q[(id)kSecValuePersistentRef];
    NSString *wantId = [pref isKindOfClass:NSData.class] ? [[NSString alloc] initWithData:pref encoding:NSUTF8StringEncoding] : nil;
    NSMutableArray *out = [NSMutableArray array];
    for (NSMutableDictionary *item in PPKCItems()) {
        if (cls && ![item[(id)kSecClass] isEqual:cls]) continue;
        if (wantId && ![item[kPPKCId] isEqual:wantId]) continue;
        __block BOOL ok = YES;
        [q enumerateKeysAndObjectsUsingBlock:^(id k, id v, BOOL *stop) {
            if (PPKCControlKey(k) || !PPKCPlistValue(v)) return;
            id have = item[k];
            if (!have || !PPKCEqual(have, v)) { ok = NO; *stop = YES; }
        }];
        if (ok) [out addObject:item];
    }
    return out;
}

// The attributes that make an item unique within its class (errSecDuplicateItem on add).
static NSArray<NSString *> *PPKCPrimaryKeys(NSString *cls) {
    if ([cls isEqual:(id)kSecClassGenericPassword]) return @[(id)kSecAttrAccount, (id)kSecAttrService];
    if ([cls isEqual:(id)kSecClassInternetPassword])
        return @[(id)kSecAttrAccount, (id)kSecAttrSecurityDomain, (id)kSecAttrServer, (id)kSecAttrProtocol,
                 (id)kSecAttrAuthenticationType, (id)kSecAttrPort, (id)kSecAttrPath];
    if ([cls isEqual:(id)kSecClassKey])
        return @[(id)kSecAttrKeyClass, (id)kSecAttrApplicationLabel, (id)kSecAttrApplicationTag, (id)kSecAttrKeyType];
    if ([cls isEqual:(id)kSecClassCertificate])
        return @[(id)kSecAttrCertificateType, (id)kSecAttrIssuer, (id)kSecAttrSerialNumber];
    return @[];
}

static BOOL PPKCIsDuplicate(NSDictionary *item) {   // gKCLock held
    NSString *cls = item[(id)kSecClass];
    NSArray *keys = PPKCPrimaryKeys(cls);
    for (NSDictionary *other in PPKCItems()) {
        if (![other[(id)kSecClass] isEqual:cls]) continue;
        BOOL same = YES;
        for (NSString *k in keys) {
            id a = item[k], b = other[k];
            if ((a || b) && !(a && b && PPKCEqual(a, b))) { same = NO; break; }
        }
        if (same) return YES;
    }
    return NO;
}

static id PPKCRef(NSDictionary *item) {
    NSData *data = item[(id)kSecValueData];
    if (!data) return nil;
    if ([item[(id)kSecClass] isEqual:(id)kSecClassKey]) {
        NSMutableDictionary *opts = [NSMutableDictionary dictionary];
        for (id k in @[(id)kSecAttrKeyType, (id)kSecAttrKeyClass, (id)kSecAttrKeySizeInBits]) {
            if (item[k]) opts[k] = item[k];
        }
        return CFBridgingRelease(SecKeyCreateWithData((__bridge CFDataRef)data, (__bridge CFDictionaryRef)opts, NULL));
    }
    if ([item[(id)kSecClass] isEqual:(id)kSecClassCertificate]) {
        return CFBridgingRelease(SecCertificateCreateWithData(NULL, (__bridge CFDataRef)data));
    }
    return nil;
}

static BOOL PPKCWants(NSDictionary *q, CFStringRef key) {
    id v = q[(__bridge id)key];
    return [v isKindOfClass:NSNumber.class] && [v boolValue];
}

// What SecItemCopyMatching/SecItemAdd hand back for `items`, in the shape the query asked for:
// a lone value for a single return type, otherwise an attributes dictionary; an array for
// kSecMatchLimitAll (or a limit above one). nil when nothing was asked for.
static id PPKCResult(NSDictionary *q, NSArray<NSDictionary *> *items, BOOL many) {
    BOOL data = PPKCWants(q, kSecReturnData), attrs = PPKCWants(q, kSecReturnAttributes);
    BOOL ref = PPKCWants(q, kSecReturnRef), pref = PPKCWants(q, kSecReturnPersistentRef);
    if (!data && !attrs && !ref && !pref) return nil;
    NSMutableArray *out = [NSMutableArray array];
    for (NSDictionary *item in items) {
        id r = ref ? PPKCRef(item) : nil;
        NSData *p = pref ? [item[kPPKCId] dataUsingEncoding:NSUTF8StringEncoding] : nil;
        id one;
        if (data + attrs + ref + pref > 1 || attrs) {
            NSMutableDictionary *d = [NSMutableDictionary dictionary];
            if (attrs) {
                [item enumerateKeysAndObjectsUsingBlock:^(id k, id v, BOOL *stop) {
                    if (![k isEqual:kPPKCId] && ![k isEqual:(id)kSecValueData]) d[k] = v;
                }];
            }
            if (data && item[(id)kSecValueData]) d[(id)kSecValueData] = item[(id)kSecValueData];
            if (r) d[(id)kSecValueRef] = r;
            if (p) d[(id)kSecValuePersistentRef] = p;
            one = d;
        } else {
            one = data ? item[(id)kSecValueData] : ref ? r : p;
        }
        if (one) [out addObject:one];
    }
    return many ? out : out.firstObject;
}

// How many matches a search returns: kSecMatchLimitOne (the default), all, or a number.
static NSUInteger PPKCLimit(NSDictionary *q) {
    id lim = q[(id)kSecMatchLimit];
    if ([lim isKindOfClass:NSString.class] && [lim isEqual:(id)kSecMatchLimitAll]) return NSUIntegerMax;
    if ([lim isKindOfClass:NSNumber.class] && [lim integerValue] > 0) return [lim unsignedIntegerValue];
    return 1;
}

// Runs `work` under the lock; an exception (a malformed query) is a parameter error, never a crash.
static OSStatus PPKCLocked(OSStatus (^work)(void)) {
    OSStatus rc = errSecParam;
    os_unfair_lock_lock(&gKCLock);
    @try {
        @autoreleasepool { rc = work(); }
    } @catch (__unused NSException *e) {
        rc = errSecParam;
    } @finally {
        os_unfair_lock_unlock(&gKCLock);
    }
    return rc;
}

static OSStatus pp_SecItemAdd(CFDictionaryRef attributes, CFTypeRef *result) {
    if (PPCallerIsSystem(__builtin_return_address(0))) return SecItemAdd(attributes, result);
    if (result) *result = NULL;
    NSDictionary *q = (__bridge NSDictionary *)attributes;
    if (![q isKindOfClass:NSDictionary.class] || ![q[(id)kSecClass] isKindOfClass:NSString.class]) return errSecParam;
    OSStatus rc = PPKCLocked(^OSStatus {
        NSMutableDictionary *item = [NSMutableDictionary dictionaryWithObject:q[(id)kSecClass] forKey:(id)kSecClass];
        OSStatus st = PPKCTakeAttributes(q, item);
        if (st != errSecSuccess) return st;
        if (PPKCIsDuplicate(item)) return errSecDuplicateItem;
        NSDate *now = [NSDate date];
        item[(id)kSecAttrCreationDate] = now;
        item[(id)kSecAttrModificationDate] = now;
        item[kPPKCId] = NSUUID.UUID.UUIDString;
        [PPKCItems() addObject:item];
        st = PPKCSave();
        if (st != errSecSuccess) {
            [PPKCItems() removeObject:item];
            return st;
        }
        if (result) *result = CFBridgingRetain(PPKCResult(q, @[item], NO));
        return errSecSuccess;
    });
    PPLog(@"keychain add %@/%@: %d", q[(id)kSecAttrService], q[(id)kSecAttrAccount], (int)rc);
    return rc;
}

static OSStatus pp_SecItemCopyMatching(CFDictionaryRef query, CFTypeRef *result) {
    if (PPCallerIsSystem(__builtin_return_address(0))) return SecItemCopyMatching(query, result);
    if (result) *result = NULL;
    NSDictionary *q = (__bridge NSDictionary *)query;
    if (![q isKindOfClass:NSDictionary.class]) return errSecParam;
    OSStatus rc = PPKCLocked(^OSStatus {
        NSArray *found = PPKCMatch(q);
        if (!found.count) return errSecItemNotFound;
        NSUInteger limit = PPKCLimit(q);
        if (found.count > limit) found = [found subarrayWithRange:NSMakeRange(0, limit)];
        if (result) *result = CFBridgingRetain(PPKCResult(q, found, limit > 1));
        return errSecSuccess;
    });
    PPLog(@"keychain find %@/%@: %d", q[(id)kSecAttrService], q[(id)kSecAttrAccount], (int)rc);
    return rc;
}

static OSStatus pp_SecItemUpdate(CFDictionaryRef query, CFDictionaryRef attributesToUpdate) {
    if (PPCallerIsSystem(__builtin_return_address(0))) return SecItemUpdate(query, attributesToUpdate);
    NSDictionary *q = (__bridge NSDictionary *)query, *changes = (__bridge NSDictionary *)attributesToUpdate;
    if (![q isKindOfClass:NSDictionary.class] || ![changes isKindOfClass:NSDictionary.class]) return errSecParam;
    OSStatus rc = PPKCLocked(^OSStatus {
        NSArray<NSMutableDictionary *> *found = PPKCMatch(q);
        if (!found.count) return errSecItemNotFound;
        NSMutableArray *before = [NSMutableArray array];   // mutable copies, put back on failure
        for (NSDictionary *item in PPKCItems()) [before addObject:[item mutableCopy]];
        OSStatus st = errSecSuccess;
        for (NSMutableDictionary *item in found) {
            st = PPKCTakeAttributes(changes, item);
            if (st != errSecSuccess) break;
            item[(id)kSecAttrModificationDate] = [NSDate date];
        }
        if (st == errSecSuccess) st = PPKCSave();
        if (st != errSecSuccess) [gKCItems setArray:before];
        return st;
    });
    PPLog(@"keychain update %@/%@: %d", q[(id)kSecAttrService], q[(id)kSecAttrAccount], (int)rc);
    return rc;
}

static OSStatus pp_SecItemDelete(CFDictionaryRef query) {
    if (PPCallerIsSystem(__builtin_return_address(0))) return SecItemDelete(query);
    NSDictionary *q = (__bridge NSDictionary *)query;
    if (![q isKindOfClass:NSDictionary.class]) return errSecParam;
    OSStatus rc = PPKCLocked(^OSStatus {
        NSArray *found = PPKCMatch(q);
        if (!found.count) return errSecItemNotFound;
        NSArray *before = [PPKCItems() copy];
        [gKCItems removeObjectsInArray:found];
        OSStatus st = PPKCSave();
        if (st != errSecSuccess) [gKCItems setArray:before];
        return st;
    });
    PPLog(@"keychain delete %@/%@: %d", q[(id)kSecAttrService], q[(id)kSecAttrAccount], (int)rc);
    return rc;
}

PP_INTERPOSE(pp_SecItemAdd, SecItemAdd);
PP_INTERPOSE(pp_SecItemCopyMatching, SecItemCopyMatching);
PP_INTERPOSE(pp_SecItemUpdate, SecItemUpdate);
PP_INTERPOSE(pp_SecItemDelete, SecItemDelete);

// Keyboard to touch. "keymap" binds a key to a point of the app window (x/y in permille): pressing
// the key puts a finger there, releasing lifts it, and several keys are several fingers. Keys are
// physical positions (macOS virtual key codes), so the keyboard layout doesn't matter.
//
// UIKit has no public way to make a touch, so this uses private UITouch/UIEvent/IOHIDEvent calls.
// All of them are looked up first: where one is missing the keymap stays off and keys behave as usual.
typedef struct { const char *name; unsigned short code; } PPKey;
static const PPKey kPPKeys[] = {   // same names as KEY_NAMES in settings.rs
    {"a", 0}, {"s", 1}, {"d", 2}, {"f", 3}, {"h", 4}, {"g", 5}, {"z", 6}, {"x", 7}, {"c", 8}, {"v", 9},
    {"b", 11}, {"q", 12}, {"w", 13}, {"e", 14}, {"r", 15}, {"y", 16}, {"t", 17}, {"1", 18}, {"2", 19},
    {"3", 20}, {"4", 21}, {"6", 22}, {"5", 23}, {"equal", 24}, {"9", 25}, {"7", 26}, {"minus", 27},
    {"8", 28}, {"0", 29}, {"rightbracket", 30}, {"o", 31}, {"u", 32}, {"leftbracket", 33}, {"i", 34},
    {"p", 35}, {"return", 36}, {"l", 37}, {"j", 38}, {"quote", 39}, {"k", 40}, {"semicolon", 41},
    {"backslash", 42}, {"comma", 43}, {"slash", 44}, {"n", 45}, {"m", 46}, {"period", 47}, {"tab", 48},
    {"space", 49}, {"grave", 50}, {"delete", 51}, {"left", 123}, {"right", 124}, {"down", 125},
    {"up", 126},
    // Modifiers: the left key's code stands for both sides
    {"shift", 56}, {"option", 58}, {"control", 59},
};

// NSEvent values, spelled out because AppKit headers aren't available to Mac Catalyst code.
enum { PPKeyDown = 10, PPKeyUp = 11, PPFlagsChanged = 12 };
static const NSUInteger PPShiftFlag = 1 << 17, PPControlFlag = 1 << 18, PPOptionFlag = 1 << 19, PPCommandFlag = 1 << 20;

@protocol PPPrivateTouch
- (void)setWindow:(UIWindow *)window;
- (void)setView:(UIView *)view;
- (void)setPhase:(UITouchPhase)phase;
- (void)setTapCount:(NSUInteger)count;
- (void)setTimestamp:(NSTimeInterval)timestamp;
- (void)_setLocationInWindow:(CGPoint)point resetPrevious:(BOOL)reset;
- (void)_setIsFirstTouchForView:(BOOL)first;
- (void)_setHidEvent:(CFTypeRef)event;
@end

@protocol PPPrivateEvent
- (id)_init;
- (void)_addTouch:(UITouch *)touch forDelayedDelivery:(BOOL)delayed;
- (void)_clearTouches;
- (void)_setHIDEvent:(CFTypeRef)event;
@end

@protocol PPPrivateWindow
- (UIResponder *)firstResponder;
@end

// SwiftUI's controls take touches through a gesture container that is not a view, which only this
// hit test (point in window coordinates) returns; with just the view a SwiftUI Button never fires.
@protocol PPPrivateHitTestContext
+ (id)contextWithPoint:(CGPoint)point radius:(CGFloat)radius;
@end

@protocol PPPrivateHitTest
- (id)_hitTestWithContext:(id)context;
@end

@protocol PPPrivateWebContent   // WKContentView, where present
- (BOOL)_hasFocusedElement;
@end

static CFTypeRef (*gHandEvent)(CFAllocatorRef, uint64_t, uint32_t, uint32_t, uint32_t, uint32_t, uint32_t,
                               double, double, double, double, double, Boolean, Boolean, uint32_t);
static CFTypeRef (*gFingerEvent)(CFAllocatorRef, uint64_t, uint32_t, uint32_t, uint32_t, double, double,
                                 double, double, double, double, double, double, double, double,
                                 Boolean, Boolean, uint32_t);
static void (*gSetHIDInteger)(CFTypeRef, uint32_t, CFIndex);
static void (*gAppendHIDEvent)(CFTypeRef, CFTypeRef, uint32_t);

static NSMutableDictionary<NSNumber *, NSValue *> *gKeymap;   // key code -> point in permille
static NSMutableDictionary<NSNumber *, UITouch *> *gTouches;  // key code -> the finger it holds down
static NSMutableIndexSet *gKeysDown;                          // keys this helper swallowed and still owns

static BOOL PPAllRespond(Class cls, Protocol *protocol) {
    unsigned count = 0;
    struct objc_method_description *methods = protocol_copyMethodDescriptionList(protocol, YES, YES, &count);
    BOOL ok = cls != Nil && count > 0;
    for (unsigned i = 0; i < count; i++) ok = ok && class_respondsToSelector(cls, methods[i].name);
    free(methods);
    return ok;
}

static BOOL PPTouchSupported(void) {
    void *iokit = dlopen("/System/Library/Frameworks/IOKit.framework/IOKit", RTLD_NOW);
    if (!iokit) return NO;
    gHandEvent = dlsym(iokit, "IOHIDEventCreateDigitizerEvent");
    gFingerEvent = dlsym(iokit, "IOHIDEventCreateDigitizerFingerEventWithQuality");
    gSetHIDInteger = dlsym(iokit, "IOHIDEventSetIntegerValue");
    gAppendHIDEvent = dlsym(iokit, "IOHIDEventAppendEvent");
    return gHandEvent && gFingerEvent && gSetHIDInteger && gAppendHIDEvent &&
           PPAllRespond(UITouch.class, @protocol(PPPrivateTouch)) &&
           PPAllRespond(NSClassFromString(@"UITouchesEvent"), @protocol(PPPrivateEvent)) &&
           PPAllRespond(UIWindow.class, @protocol(PPPrivateWindow));
}

// Delivers every finger that is down (plus any that just lifted) as one touch event, the way the
// system reports them.
static void PPSendTouches(void) {
    // An event of our own: the shared one (-_touchesEvent) also tracks the mouse's touch, which
    // clearing and refilling it would drop mid-click
    static id event;
    if (!event) event = [(id<PPPrivateEvent>)[NSClassFromString(@"UITouchesEvent") alloc] _init];
    if (!event || !gTouches.count) return;
    const uint32_t displayIntegrated = (11 << 16) + 24;   // digitizer field "is display integrated"
    uint64_t now = mach_absolute_time();
    CFTypeRef hand = gHandEvent(NULL, now, 3 /* hand */, 0, 0, 2 /* touch */, 0, 0, 0, 0, 0, 0, false, true, 0);
    if (!hand) return;
    gSetHIDInteger(hand, displayIntegrated, 1);
    [(id<PPPrivateEvent>)event _clearTouches];
    [(id<PPPrivateEvent>)event _setHIDEvent:hand];
    for (NSNumber *code in gTouches) {
        UITouch *touch = gTouches[code];
        BOOL down = touch.phase != UITouchPhaseEnded && touch.phase != UITouchPhaseCancelled;
        uint32_t changed = touch.phase == UITouchPhaseStationary ? 0 : 3 /* range | touch */;
        CGPoint p = [touch locationInView:nil];
        uint32_t finger = code.unsignedIntValue + 1;       // unique and stable while the key is held
        CFTypeRef hid = gFingerEvent(NULL, now, finger, finger, changed, p.x, p.y, 0, 0, 0, 5, 5, 1, 1, 1, down, down, 0);
        if (!hid) continue;
        gSetHIDInteger(hid, displayIntegrated, 1);
        gAppendHIDEvent(hand, hid, 0);
        [(id<PPPrivateTouch>)touch _setHidEvent:hid];
        [(id<PPPrivateTouch>)touch setTimestamp:NSProcessInfo.processInfo.systemUptime];
        [(id<PPPrivateEvent>)event _addTouch:touch forDelayedDelivery:NO];
        CFRelease(hid);
    }
    [UIApplication.sharedApplication sendEvent:event];
    CFRelease(hand);
    for (UITouch *touch in gTouches.allValues) [(id<PPPrivateTouch>)touch setPhase:UITouchPhaseStationary];
}

// The app's key window: what "percent of the window" is measured against.
static UIWindow *PPAppWindow(void) {
    UIWindow *fallback = nil;
    for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
        if (![scene isKindOfClass:UIWindowScene.class]) continue;
        if (![scene.session.role isEqualToString:UIWindowSceneSessionRoleApplication]) continue;
        for (UIWindow *window in ((UIWindowScene *)scene).windows) {
            if (window.isKeyWindow) return window;
            if (!fallback && !window.hidden) fallback = window;
        }
    }
    return fallback;
}

// What a finger at `point` (window coordinates) lands on: a view, or something inside it.
static id PPHitTest(UIWindow *window, CGPoint point) {
    UIView *view = [window hitTest:point withEvent:nil];
    Class context = NSClassFromString(@"_UIHitTestContext");
    if ([context respondsToSelector:@selector(contextWithPoint:radius:)] &&
        [view respondsToSelector:@selector(_hitTestWithContext:)]) {
        id inner = [(id<PPPrivateHitTest>)view
            _hitTestWithContext:[(Class<PPPrivateHitTestContext>)context contextWithPoint:point radius:0]];
        if (inner) return inner;
    }
    return view;
}

static void PPTouchBegin(unsigned short code) {
    UIWindow *appWindow = PPAppWindow();
    NSValue *spot = gKeymap[@(code)];
    if (!appWindow || !spot || gTouches[@(code)]) return;
    CGSize size = appWindow.bounds.size;
    CGPoint permille = spot.CGPointValue;
    // Hit testing excludes the far edge, so 100% means the last point inside
    CGPoint point = CGPointMake(MIN(size.width * permille.x / 1000, size.width - 1),
                                MIN(size.height * permille.y / 1000, size.height - 1));
    // Like a real finger, the topmost window that has something there gets it
    NSArray<UIWindow *> *windows = [appWindow.windowScene.windows
        sortedArrayWithOptions:NSSortStable usingComparator:^NSComparisonResult(UIWindow *a, UIWindow *b) {
            return a.windowLevel < b.windowLevel ? NSOrderedAscending
                 : a.windowLevel > b.windowLevel ? NSOrderedDescending : NSOrderedSame;
        }];
    for (UIWindow *window in windows.reverseObjectEnumerator) {
        if (window.hidden || window.alpha < 0.01 || !window.userInteractionEnabled) continue;
        CGPoint p = [window convertPoint:point fromWindow:appWindow];
        id view = PPHitTest(window, p);
        if (!view) continue;
        UITouch *touch = [UITouch new];
        id<PPPrivateTouch> t = (id<PPPrivateTouch>)touch;
        [t setWindow:window];
        [t setView:view];
        [t setTapCount:1];
        [t setPhase:UITouchPhaseBegan];
        [t _setLocationInWindow:p resetPrevious:YES];
        [t _setIsFirstTouchForView:YES];
        gTouches[@(code)] = touch;
        PPSendTouches();
        PPLog(@"key %u touches %@ on %@", code, NSStringFromCGPoint(p), [view class]);
        return;
    }
}

static void PPTouchFinish(unsigned short code, UITouchPhase phase) {
    UITouch *touch = gTouches[@(code)];
    if (!touch) return;
    [(id<PPPrivateTouch>)touch setPhase:phase];
    PPSendTouches();
    [gTouches removeObjectForKey:@(code)];
}

// The app lost focus, so the key-up events may never come: lift every finger now.
static void PPReleaseAll(void) {
    [gKeysDown removeAllIndexes];
    dispatch_async(dispatch_get_main_queue(), ^{
        // UIKit may have cancelled some by itself; don't report those twice
        for (NSNumber *code in gTouches.allKeys) {
            if (gTouches[code].phase == UITouchPhaseCancelled) [gTouches removeObjectForKey:code];
        }
        if (!gTouches.count) return;
        for (UITouch *touch in gTouches.allValues) [(id<PPPrivateTouch>)touch setPhase:UITouchPhaseCancelled];
        PPSendTouches();
        [gTouches removeAllObjects];
        PPLog(@"released all keys");
    });
}

// Not sendAction:to:nil: after a text field resigns, that still goes to the field, which would
// leave the keys off for good.
static BOOL PPIsTyping(void) {
    id responder = [(id<PPPrivateWindow>)PPAppWindow() firstResponder];
    // A read-only text view can be first responder (text selection) without taking any typing
    if ([responder isKindOfClass:UITextView.class]) return ((UITextView *)responder).editable;
    // A web view's content takes first responder on any tap; it is only typing with a field focused
    if ([responder respondsToSelector:@selector(_hasFocusedElement)]) return [(id<PPPrivateWebContent>)responder _hasFocusedElement];
    return [responder conformsToProtocol:@protocol(UIKeyInput)];
}

// Command shortcuts, typing and AppKit panels (alerts, file pickers) keep their keys.
static BOOL PPMayCapture(id event, NSUInteger flags) {
    if (flags & PPCommandFlag) return NO;
    id window = ((id (*)(id, SEL))objc_msgSend)(event, sel_registerName("window"));
    if (![NSStringFromClass([window class]) hasPrefix:@"UINS"]) return NO;
    return !PPIsTyping();
}

static void PPPress(unsigned short code) {
    [gKeysDown addIndex:code];
    // Delivered on the next turn of the run loop; the main queue keeps down/up in order
    dispatch_async(dispatch_get_main_queue(), ^{ PPTouchBegin(code); });
}

static void PPRelease(unsigned short code) {
    [gKeysDown removeIndex:code];
    dispatch_async(dispatch_get_main_queue(), ^{ PPTouchFinish(code, UITouchPhaseEnded); });
}

// The local event monitor: returns nil to swallow a mapped key, else the event unchanged.
static id PPHandleKeyEvent(id event) {
    NSUInteger type = ((NSUInteger (*)(id, SEL))objc_msgSend)(event, sel_registerName("type"));
    unsigned short code = ((unsigned short (*)(id, SEL))objc_msgSend)(event, sel_registerName("keyCode"));
    NSUInteger flags = ((NSUInteger (*)(id, SEL))objc_msgSend)(event, sel_registerName("modifierFlags"));
    if (type == PPFlagsChanged) {
        code = code == 60 ? 56 : code == 61 ? 58 : code == 62 ? 59 : code;   // right side -> left
        NSUInteger bit = code == 56 ? PPShiftFlag : code == 58 ? PPOptionFlag : code == 59 ? PPControlFlag : 0;
        if (!bit || !gKeymap[@(code)]) return event;
        if (flags & bit) {
            if ([gKeysDown containsIndex:code]) return nil;
            if (!PPMayCapture(event, flags)) return event;
            PPPress(code);
        } else {
            if (![gKeysDown containsIndex:code]) return event;
            PPRelease(code);
        }
        return nil;
    }
    if (!gKeymap[@(code)]) return event;
    if (type == PPKeyUp) {
        if (![gKeysDown containsIndex:code]) return event;
        PPRelease(code);
        return nil;
    }
    if ([gKeysDown containsIndex:code]) return nil;   // auto-repeat of a held key
    // A repeat of a key that was not captured (typing, a Command shortcut) stays with the app
    if (((BOOL (*)(id, SEL))objc_msgSend)(event, sel_registerName("isARepeat"))) return event;
    if (!PPMayCapture(event, flags)) return event;
    PPPress(code);
    return nil;
}

static void PPStartKeymap(void) {
    Class nsEvent = NSClassFromString(@"NSEvent");
    SEL add = sel_registerName("addLocalMonitorForEventsMatchingMask:handler:");
    if (![nsEvent respondsToSelector:add] || !PPTouchSupported()) {
        PPLog(@"keymap not supported on this macOS");
        return;
    }
    gTouches = [NSMutableDictionary dictionary];
    gKeysDown = [NSMutableIndexSet indexSet];
    unsigned long long mask = 1ULL << PPKeyDown | 1ULL << PPKeyUp | 1ULL << PPFlagsChanged;
    id (^handler)(id) = ^id(id event) {
        @try {
            return PPHandleKeyEvent(event);
        } @catch (__unused NSException *e) {
            return event;
        }
    };
    ((id (*)(id, SEL, unsigned long long, id))objc_msgSend)(nsEvent, add, mask, handler);
    // A Catalyst app stays "active" for UIKit when another app comes forward, so ask AppKit too
    for (NSString *name in @[ @"NSApplicationWillResignActiveNotification", @"NSWindowDidResignKeyNotification",
                              UIApplicationWillResignActiveNotification ]) {
        [NSNotificationCenter.defaultCenter addObserverForName:name object:nil queue:NSOperationQueue.mainQueue
                                                    usingBlock:^(NSNotification *n) { PPReleaseAll(); }];
    }
    PPLog(@"keymap on, %lu keys", (unsigned long)gKeymap.count);
}

// Reads "keymap", skipping entries that don't make sense.
static void PPLoadKeymap(id list) {
    if (![list isKindOfClass:NSArray.class]) return;
    NSMutableDictionary *map = [NSMutableDictionary dictionary];
    for (id binding in list) {
        if (![binding isKindOfClass:NSDictionary.class]) continue;
        id key = binding[@"key"], x = binding[@"x"], y = binding[@"y"];
        if (![key isKindOfClass:NSString.class] || ![x isKindOfClass:NSNumber.class] || ![y isKindOfClass:NSNumber.class]) continue;
        if ([x doubleValue] < 0 || [x doubleValue] > 1000 || [y doubleValue] < 0 || [y doubleValue] > 1000) continue;
        for (size_t i = 0; i < sizeof(kPPKeys) / sizeof(kPPKeys[0]); i++) {
            if ([key isEqualToString:@(kPPKeys[i].name)]) {
                map[@(kPPKeys[i].code)] = [NSValue valueWithCGPoint:CGPointMake([x doubleValue], [y doubleValue])];
            }
        }
    }
    if (!map.count) return;
    gKeymap = map;
    dispatch_async(dispatch_get_main_queue(), ^{ PPStartKeymap(); });
}

__attribute__((constructor)) static void PPHelperInit(void) {
    @try {
        gDebug = getenv("PAPLAY_HELPER_DEBUG") != NULL;
        NSDictionary *s = PPLoadSettings() ?: @{};
        PPLog(@"settings: %@", s);
        gHideTitlebar = [s[@"hideTitlebar"] isKindOfClass:NSNumber.class] && [s[@"hideTitlebar"] boolValue];
        gWinW = PPNumber(s[@"windowWidth"]);
        gWinH = PPNumber(s[@"windowHeight"]);
        id ori = s[@"orientation"];
        if ([ori isKindOfClass:NSString.class]) {
            NSString *o = [ori lowercaseString];
            gOrient = [o isEqualToString:@"portrait"] ? 1 : [o isEqualToString:@"landscape"] ? 2 : 0;
        }
        id dm = s[@"deviceModel"];
        if ([dm isKindOfClass:NSString.class]) {
            NSString *d = [dm lowercaseString];
            gDevice = [d isEqualToString:@"iphone"] ? 1 : [d isEqualToString:@"ipad"] ? 2 : 0;
        }
        // gDevice stays 0 for the default, so it doesn't reshape the window.
        PPSpoofDevice(gDevice == 1 ? @"iphone" : @"ipad");
        if (gDevice != 1) PPSpoofScale();
        PPLoadKeymap(s[@"keymap"]);

        NSNotificationCenter *nc = NSNotificationCenter.defaultCenter;
        void (^handler)(NSNotification *) = ^(NSNotification *n) { PPApplyScene(n.object); };
        [nc addObserverForName:UISceneWillConnectNotification object:nil queue:NSOperationQueue.mainQueue usingBlock:handler];
        [nc addObserverForName:UISceneDidActivateNotification object:nil queue:NSOperationQueue.mainQueue usingBlock:handler];
        if (PPUsesFixedSize()) {
            [nc addObserverForName:UIWindowDidBecomeKeyNotification object:nil queue:NSOperationQueue.mainQueue
                       usingBlock:^(NSNotification *n) {
                UIWindowScene *scene = [(UIWindow *)n.object windowScene];
                // Apps can replace their scene limits while finishing window setup.
                dispatch_async(dispatch_get_main_queue(), ^{ PPApplyScene(scene); });
            }];
        }
        dispatch_async(dispatch_get_main_queue(), ^{
            for (UIScene *sc in UIApplication.sharedApplication.connectedScenes) PPApplyScene(sc);
        });
    } @catch (__unused NSException *e) {
        // A bad settings file must never take the app down.
    }
}
#endif
