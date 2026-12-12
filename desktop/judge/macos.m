#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#include "judge.h"

// Keep the origin and actions in native chrome, never inside the judge page.
@interface JudgeView : WKWebView
@end
@implementation JudgeView
- (NSMenu *)menuForEvent:(NSEvent *)event { return nil; }
- (NSDragOperation)draggingEntered:(id<NSDraggingInfo>)sender { return NSDragOperationNone; }
- (BOOL)performDragOperation:(id<NSDraggingInfo>)sender { return NO; }
@end

@interface VerdJudgeController : NSObject <WKNavigationDelegate, WKUIDelegate, NSWindowDelegate>
@property const Judge *judge;
@property (strong) NSWindow *window;
@property (strong) WKWebView *view;
@property (strong) NSTextField *status;
@property (strong) NSUUID *profileID;
@property (strong) NSButton *forgetButton;
@property BOOL clearing;
@property int result;
@end

@implementation VerdJudgeController
- (void)visit:(const char *)address {
    if (self.view == nil) return;
    self.status.stringValue = @"";
    NSURL *url = [NSURL URLWithString:[NSString stringWithUTF8String:address]];
    [self.view loadRequest:[NSURLRequest requestWithURL:url]];
}
- (void)login:(id)sender { [self visit:self.judge->login]; }
- (void)form:(id)sender { [self visit:self.judge->submission]; }
- (void)browser:(id)sender {
    if (self.clearing) return;
    self.result = BROWSER_REQUESTED;
    [NSApp stop:nil];
}
- (BOOL)windowShouldClose:(NSWindow *)sender { return !self.clearing; }
- (void)windowWillClose:(NSNotification *)note {
    [NSApp stop:nil];
    // Forget may finish between Cocoa events. Wake the run loop to exit.
    [NSApp postEvent:[NSEvent otherEventWithType:NSEventTypeApplicationDefined location:NSZeroPoint
        modifierFlags:0 timestamp:0 windowNumber:0 context:nil subtype:0 data1:0 data2:0] atStart:NO];
}
- (void)forget:(id)sender {
    if (@available(macOS 14.0, *)) {
        if (self.clearing || !self.profileID) return;
        self.clearing = YES;
        self.forgetButton.enabled = NO;
        self.status.stringValue = @"Clearing judge data…";
        [self.view stopLoading];
        [self.view removeFromSuperview];
        self.view = nil;
        // Wait for the old view and its autoreleased data store to go away.
        dispatch_async(dispatch_get_main_queue(), ^{
            [WKWebsiteDataStore removeDataStoreForIdentifier:self.profileID completionHandler:^(NSError *error) {
                self.clearing = NO;
                if (error) {
                    self.status.stringValue = @"Could not clear profile. Close other judge windows and try again.";
                    self.forgetButton.enabled = YES;
                    self.result = FAILED;
                } else {
                    self.result = 0;
                    [self.window close];
                }
            }];
        });
    }
}

- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action
 decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
    NSURLRequest *req = action.request;
    BOOL allowed = action.targetFrame.isMainFrame &&
        can_navigate(self.judge, req.URL.absoluteString.UTF8String, req.HTTPMethod.UTF8String);
    if (@available(macOS 11.3, *)) allowed = allowed && !action.shouldPerformDownload;
    if (!allowed) self.status.stringValue = @"Page blocked. Return to the form or use your browser.";
    decide(allowed ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)webView:(WKWebView *)view decidePolicyForNavigationResponse:(WKNavigationResponse *)response
 decisionHandler:(void (^)(WKNavigationResponsePolicy))decide {
    BOOL allowed = response.isForMainFrame && response.canShowMIMEType &&
        can_navigate(self.judge, response.response.URL.absoluteString.UTF8String, "GET");
    if ([response.response isKindOfClass:NSHTTPURLResponse.class]) {
        NSHTTPURLResponse *http = (NSHTTPURLResponse *)response.response;
        NSString *disposition = [http valueForHTTPHeaderField:@"Content-Disposition"];
        if ([disposition.lowercaseString containsString:@"attachment"]) allowed = NO;
    }
    if (!allowed) self.status.stringValue = @"Page blocked. Return to the form or use your browser.";
    decide(allowed ? WKNavigationResponsePolicyAllow : WKNavigationResponsePolicyCancel);
}
- (void)webView:(WKWebView *)view didReceiveAuthenticationChallenge:(NSURLAuthenticationChallenge *)challenge
 completionHandler:(void (^)(NSURLSessionAuthChallengeDisposition, NSURLCredential *))complete {
    BOOL tls = [challenge.protectionSpace.authenticationMethod isEqualToString:NSURLAuthenticationMethodServerTrust];
    complete(tls ? NSURLSessionAuthChallengePerformDefaultHandling : NSURLSessionAuthChallengeCancelAuthenticationChallenge, nil);
}
- (void)webView:(WKWebView *)view didFailProvisionalNavigation:(WKNavigation *)nav withError:(NSError *)error {
    self.status.stringValue = @"Could not load the judge. Try your browser.";
}
- (void)webView:(WKWebView *)view didFailNavigation:(WKNavigation *)nav withError:(NSError *)error {
    self.status.stringValue = @"Could not load the judge. Try your browser.";
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view {
    self.status.stringValue = @"Judge stopped. Reopen the form or use your browser.";
}
- (WKWebView *)webView:(WKWebView *)view createWebViewWithConfiguration:(WKWebViewConfiguration *)config
 forNavigationAction:(WKNavigationAction *)action windowFeatures:(WKWindowFeatures *)features { return nil; }
- (void)webView:(WKWebView *)view runOpenPanelWithParameters:(WKOpenPanelParameters *)params
 initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> *))complete {
    self.status.stringValue = @"File uploads need your browser. Paste the solution instead.";
    complete(nil);
}
- (void)webView:(WKWebView *)view requestMediaCapturePermissionForOrigin:(WKSecurityOrigin *)origin
 initiatedByFrame:(WKFrameInfo *)frame type:(WKMediaCaptureType)type
 decisionHandler:(void (^)(WKPermissionDecision))decide API_AVAILABLE(macos(12.0)) {
    decide(WKPermissionDecisionDeny);
}

