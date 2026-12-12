#define _POSIX_C_SOURCE 200809L
#include "judge.h"
#include <gtk/gtk.h>
#include <webkit2/webkit2.h>
#include <fcntl.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <unistd.h>

// One helper process owns one window. No application bridge or script injection.
static const Judge *target;
static WebKitWebView *view;
static GtkWidget *window, *status, *actions;
static WebKitWebsiteDataManager *store;
static int result;
static bool clearing;

static void message(const char *text) {
    gtk_label_set_text(GTK_LABEL(status), text);
}

static gboolean decide(WebKitWebView *v, WebKitPolicyDecision *decision, WebKitPolicyDecisionType type, gpointer data) {
    bool allow = false;
    if (type == WEBKIT_POLICY_DECISION_TYPE_NAVIGATION_ACTION) {
        WebKitNavigationAction *nav = webkit_navigation_policy_decision_get_navigation_action(
            WEBKIT_NAVIGATION_POLICY_DECISION(decision));
        WebKitURIRequest *req = webkit_navigation_action_get_request(nav);
        allow = can_navigate(target, webkit_uri_request_get_uri(req), webkit_uri_request_get_http_method(req));
    } else if (type == WEBKIT_POLICY_DECISION_TYPE_RESPONSE) {
        WebKitResponsePolicyDecision *r = WEBKIT_RESPONSE_POLICY_DECISION(decision);
        const char *url = webkit_uri_response_get_uri(webkit_response_policy_decision_get_response(r));
        allow = webkit_response_policy_decision_is_mime_type_supported(r) && can_navigate(target, url, "GET");
    }
    if (allow) webkit_policy_decision_use(decision);
    else {
        webkit_policy_decision_ignore(decision);
        message("Page blocked. Return to the form or use your browser.");
    }
    return TRUE;
}

static gboolean failed(WebKitWebView *v, WebKitLoadEvent event, const char *uri, GError *error, gpointer data) {
    if (!clearing) message("Could not load the judge. Try your browser.");
    return TRUE; // No local error pages or exception for TLS errors.
}

static gboolean deny(WebKitWebView *v, WebKitPermissionRequest *request, gpointer data) {
    webkit_permission_request_deny(request);
    return TRUE;
}

static gboolean files(WebKitWebView *v, WebKitFileChooserRequest *request, gpointer data) {
    webkit_file_chooser_request_cancel(request);
    message("File uploads need your browser. Paste the solution instead.");
    return TRUE;
}

static gboolean auth(WebKitWebView *v, WebKitAuthenticationRequest *request, gpointer data) {
    webkit_authentication_request_cancel(request);
    return TRUE;
}

static void download(WebKitWebContext *ctx, WebKitDownload *item, gpointer data) {
    webkit_download_cancel(item);
}

static gboolean menu(WebKitWebView *v, WebKitContextMenu *m, GdkEvent *e, WebKitHitTestResult *hit, gpointer data) {
    return TRUE;
}

static void load(GtkButton *button, gpointer uri) {
    if (!view) return;
    message("");
    webkit_web_view_load_uri(view, uri);
}

static void browser(GtkButton *button, gpointer data) {
    result = BROWSER_REQUESTED;
    gtk_main_quit();
}

static void cleared(GObject *source, GAsyncResult *async, gpointer data) {
    if (webkit_website_data_manager_clear_finish(store, async, NULL)) {
        gtk_main_quit();
        return;
    }
    message("Could not clear profile. Close other judge windows and try again.");
    clearing = false;
    gtk_widget_set_sensitive(actions, TRUE);
    result = FAILED;
}

static void forget(GtkButton *button, gpointer data) {
    result = 0;
    clearing = true;
    gtk_widget_set_sensitive(actions, FALSE);
    message("Clearing judge data…");
    if (view) {
        webkit_web_view_stop_loading(view);
        gtk_widget_destroy(GTK_WIDGET(view));
        view = NULL;
    }
    webkit_website_data_manager_clear(store, WEBKIT_WEBSITE_DATA_ALL, 0, NULL, cleared, NULL);
}

static gboolean close_window(GtkWidget *widget, GdkEvent *event, gpointer data) {
    if (!clearing) gtk_main_quit();
    return TRUE;
}

static void action(const char *title, GCallback callback, const char *arg) {
    GtkWidget *button = gtk_button_new_with_label(title);
    gtk_box_pack_start(GTK_BOX(actions), button, FALSE, FALSE, 0);
    g_signal_connect(button, "clicked", callback, (gpointer)arg);
}

static bool private_dir(const char *path) {
    struct stat st;
    return g_path_is_absolute(path) && !g_mkdir_with_parents(path, 0700) && !lstat(path, &st) &&
           S_ISDIR(st.st_mode) && st.st_uid == getuid() && !(st.st_mode & 077);
}

