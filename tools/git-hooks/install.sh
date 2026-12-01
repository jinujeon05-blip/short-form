#!/bin/sh
# 커밋 직전 검사 설치(PC마다 한 번). .git/hooks 는 git 에 안 올라가서 이 파일로 건다.
d=$(git rev-parse --git-common-dir)/hooks
printf '#!/bin/sh\nexec sh "$(git rev-parse --show-toplevel)/tools/git-hooks/pre-commit"\n' > "$d/pre-commit"
chmod +x "$d/pre-commit" 2>/dev/null
echo "설치됨: $d/pre-commit"
