#include "judge.h"
#include <regex.h>
#include <stdio.h>

#define CF "https://codeforces.com"
#define CSES "https://cses.fi"
#define NUM "[1-9][0-9]{0,8}"

static bool matches(const char *pattern, const char *text) {
    regex_t regex;
    if (regcomp(&regex, pattern, REG_EXTENDED | REG_NOSUB)) return false;
    bool ok = regexec(&regex, text, 0, NULL, 0) == 0;
    regfree(&regex);
    return ok;
}

bool parse_judge(Judge *judge, int argc, char **argv) {
    if (argc != 2 && !(argc == 3 && !strcmp(argv[2], "--remember"))) return false;
    const char *url = argv[1];
    if (strlen(url) > 128) return false;
    bool cses = matches("^https://cses[.]fi/problemset/submit/" NUM "/$", url);
    if (!cses && !matches("^https://codeforces[.]com/(contest|gym)/" NUM "/submit/[A-Z][A-Z0-9]{0,7}$", url))
        return false;
    *judge = (Judge){url, cses ? CSES : CF, cses ? CSES "/login" : CF "/enter", cses, argc == 3};
    return true;
}

bool can_navigate(const Judge *j, const char *url, const char *method) {
    if (!url || !method || strlen(url) > 8192) return false;
    bool get = !strcmp(method, "GET");
    if (!get && strcmp(method, "POST")) return false;
    size_t origin = strlen(j->origin);
    if (strncmp(url, j->origin, origin) || url[origin] != '/') return false;
    for (const unsigned char *s = (const unsigned char *)url; *s; ++s)
        if (*s <= 32 || *s >= 127 || *s == '\\') return false;
    // WebKit provides absolute URLs. Only redirects, form posts and in-page
    // navigation may have query strings (e.g. csrf or return URL) or fragments.
    const char *p = url + origin;
    size_t len = strcspn(p, "?#");
    char path[128];
    if (len >= sizeof path) return false;
    memcpy(path, p, len);
    path[len] = 0;
    if (!strcmp(path, j->submission + origin) || !strcmp(path, j->login + origin)) return true;
    if (get && !strcmp(path, "/")) return true; // Login landing page.
    if (j->cses) {
        return !strcmp(path, "/login/") ||
               (get && matches("^/problemset/result/" NUM "/?$", path));
    }
    // Some forms POST to the same contest's unindexed submit endpoint.
    const char *start = j->submission + origin;
    size_t prefix = (size_t)(strstr(start, "/submit/") - start);
    if (len <= prefix || strncmp(path, start, prefix) || path[prefix] != '/') return false;
    const char *tail = path + prefix;
    if (!strcmp(tail, "/submit")) return true;
    return get && (!strcmp(tail, "/my") || !strcmp(tail, "/status") ||
                   matches("^/submission/" NUM "$", tail));
}

#ifndef POLICY_TEST
int main(int argc, char **argv) {
    Judge judge;
    if (argc == 2 && !strcmp(argv[1], "--check")) {
        char *sample[] = {argv[0], CF "/contest/42/submit/B"};
        return parse_judge(&judge, 2, sample) &&
               can_navigate(&judge, judge.login, "GET") &&
               !can_navigate(&judge, "file:///etc/passwd", "GET") ? 0 : FAILED;
    }
    if (!parse_judge(&judge, argc, argv)) {
        fputs("Expected a supported official submit page.\n", stderr);
        return FAILED;
    }
    return show_window(&judge);
}
#endif
