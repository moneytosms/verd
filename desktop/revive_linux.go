//go:build desktop

package main

/*
#cgo pkg-config: gtk+-3.0
#cgo !webkit2_41 pkg-config: webkit2gtk-4.0
#cgo webkit2_41 pkg-config: webkit2gtk-4.1
#include <gtk/gtk.h>
#include <webkit2/webkit2.h>

// A page that dies again and again is not worth reviving for ever.
static gint64 last;
static int times;

static void died(WebKitWebView *view, WebKitWebProcessTerminationReason reason, gpointer data) {
	gint64 now = g_get_monotonic_time();
	if (now - last > 60 * G_USEC_PER_SEC) times = 0;
	last = now;
	if (++times <= 3) webkit_web_view_reload(view);
}

static void find(GtkWidget *w, gpointer data) {
	if (WEBKIT_IS_WEB_VIEW(w)) {
		if (!g_object_get_data(G_OBJECT(w), "verd-revive")) {
			g_object_set_data(G_OBJECT(w), "verd-revive", GINT_TO_POINTER(1));
			g_signal_connect(w, "web-process-terminated", G_CALLBACK(died), NULL);
		}
	} else if (GTK_IS_CONTAINER(w)) gtk_container_forall(GTK_CONTAINER(w), find, data);
}

static gboolean attach(gpointer data) {
	GList *all = gtk_window_list_toplevels();
	for (GList *l = all; l; l = l->next) find(GTK_WIDGET(l->data), NULL);
	g_list_free(all);
	return G_SOURCE_REMOVE;
}

static void revive(void) { g_idle_add(attach, NULL); }
*/
import "C"

// revivePage reloads the page when WebKit's own process crashes. Without it the
// window stays black until the app is closed. Solutions are saved as they are typed.
func revivePage() { C.revive() }
