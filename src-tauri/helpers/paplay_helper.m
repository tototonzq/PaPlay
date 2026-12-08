// Injected into converted apps by `paplay install` (copied to Frameworks/PaPlayHelper.dylib).
// Applies the per-app settings stored in the bundle's `paplay-settings.json` at launch:
//   { "windowWidth": number|null, "windowHeight": number|null,
//     "hideTitlebar": bool, "deviceModel": "default"|"iphone"|"ipad",
//     "orientation": "default"|"portrait"|"landscape" }
// Every key is optional; a missing file, missing key or invalid JSON means "do nothing".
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

// Shrinks `size` (UIKit points), keeping its shape, until the window fits the usable screen area.
static CGSize PPFitToScreen(UIWindowScene *scene, CGSize size) {
    CGFloat k = 0;   // Mac points per UIKit point
    if (@available(macCatalyst 16.0, *)) {
        CGFloat boundsW = scene.coordinateSpace.bounds.size.width;
        if (boundsW > 0) k = scene.effectiveGeometry.systemFrame.size.width / boundsW;
    }
    if (!(k > 0)) k = 0.77;                    // iPad idiom scale
    // AppKit's screen (without menu bar and Dock) is only reachable through the runtime.
    id screen = [(id)NSClassFromString(@"NSScreen") valueForKey:@"mainScreen"];
    CGSize vis = [[screen valueForKey:@"visibleFrame"] CGRectValue].size;
    if (!(vis.width > 0 && vis.height > 0)) {
        CGSize full = scene.screen.bounds.size;
        vis = CGSizeMake(full.width * k - 80, full.height * k - 80);
    }
    CGFloat f = MIN(1, MIN(vis.width / (size.width * k), vis.height / (size.height * k)));
    PPLog(@"fit %@: visible %@, k %.4f, f %.4f", NSStringFromCGSize(size), NSStringFromCGSize(vis), k, f);
    return CGSizeMake(floor(size.width * f), floor(size.height * f));
}

// Window size: macOS only resizes the window when the restrictions force it, so pin min == max.
// An explicit size or a device model (iPhone/iPad preset when no size is set) fixes the window to
// that shape, shrunk to fit the screen: the limits stay pinned, so it can't be resized.
// With only an orientation, the app's own default window is reshaped and the limits are relaxed
// afterwards so the user can still resize freely. A Catalyst window has no device rotation, so
// "portrait"/"landscape" is just taller-than-wide or wider-than-tall.
static void PPSizeWindow(UIWindowScene *scene) {
    static NSHashTable *done;   // once per scene; weak so closed windows don't leak
    if (!done) done = [NSHashTable weakObjectsHashTable];
    if ([done containsObject:scene]) return;
    CGSize size = CGSizeMake(gWinW, gWinH);
    BOOL lock = (size.width > 0 && size.height > 0) || gDevice;
    if (!(size.width > 0 && size.height > 0) && gDevice) {
        // Same sizes as SIZE_PRESETS in AppSettingsDialog.tsx
        size = gDevice == 1 ? CGSizeMake(430, 932) : CGSizeMake(1024, 1366);
    } else if (!lock) {
        // No explicit size: start from the window the app opened with. Early notifications can still
        // report an empty scene, so wait for a later one instead of marking it done.
        size = scene.coordinateSpace.bounds.size;
        if (size.width < 100 || size.height < 100) return;
    }
    if (gOrient) {
        CGFloat lo = MIN(size.width, size.height), hi = MAX(size.width, size.height);
        size = gOrient == 1 ? CGSizeMake(lo, hi) : CGSizeMake(hi, lo);
    }
    [done addObject:scene];
    UISceneSizeRestrictions *r = scene.sizeRestrictions;
    if (!r) return;
    if (lock) size = PPFitToScreen(scene, size);
    r.minimumSize = size;
    r.maximumSize = size;
    PPLog(@"window size %@ pinned on %@", NSStringFromCGSize(size), scene);
    if (lock) {
        if (@available(macCatalyst 16.0, *)) r.allowsFullScreen = NO;
        return;
    }
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.5 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        // Set max first so min <= max always holds while the restrictions change.
        r.maximumSize = CGSizeMake(100000, 100000);
        r.minimumSize = CGSizeMake(MIN(size.width, 320), MIN(size.height, 240));
        PPLog(@"window size limits relaxed (scene size now %@)", NSStringFromCGSize(scene.coordinateSpace.bounds.size));
    });
}

static void PPApplyScene(UIScene *scene) {
    if (![scene isKindOfClass:UIWindowScene.class]) return;
    // Skip system scenes (the menu bar scene etc.); only the app's own windows are touched.
    if (![scene.session.role isEqualToString:UIWindowSceneSessionRoleApplication]) return;
    UIWindowScene *ws = (UIWindowScene *)scene;
    if (gHideTitlebar) PPHideTitlebar(ws);
    if ((gWinW > 0 && gWinH > 0) || gOrient || gDevice) PPSizeWindow(ws);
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

__attribute__((constructor)) static void PPHelperInit(void) {
    @try {
        gDebug = getenv("PAPLAY_HELPER_DEBUG") != NULL;
        NSDictionary *s = PPLoadSettings();
        PPLog(@"settings: %@", s);
        if (!s) return;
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
            PPSpoofDevice(d);
        }

        if (!gHideTitlebar && !(gWinW > 0 && gWinH > 0) && !gOrient && !gDevice) return;
        NSNotificationCenter *nc = NSNotificationCenter.defaultCenter;
        void (^handler)(NSNotification *) = ^(NSNotification *n) { PPApplyScene(n.object); };
        [nc addObserverForName:UISceneWillConnectNotification object:nil queue:NSOperationQueue.mainQueue usingBlock:handler];
        [nc addObserverForName:UISceneDidActivateNotification object:nil queue:NSOperationQueue.mainQueue usingBlock:handler];
        dispatch_async(dispatch_get_main_queue(), ^{
            for (UIScene *sc in UIApplication.sharedApplication.connectedScenes) PPApplyScene(sc);
        });
    } @catch (__unused NSException *e) {
        // A bad settings file must never take the app down.
    }
}
#endif
