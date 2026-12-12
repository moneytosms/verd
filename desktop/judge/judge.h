// Shared by both native frontends. The host can select a problem, never a
// generic URL, filesystem path, cookie store, or script.
#pragma once

#include <stdbool.h>
#include <string.h>

typedef struct {
    const char *submission;
    const char *origin;
    const char *login;
    bool cses;
    bool remember;
} Judge;

enum { FAILED = 2, BROWSER_REQUESTED = 3 };

bool parse_judge(Judge *judge, int argc, char **argv);
bool can_navigate(const Judge *judge, const char *url, const char *method);
int show_window(const Judge *judge);