static WebKitWebsiteDataManager *profile(void) {
    if (!target->remember) return webkit_website_data_manager_new_ephemeral();
    const char *site = target->cses ? "cses" : "codeforces";
    g_autofree char *dir = g_build_filename(g_get_user_data_dir(), "verd", "judge", site, NULL);
    g_autofree char *cache = g_build_filename(g_get_user_cache_dir(), "verd", "judge", site, NULL);
    g_autofree char *db = g_build_filename(dir, "cookies.sqlite", NULL);
    if (!private_dir(dir) || !private_dir(cache)) return NULL;
    // Two helper processes must not write or clear the same WebKit data store.
    // The descriptor intentionally stays open for the lifetime of this process.
    int lock = open(dir, O_RDONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC);
    if (lock < 0 || flock(lock, LOCK_EX | LOCK_NB)) return NULL;
    WebKitWebsiteDataManager *m = webkit_website_data_manager_new(
        "base-data-directory", dir, "base-cache-directory", cache, NULL);
    WebKitCookieManager *cookies = webkit_website_data_manager_get_cookie_manager(m);
    webkit_cookie_manager_set_persistent_storage(cookies, db, WEBKIT_COOKIE_PERSISTENT_STORAGE_SQLITE);
    webkit_cookie_manager_set_accept_policy(cookies, WEBKIT_COOKIE_POLICY_ACCEPT_NO_THIRD_PARTY);
    return m;
}

int show_window(const Judge *judge) {
    target = judge;
    umask(0077);
    if (!gtk_init_check(NULL, NULL)) return FAILED;
    store = profile();
    if (!store) return FAILED;
    webkit_website_data_manager_set_persistent_credential_storage_enabled(store, FALSE);
    webkit_website_data_manager_set_tls_errors_policy(store, WEBKIT_TLS_ERRORS_POLICY_FAIL);
    WebKitWebContext *ctx = webkit_web_context_new_with_website_data_manager(store);
    webkit_web_context_set_sandbox_enabled(ctx, TRUE);
    if (!webkit_web_context_get_sandbox_enabled(ctx)) return FAILED;
    g_signal_connect(ctx, "download-started", G_CALLBACK(download), NULL);
    view = WEBKIT_WEB_VIEW(webkit_web_view_new_with_context(ctx));
    WebKitSettings *s = webkit_web_view_get_settings(view);
    webkit_settings_set_enable_fullscreen(s, FALSE);
    webkit_settings_set_enable_media_stream(s, FALSE);
    webkit_settings_set_enable_developer_extras(s, FALSE);
    webkit_settings_set_javascript_can_access_clipboard(s, FALSE);
    webkit_settings_set_javascript_can_open_windows_automatically(s, FALSE);
    gtk_drag_dest_unset(GTK_WIDGET(view));
    g_signal_connect(view, "decide-policy", G_CALLBACK(decide), NULL);
    g_signal_connect(view, "permission-request", G_CALLBACK(deny), NULL);
    g_signal_connect(view, "run-file-chooser", G_CALLBACK(files), NULL);
    g_signal_connect(view, "authenticate", G_CALLBACK(auth), NULL);
    g_signal_connect(view, "load-failed", G_CALLBACK(failed), NULL);
    g_signal_connect(view, "context-menu", G_CALLBACK(menu), NULL);

    window = gtk_window_new(GTK_WINDOW_TOPLEVEL);
    gtk_widget_set_size_request(window, 730, 410);
    gtk_window_set_default_size(GTK_WINDOW(window), 920, 690);
    gtk_window_set_title(GTK_WINDOW(window), judge->remember ? "Verd · Judge profile" : "Verd · Private window");
    GtkWidget *box = gtk_box_new(GTK_ORIENTATION_VERTICAL, 0);
    gtk_container_add(GTK_CONTAINER(window), box);
    actions = gtk_box_new(GTK_ORIENTATION_HORIZONTAL, 8);
    gtk_container_set_border_width(GTK_CONTAINER(actions), 8);
    gtk_box_pack_start(GTK_BOX(box), actions, FALSE, FALSE, 0);
    gtk_box_pack_start(GTK_BOX(actions), gtk_label_new(judge->origin), TRUE, TRUE, 0);
    action("Sign in", G_CALLBACK(load), judge->login);
    action("Return to form", G_CALLBACK(load), judge->submission);
    if (judge->remember) action("Forget sign-in", G_CALLBACK(forget), NULL);
    action("Use browser", G_CALLBACK(browser), NULL);
    status = gtk_label_new("");
    gtk_box_pack_start(GTK_BOX(box), status, FALSE, FALSE, 0);
    gtk_box_pack_start(GTK_BOX(box), GTK_WIDGET(view), TRUE, TRUE, 0);
    g_signal_connect(window, "delete-event", G_CALLBACK(close_window), NULL);
    gtk_widget_show_all(window);
    webkit_web_view_load_uri(view, judge->submission);
    gtk_main();
    return result;
}
