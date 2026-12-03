#!/bin/sh
# Tests for git-credential-github: the set-token path, the missing-token
# failure, and the silent no-op for non-get operations.
set -u

here=$(cd "$(dirname "$0")" && pwd)
helper="$here/git-credential-github"
fail=0

out=$(env GITHUB_PERSONAL_ACCESS_TOKEN=fake "$helper" get 2>/dev/null) || {
    echo "FAIL: get exited non-zero"
    fail=1
}
expected=$(printf 'username=x-access-token\npassword=fake')
[ "$out" = "$expected" ] || {
    echo "FAIL: get output was: $out"
    fail=1
}

err=$(env -u GITHUB_PERSONAL_ACCESS_TOKEN "$helper" get 2>&1 >/dev/null)
code=$?
[ "$code" -eq 1 ] || {
    echo "FAIL: missing token exit was $code"
    fail=1
}
case "$err" in
    *"GITHUB_PERSONAL_ACCESS_TOKEN is not set"*) ;;
    *)
        echo "FAIL: missing token message was: $err"
        fail=1
        ;;
esac

out=$(env -u GITHUB_PERSONAL_ACCESS_TOKEN "$helper" store 2>&1)
code=$?
[ "$code" -eq 0 ] && [ -z "$out" ] || {
    echo "FAIL: store should be a silent no-op"
    fail=1
}

[ "$fail" -eq 0 ] && echo ok
exit "$fail"
