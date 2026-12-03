#!/bin/sh
# 언어 선택 드롭다운 원본(_shared/lang-menu.js)을 각 가게 폴더와 소개서(sales/)에 복사하고, 페이지 맨 끝에 넣는다.
# 새 가게를 만들면 SHOPS에 넣는다. 소개서·가게 찾기 페이지는 sales/lang-menu.js 하나를 같이 쓴다.
cd "$(dirname "$0")/.." || exit 1
SHOPS="sutkkui eros anvoi baekcheon gamasot biobeauty suwonseong hellochicken kyodong choongman youone kimshotel jokbal daekuk boknara chibaengi samwon bangatgan chuam eonnine ureong goodday lacherie snackshack holoi ijang baba orimyeongga phothin haru dada mujigae donamdong badasho kkotdwaeji sujeong yukdeok naegohyang madang anjirang jangolang donggoone soban buja sopung jangsucheon bomunttl geumdwaeji cheong joseon namme inyeon studioan jamaedang ottugi yeha kkongsi jeonbotdae miz hwaro jjajang babo dduldul yega mannyang cheonan seonsan seonsangukbap sushiya jongno chingu unagi choegojip biwon wangdaepo golbaengi hansari gardenia basakchicken tojeong gumigwan urisikdang jijigo nangmanjip eosusa butumak seoseo subyeon dalrae guigui dusyef uimyeonok texasbbq hoolala gaonjae palgakdo galbiroman hwajeong warawara doncook seoulbrothers baborang taebaeksan bulhyang matchandeul kkeutdon hyundaigalbi yonggalbi jejuomakase chachacha eunasu sigoljib tete suwonyang suwonhanoi samwonjeong donori doya andong yukdaejang smile torei shangla mokgumeong honggang myungheewon horangi kkochimacha thesiktak onban ilryu mereumil jungsung jenniemom saeugongjang poomba korilla cheonguk kobul hwanggeumseong andongjip sageori seongjeo daehansangho kangnammyeonok jinmi bacninhbanjeom oshima ttomoise smilebn ganghodong sangdiegopizza dabangchicken fujiro okonomiyakimiyakoya sumibaozi jeilnaengsam quananngonhdt nolowachicken bunchadakkim chibaengimin donchicken pigwing sanhoanago hwadam heungbi dungcua osaka mikadosushi rumor highba23 obcchicken pizzapub veteranhoankiem phothanh yosakura unatoto nikusho phoquanbo zijincheng midam arirang nangmangui sosobunsik sunhuine soolzip solga mokhyang gisasikdang seochobbq sonjeongbossam sodam cheersbia honggane naegohyangbn milakggochi janggunziptrunghoa gyeyeulxa ggoltong nodaknodak seoulsottukkeung yewon chosim pizza4psauco olivenbasil maiibistro chopstayho daepaelang namsansundaeguk mailgukbap kimbapcafe okukochicken bun histeak doyajijumak nhangnuong meatplusbn jobakshinseoho yukgap onisushi"
for s in $SHOPS; do
  cp _shared/lang-menu.js "$s/"
  grep -q 'src="lang-menu.js"' "$s/index.html" || sed -i 's#</body>#<script src="lang-menu.js"></script>\n</body>#' "$s/index.html"
  echo "synced $s"
done
cp _shared/lang-menu.js ../sales/
grep -q 'src="lang-menu.js"' ../sales/index.html || sed -i 's#</body>#<script src="lang-menu.js"></script>\n</body>#' ../sales/index.html
grep -q 'src="/lang-menu.js"' ../sales/stores/index.html || sed -i 's#</body>#<script src="/lang-menu.js"></script>\n</body>#' ../sales/stores/index.html
echo "synced sales"
