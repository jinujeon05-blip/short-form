// 휴대폰 알림(웹 푸시)용 열쇠 한 쌍 만들기. 한 번만 하면 된다. (사용: node tools/push-keys.mjs)
// 결과의 VAPID_PUBLIC · VAPID_PRIVATE 를 Vercel 프로젝트 qrmenu-intro 의 환경변수(Production)에 사용자가 직접 넣고, qrmenu-intro 를 다시 배포한다.
// VAPID_PRIVATE 는 비밀값이다: 파일·대화·저장소에 남기지 않는다(AI에게도 알려 주지 않는다).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'sales', 'package.json'));
const webpush = require('web-push');
const k = webpush.generateVAPIDKeys();
console.log('VAPID_PUBLIC=' + k.publicKey);
console.log('VAPID_PRIVATE=' + k.privateKey);
console.log('\n위 두 줄을 Vercel(qrmenu-intro 프로젝트) 환경변수에 넣고 재배포하세요. VAPID_PRIVATE 는 남에게 보이지 마세요.');