- (void)webView:(WKWebView *)view requestGeolocationPermissionForOrigin:(WKSecurityOrigin *)origin
 initiatedByFrame:(WKFrameInfo *)frame decisionHandler:(void (^)(WKPermissionDecision))decide API_AVAILABLE(macos(12.0)) {
    decide(WKPermissionDecisionDeny);
}

- (void)open {
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    if (@available(macOS 14.0, *)) {
        if (self.judge->remember) {
            self.profileID = [[NSUUID alloc] initWithUUIDString:self.judge->cses ?
                @"12E368FF-3761-48E4-912B-FC6A952A3798" : @"D721B7C3-4C67-42AB-8C7E-33F91B93E5C3"];
            config.websiteDataStore = [WKWebsiteDataStore dataStoreForIdentifier:self.profileID];
        }
    }
    if (!self.profileID) config.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore;
    config.preferences.javaScriptCanOpenWindowsAutomatically = NO;
    self.view = [[JudgeView alloc] initWithFrame:NSZeroRect configuration:config];
    self.view.navigationDelegate = self;
    self.view.UIDelegate = self;
    self.view.allowsLinkPreview = NO;
    self.window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 920, 690)
        styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskResizable |
                  NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
    self.window.releasedWhenClosed = NO;
    self.window.contentMinSize = NSMakeSize(730, 410);
    self.window.delegate = self;
    self.window.title = self.profileID ? @"Verd · Judge profile" : @"Verd · Private window";
    NSStackView *bar = [NSStackView new];
    bar.orientation = NSUserInterfaceLayoutOrientationHorizontal;
    bar.spacing = 10;
    [bar addArrangedSubview:[NSTextField labelWithString:[NSString stringWithUTF8String:self.judge->origin]]];
    [bar addArrangedSubview:[NSButton buttonWithTitle:@"Sign in" target:self action:@selector(login:)]];
    [bar addArrangedSubview:[NSButton buttonWithTitle:@"Return to form" target:self action:@selector(form:)]];
    if (self.profileID) {
        self.forgetButton = [NSButton buttonWithTitle:@"Forget sign-in" target:self action:@selector(forget:)];
        [bar addArrangedSubview:self.forgetButton];
    }
    [bar addArrangedSubview:[NSButton buttonWithTitle:@"Use browser" target:self action:@selector(browser:)]];
    self.status = [NSTextField labelWithString:@""];
    NSView *root = self.window.contentView;
    for (NSView *v in @[bar, self.status, self.view]) {
        v.translatesAutoresizingMaskIntoConstraints = NO;
        [root addSubview:v];
    }
    [NSLayoutConstraint activateConstraints:@[
        [bar.centerXAnchor constraintEqualToAnchor:root.centerXAnchor],
        [bar.topAnchor constraintEqualToAnchor:root.topAnchor constant:8],
        [self.status.centerXAnchor constraintEqualToAnchor:root.centerXAnchor],
        [self.status.topAnchor constraintEqualToAnchor:bar.bottomAnchor constant:4],
        [self.view.topAnchor constraintEqualToAnchor:self.status.bottomAnchor constant:4],
        [self.view.leadingAnchor constraintEqualToAnchor:root.leadingAnchor],
        [self.view.trailingAnchor constraintEqualToAnchor:root.trailingAnchor],
        [self.view.bottomAnchor constraintEqualToAnchor:root.bottomAnchor]
    ]];
    [self.window center];
    [self.window makeKeyAndOrderFront:nil];
    [self visit:self.judge->submission];
    if (self.judge->remember && !self.profileID)
        self.window.title = @"Verd · Private window (remember sign-in requires macOS 14)";
}
@end

// A helper isn't launched by a storyboard. Supply native Cmd+V and friends.
static void install_menu(void) {
    NSMenu *bar = [NSMenu new];
    NSMenu *app = [NSMenu new];
    [app addItemWithTitle:@"Close judge" action:@selector(performClose:) keyEquivalent:@"w"];
    NSMenuItem *appItem = [NSMenuItem new];
    appItem.submenu = app;
    [bar addItem:appItem];
    NSMenu *edit = [[NSMenu alloc] initWithTitle:@"Edit"];
    [edit addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
    [edit addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
    NSMenuItem *editItem = [NSMenuItem new];
    editItem.submenu = edit;
    [bar addItem:editItem];
    NSApp.mainMenu = bar;
}

int show_window(const Judge *judge) {
    @autoreleasepool {
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];
        install_menu();
        VerdJudgeController *window = [VerdJudgeController new];
        window.judge = judge;
        @autoreleasepool { [window open]; }
        [NSApp activateIgnoringOtherApps:YES];
        [NSApp run];
        return window.result;
    }
}
