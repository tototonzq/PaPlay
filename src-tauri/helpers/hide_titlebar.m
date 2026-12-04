// Injected into converted apps by `rustcover install --hide-titlebar`.
// Hides the Mac Catalyst title bar so content pinned near the top isn't cut off.
#import <TargetConditionals.h>
#import <UIKit/UIKit.h>

#if TARGET_OS_MACCATALYST
static void RCHideTitlebar(UIScene *scene) {
    if (![scene isKindOfClass:[UIWindowScene class]]) return;
    UITitlebar *titlebar = ((UIWindowScene *)scene).titlebar;
    titlebar.titleVisibility = UITitlebarTitleVisibilityHidden;
    titlebar.toolbar = nil;
}

__attribute__((constructor)) static void RCHideTitlebarInit(void) {
    NSNotificationCenter *nc = NSNotificationCenter.defaultCenter;
    void (^handler)(NSNotification *) = ^(NSNotification *n) { RCHideTitlebar(n.object); };
    [nc addObserverForName:UISceneWillConnectNotification object:nil queue:NSOperationQueue.mainQueue usingBlock:handler];
    [nc addObserverForName:UISceneDidActivateNotification object:nil queue:NSOperationQueue.mainQueue usingBlock:handler];
    dispatch_async(dispatch_get_main_queue(), ^{
        for (UIScene *s in UIApplication.sharedApplication.connectedScenes) RCHideTitlebar(s);
    });
}
#endif
