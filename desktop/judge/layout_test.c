// Standalone GTK layout probe. Build instead of linux.c, never into verd-judge.
// The actual window owns a blank WebKit widget; mock *all* form navigations.
#define _POSIX_C_SOURCE 200809L
#include <gtk/gtk.h>
#include <webkit2/webkit2.h>

static const char *last_request;
static void record_uri(WebKitWebView *webview, const char *uri) {
    last_request = uri;
}

#define webkit_web_view_load_uri record_uri
#include "linux.c"
#undef webkit_web_view_load_uri

static gboolean checked;
static int retries;

static void bounds(GtkWidget *widget, int *right) {
    int x, y, natural;
    g_assert_true(gtk_widget_get_mapped(widget));
    g_assert_true(gtk_widget_translate_coordinates(widget, actions, 0, 0, &x, &y));
    int width = gtk_widget_get_allocated_width(widget);
    int height = gtk_widget_get_allocated_height(widget);
    gtk_widget_get_preferred_width(widget, NULL, &natural);
    g_assert_cmpint(width, >=, natural);
    g_assert_cmpint(x, >=, *right);
    g_assert_cmpint(y, >=, 0);
    *right = x + width;
    g_assert_cmpint(*right, <=, gtk_widget_get_allocated_width(actions));
    g_assert_cmpint(y + height, <=, gtk_widget_get_allocated_height(actions));
    if (GTK_IS_BUTTON(widget)) {
        g_assert_cmpint(height, >=, 24);
        g_assert_true(gtk_widget_get_sensitive(widget));
        g_assert_true(gtk_widget_get_can_focus(widget));
    }
}

static gboolean inspect(gpointer unused) {
    g_assert_cmpint(++retries, <, 80);
    if (gtk_widget_get_allocated_width(window) != 730 || gtk_widget_get_allocated_height(window) != 410)
        return G_SOURCE_CONTINUE;
    g_assert_true(gtk_widget_get_mapped(GTK_WIDGET(view)));
    g_assert_cmpint(gtk_widget_get_allocated_height(GTK_WIDGET(view)), >=, 275);
    g_assert_cmpint(gtk_widget_get_allocated_width(GTK_WIDGET(view)), >=, 700);
    g_assert_cmpstr(last_request, ==, target->submission);
    GList *children = gtk_container_get_children(GTK_CONTAINER(actions));
    g_assert_cmpuint(g_list_length(children), ==, target->remember ? 5 : 4);
    g_assert_cmpstr(gtk_label_get_text(GTK_LABEL(children->data)), ==, target->origin);
    int right = 0;
    bounds(children->data, &right);
    const char *labels[] = {"Sign in", "Return to form", "Forget sign-in", "Use browser"};
    GtkButton *fallback = NULL;
    for (GList *it = children->next; it; it = it->next) {
        guint i = g_list_position(children, it) - 1;
        if (!target->remember && i == 2) i = 3;
        bounds(it->data, &right);
        GtkButton *button = GTK_BUTTON(it->data);
        g_assert_cmpstr(gtk_button_get_label(button), ==, labels[i]);
        if (i < 2) {
            last_request = NULL;
            gtk_button_clicked(button);
            g_assert_cmpstr(last_request, ==, i == 0 ? target->login : target->submission);
        } else if (i == 3) fallback = button;
    }
    g_list_free(children);
    g_assert_nonnull(fallback);
    checked = TRUE;
    if (target->remember) gtk_button_clicked(fallback);
    else gtk_window_close(GTK_WINDOW(window));
    return G_SOURCE_REMOVE;
}

static gboolean shrink(gpointer unused) {
    if (!window || !gtk_widget_get_mapped(window)) return G_SOURCE_CONTINUE;
    gtk_window_resize(GTK_WINDOW(window), 730, 410);
    g_timeout_add(50, inspect, NULL);
    return G_SOURCE_REMOVE;
}

int main(int argc, char **argv) {
    Judge judge;
    g_assert_true(parse_judge(&judge, argc, argv));
    g_idle_add(shrink, NULL);
    int code = show_window(&judge);
    g_assert_true(checked);
    g_assert_cmpint(code, ==, judge.remember ? BROWSER_REQUESTED : 0);
    g_print("730x410: %s, controls visible; %s passed. No network navigation.\n",
            judge.origin, judge.remember ? "Use browser" : "Close");
    return 0;
}
