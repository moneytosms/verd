#include "judge.h"
#include <assert.h>
#include <stdio.h>

#define CF "https://codeforces.com"
#define CSES "https://cses.fi"
#define TARGET CF "/contest/1900/submit/A1"

int main(void) {
    Judge j;
    char *args[] = {"judge", TARGET, "--remember", "bad"};
    assert(!parse_judge(&j, 1, args) && !parse_judge(&j, 4, args));
    assert(parse_judge(&j, 2, args) && !j.remember);
    assert(parse_judge(&j, 3, args) && j.remember && !j.cses);
    assert(can_navigate(&j, TARGET "?csrf_token=123", "POST"));
    assert(can_navigate(&j, CF "/contest/1900/submit", "POST"));
    assert(can_navigate(&j, CF "/enter?back=%2Fcontest%2F1900", "GET"));
    assert(can_navigate(&j, CF "/enter", "POST"));
    assert(can_navigate(&j, CF "/contest/1900/my#x", "GET"));
    assert(can_navigate(&j, CF "/contest/1900/submission/123", "GET"));
    assert(!can_navigate(&j, CF "/contest/1900/my", "POST"));
    assert(!can_navigate(&j, TARGET, "DELETE"));
    assert(!can_navigate(&j, CF "/contest/1900/submit/B", "GET"));
    assert(!can_navigate(&j, CF "/contest/19001/submit", "GET"));
    assert(!can_navigate(&j, CSES "/login", "GET"));
    args[2] = "--profile";
    assert(!parse_judge(&j, 3, args));
    char *bad[] = {
        "", "https://codeforcesXcom/contest/1900/submit/A1", CF ".example/enter",
        CF "@example.org/enter", CF ":444/enter", CF "\\@example.org/enter",
        "http://codeforces.com/enter", "https://example.org", "//codeforces.com/enter",
        "file:///tmp/test", "javascript:alert(0)", "data:text/plain,test", "verd://target",
        CF "/%2Fenter", CF "/contest/1900/submit/%41", CF "/enter\n", CF "/contest/1900/submit/../../enter",
        CF "/contest/0/submit/A", CF "/contest/11/submit/a", CF "/contest/11/submit/A/",
        CSES "/problemset/submit/01/", CSES "/problemset/task/1/", CSES "/login"
    };
    for (size_t i = 0; i < sizeof bad / sizeof bad[0]; ++i) {
        assert(!can_navigate(&j, bad[i], "GET"));
        args[1] = bad[i];
        assert(!parse_judge(&j, 2, args));
    }
    args[1] = TARGET "?extra=1";
    assert(!parse_judge(&j, 2, args));
    args[1] = CF "/enter";
    assert(!parse_judge(&j, 2, args));
    args[1] = CF "/gym/42/submit/A";
    assert(parse_judge(&j, 2, args) && can_navigate(&j, args[1], "GET"));
    args[1] = CSES "/problemset/submit/1000/";
    assert(parse_judge(&j, 2, args) && j.cses);
    assert(can_navigate(&j, args[1], "POST") && can_navigate(&j, CSES "/login/", "GET"));
    assert(can_navigate(&j, CSES "/problemset/result/41/", "GET"));
    assert(!can_navigate(&j, CF "/enter", "GET"));
    assert(!can_navigate(&j, CSES "/problemset/submit/1001/", "GET"));
    puts("Judge navigation policy passed");
    return 0;
}
