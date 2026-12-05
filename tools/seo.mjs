// 검색 등록용 준비: node tools/seo.mjs [가게id…]
// 가게id 를 주면 **그 가게 파일만** 고친다(다른 가게는 읽기만, 전체 사이트맵 sales/sitemap.xml 은 같이 맞춤) — 새 가게·한 가게 수정은 항상 이렇게.
// 가게id 없이 돌리면 전부 다시 만든다(공통 양식을 바꿨을 때만).
// 가게마다 index.html <head> 에 대표 주소(canonical)·링크 미리보기(og)·가게 정보 구조화 데이터(JSON-LD)를 넣고
// robots.txt·sitemap.xml 을 만든다. 소개서(sales/)에는 전체 사이트맵(qrmenuasia.com/sitemap.xml)을 만든다.
// 메뉴·가격·주소를 고친 뒤 다시 돌리면 <!-- seo:start --> ~ <!-- seo:end --> 부분만 새로 바뀐다.
import { readFileSync, writeFileSync, existsSync } from 'fs';
import vm from 'vm';
import { ROOT } from './pw.mjs';

const DOMAIN = 'qrmenuasia.com';
// naver: 네이버 서치어드바이저 소유 확인 코드(가게 주소를 네이버에 따로 등록한 경우), type: schema.org 종류, cuisine: 요리 종류, country: 나라, currency: 가격 단위, phone: false 면 전화번호 생략(임시 번호)
const SHOPS = {
  sutkkui:    { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ'], country: 'VN', currency: 'VND', naver: 'ca47ee18fdb77a8f2f443cb5831aaf7908723830' },
  eros:       { type: 'BarOrPub', cuisine: ['Bar'], country: 'VN', currency: 'VND', phone: false },
  anvoi:      { type: 'Restaurant', cuisine: ['Vietnamese', 'Noodles'], country: 'VN', currency: 'VND', naver: 'c8c35a8918759c057be5313955e2ea9c92fdc072' },
  baekcheon:  { type: 'Restaurant', cuisine: ['Korean', 'Grilled eel'], country: 'KR', currency: 'KRW', naver: 'b33f476ad38d2aafc7ea74651de94e5a2262361e' },
  gamasot:    { type: 'Restaurant', cuisine: ['Korean'], country: 'VN', currency: 'VND', naver: '6d64ac159210cc85e66a84a64ce28822bab7c395' },
  biobeauty:  { type: 'Store', country: 'VN', currency: 'VND' },
  suwonseong: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Korean-Chinese'], country: 'VN', currency: 'VND' },
  // 가게 찾기용(사장님 동의 없음) — SNS 이미지가 없어서 미리보기 사진은 가게 사진
  hellochicken: { type: 'Restaurant', cuisine: ['Korean', 'Korean fried chicken', 'Pocha'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  kyodong:      { type: 'Restaurant', cuisine: ['Korean', 'Korean fried chicken'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  choongman:    { type: 'Restaurant', cuisine: ['Korean', 'Korean fried chicken'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  youone:       { type: 'Restaurant', cuisine: ['Korean', 'Korean corn dog', 'Street food'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  kimshotel:    { type: 'Hotel', cuisine: ['Korean'], country: 'VN', currency: 'VND' },
  jokbal:       { type: 'Restaurant', cuisine: ['Korean', 'Jokbal', 'Bossam'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  daekuk:       { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Shabu-shabu'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  boknara:      { type: 'Restaurant', cuisine: ['Korean', 'Pufferfish', 'Sashimi'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  dada:         { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Stews', 'Chicken'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  sopung:       { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Charcoal grill', 'Bossam'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  buja:         { type: 'Restaurant', cuisine: ['Korean', 'Gamjatang', 'Korean BBQ', 'Haejangguk'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  soban:        { type: 'Restaurant', cuisine: ['Korean', 'Oxtail', 'Gomtang'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  donggoone:    { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Grilled eel', 'Hagfish'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  jangolang:    { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Grilled eel', 'Hot pot'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  anjirang:     { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Gopchang', 'Makchang', 'Fried chicken'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  madang:       { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Duck', 'Seafood'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  jangsucheon:  { type: 'Restaurant', cuisine: ['Korean', 'Grilled eel', 'Korean BBQ', 'Beef'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  bomunttl:     { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Beef', 'Pork', 'Naengmyeon'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  geumdwaeji:   { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork belly', 'Stews'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  ottugi:       { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork belly', 'Yukhoe', 'Stews'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  yeha:         { type: 'Restaurant', cuisine: ['Cafe', 'Dessert', 'Waffle', 'Bingsu', 'Pasta', 'Korean snacks'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  kkongsi:      { type: 'Restaurant', cuisine: ['Korean-Chinese', 'Chinese', 'Korean', 'Noodles', 'Course meals'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  jeonbotdae:   { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Beef', 'Pork belly', 'Gamjatang'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  miz:          { type: 'Restaurant', cuisine: ['Japanese', 'Sushi', 'Sashimi', 'Tuna', 'Course meals'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  hwaro:        { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Beef', 'Pork belly', 'Self-bar'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  jjajang:      { type: 'Restaurant', cuisine: ['Korean-Chinese', 'Chinese', 'Noodles', 'Jjajangmyeon', 'Jjamppong'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  babo:         { type: 'Restaurant', cuisine: ['Korean', 'Pork cutlet', 'Korean snacks', 'Gimbap', 'Stews'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  dduldul:      { type: 'Restaurant', cuisine: ['Korean', 'Korean snacks', 'Tteokbokki', 'Gimbap', 'Naengmyeon'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  yega:         { type: 'Restaurant', cuisine: ['Korean', 'Baeksuk', 'Smoked duck', 'Spicy chicken stew', 'Makguksu'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  mannyang:     { type: 'Restaurant', cuisine: ['Korean', 'Pocha', 'Korean bar food', 'Soups', 'Fried dishes'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  cheonan:      { type: 'HealthAndBeautyBusiness', noMenu: true, country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  seonsan:      { type: 'Restaurant', cuisine: ['Korean', 'Gopchang', 'Korean BBQ', 'Pork stew'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  seonsangukbap: { type: 'Restaurant', cuisine: ['Korean', 'Gukbap', 'Pork soup', 'Sundae'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  sushiya:      { type: 'Restaurant', cuisine: ['Japanese', 'Sushi', 'Sashimi', 'Rolls'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  jongno:       { type: 'BarOrPub', cuisine: ['Korean', 'Pocha', 'Korean bar food', 'Skewers', 'Stews'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  chingu:       { type: 'Restaurant', cuisine: ['Chinese', 'Lamb skewers', 'Korean-Chinese', 'Mala'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  unagi:        { type: 'Restaurant', cuisine: ['Japanese', 'Unagi', 'Sushi', 'Sashimi'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  choegojip:    { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Gopchang', 'Korean soups'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  biwon:        { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Galbi', 'Korean hot pot'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  wangdaepo:    { type: 'Restaurant', cuisine: ['Chinese', 'Lamb skewers', 'Korean-Chinese', 'Mala'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  hansari:      { type: 'Restaurant', cuisine: ['Korean', 'Gamjatang', 'Pork bone soup'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  gardenia:     { type: 'Restaurant', cuisine: ['Korean', 'Tonkatsu', 'Korean snack food'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  urisikdang:   { type: 'Restaurant', cuisine: ['Korean', 'Stews', 'Korean BBQ'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  jijigo:       { type: 'Restaurant', cuisine: ['Korean', 'Korean-Chinese', 'Jeon'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  nangmanjip:   { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pub'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  eosusa:       { type: 'Restaurant', cuisine: ['Korean', 'Seafood', 'Sashimi', 'Sushi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  butumak:      { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Grill'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  seoseo:       { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Grill', 'Galbi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  subyeon:      { type: 'Restaurant', cuisine: ['Korean', 'Pork Soup', 'Gukbap', 'Suyuk'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  dalrae:       { type: 'Restaurant', cuisine: ['Korean', 'Freshwater snail', 'Spicy fish stew', 'Dakhanmari'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  guigui:       { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Charcoal grill', 'Samgyeopsal'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  dusyef:       { type: 'Restaurant', cuisine: ['Korean', 'Tonkatsu', 'Udon', 'Fried chicken'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  uimyeonok:    { type: 'Restaurant', cuisine: ['Korean', 'Kalguksu', 'Noodles'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  baborang: { type: 'Restaurant', cuisine: ['Korean', 'Seafood', 'Sashimi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  taebaeksan: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Grill'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  bulhyang: { type: 'Restaurant', cuisine: ['Korean', 'Spicy stir-fried octopus', 'Korean pub'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  matchandeul: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Pork belly', 'Cold noodles'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  kkeutdon: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Pork belly', 'Beef'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  hyundaigalbi: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Beef galbi', 'Cold noodles'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  jejuomakase: { type: 'Restaurant', cuisine: ['Korean', 'Omakase', 'Sashimi', 'Sushi'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  eunasu: { type: 'Restaurant', cuisine: ['Korean', 'Ganjang gejang', 'Marinated crab', 'Stew'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  sigoljib: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Charcoal grill', 'Stew'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  tete: { type: 'Restaurant', cuisine: ['Korean', 'Korean street food', 'Tteokbokki', 'Kimbap'], country: 'VN', currency: 'VND', og: 'img/rose.jpg' },
  suwonyang: { type: 'Restaurant', cuisine: ['Korean', 'Lamb BBQ', 'Lamb skewers', 'Chinese'], country: 'VN', currency: 'VND', og: 'img/lambribs.jpg' },
  suwonhanoi: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Beef', 'Pork'], country: 'VN', currency: 'VND', og: 'img/samgyeop.jpg' },
  samwonjeong: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Galbi', 'Beef'], country: 'VN', currency: 'VND', og: 'img/nakji.jpg' },
  donori: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork belly', 'Duck'], country: 'VN', currency: 'VND', og: 'img/jumulleok.jpg' },
  doya: { type: 'Restaurant', cuisine: ['Korean-Chinese', 'Chinese', 'Noodles', 'Jjamppong', 'Jjajangmyeon'], country: 'VN', currency: 'VND', og: 'img/jjamppong.jpg' },
  andong: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Gopchang', 'Beef'], country: 'VN', currency: 'VND', og: 'img/gopchang-modum.jpg' },
  yukdaejang: { type: 'Restaurant', cuisine: ['Korean', 'Yukgaejang', 'Korean Soup', 'Bossam'], country: 'VN', currency: 'VND', og: 'img/yukgaejang.jpg' },
  mokgumeong: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork Belly', 'Naengmyeon'], country: 'VN', currency: 'VND', og: 'img/samgyeop.jpg' },
  horangi: { type: 'Restaurant', cuisine: ['Korean', 'Pork Cutlet', 'Fried Chicken', 'Rice Bowl'], country: 'VN', currency: 'VND', og: 'img/cheese-katsu.jpg' },
  myungheewon: { type: 'Restaurant', cuisine: ['Korean-Chinese', 'Chinese', 'Noodles', 'Jjajangmyeon', 'Jjamppong'], country: 'VN', currency: 'VND', og: 'img/jjajang.jpg' },
  honggang: { type: 'Restaurant', cuisine: ['Korean-Chinese', 'Chinese', 'Noodles', 'Jjajangmyeon', 'Jjamppong'], country: 'VN', currency: 'VND', og: 'img/jjajang.jpg' },
  kkochimacha: { type: 'BarOrPub', cuisine: ['Korean', 'Skewers', 'Grilled Chicken', 'Anju'], country: 'VN', currency: 'VND', og: 'img/moodeum.jpg' },
  thesiktak: { type: 'Restaurant', cuisine: ['Korean', 'Japanese', 'Sashimi', 'Sushi', 'Seafood'], country: 'VN', currency: 'VND', og: 'img/moodeum_sashimi.jpg' },
  onban: { type: 'Restaurant', cuisine: ['Korean', 'Gomtang', 'Hot Pot', 'Buckwheat Noodles'], country: 'VN', currency: 'VND', og: 'img/gomtang.jpg' },
  ilryu: { type: 'Restaurant', cuisine: ['Korean', 'Sashimi', 'Seafood'], country: 'VN', currency: 'VND', og: 'img/moduem.jpg' },
  mereumil: { type: 'Restaurant', cuisine: ['Korean', 'Noodles', 'Soba'], country: 'VN', currency: 'VND', og: 'img/naeng.jpg' },
  jenniemom: { type: 'Restaurant', cuisine: ['Vietnamese', 'Bún chả', 'Noodles'], country: 'VN', currency: 'VND', og: 'img/buncha.jpg' },
  saeugongjang: { type: 'Restaurant', cuisine: ['Korean', 'Seafood', 'Shrimp'], country: 'VN', currency: 'VND', og: 'img/salt.jpg' },
  poomba: { type: 'BarOrPub', cuisine: ['Korean', 'Korean pancakes', 'Skewers'], country: 'VN', currency: 'VND', og: 'img/jeon-a.jpg' },
  korilla: { type: 'BarOrPub', cuisine: ['Korean', 'Korean fried chicken', 'Craft beer'], country: 'VN', currency: 'VND', og: 'img/tteokbokki.jpg' },
  cheonguk: { type: 'Restaurant', cuisine: ['Korean', 'Samgyetang', 'Galbitang'], country: 'VN', currency: 'VND', og: 'img/jeonbok-samgyetang.jpg' },
  kobul: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Bulgogi'], country: 'VN', currency: 'VND', og: 'img/mulnaengmyeon.jpg' },
  hwanggeumseong: { type: 'Restaurant', cuisine: ['Korean Chinese', 'Chinese', 'Noodles'], country: 'VN', currency: 'VND', og: 'img/mapa-dubu.jpg' },
  andongjip: { type: 'Restaurant', cuisine: ['Korean', 'Soup', 'Stew'], country: 'VN', currency: 'VND', og: 'img/gamjatang.jpg' },
  sageori: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork Ribs'], country: 'VN', currency: 'VND', og: 'img/deungalbi.jpg' },
  seongjeo: { type: 'Restaurant', cuisine: ['Korean', 'Pork Soup', 'Sundae'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  jungsung: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Seafood'], country: 'VN', currency: 'VND', og: 'img/yukhoe.jpg' },
  torei: { type: 'Restaurant', cuisine: ['Japanese', 'Izakaya', 'Yakitori'], country: 'VN', currency: 'VND', og: 'img/yakitori.jpg' },
  shangla: { type: 'Restaurant', cuisine: ['Chinese', 'Sichuan', 'Korean'], country: 'VN', currency: 'VND', og: 'img/malaxiangguo.jpg' },
  smile: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork BBQ'], country: 'VN', currency: 'VND', og: 'img/daepae.jpg' },
  chachacha: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Beef', 'Pork belly'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  yonggalbi: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Galbi', 'Unlimited galbi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  seoulbrothers: { type: 'Restaurant', cuisine: ['Korean', 'Korean pub', 'Fried chicken', 'Anju'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  texasbbq:     { type: 'Restaurant', cuisine: ['American', 'Texas BBQ', 'Smoked meat', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  gaonjae:      { type: 'Restaurant', cuisine: ['Korean', 'Seafood', 'Hot pot', 'Korean set meals'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  palgakdo:     { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Charcoal grilled chicken', 'Dakgalbi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  galbiroman:   { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Buffet', 'Galbi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  hwajeong:     { type: 'Restaurant', cuisine: ['Korean', 'Jokbal', 'Bossam'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  doncook:      { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Hot pot', 'Haejang-guk'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  warawara:     { type: 'Restaurant', cuisine: ['Korean', 'Japanese', 'Seafood', 'Sashimi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  hoolala:      { type: 'Restaurant', cuisine: ['Korean', 'Fried chicken', 'Charcoal BBQ chicken', 'Pub'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  gumigwan:     { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Stews'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  tojeong:      { type: 'Restaurant', cuisine: ['Korean', 'Samgyetang', 'Ginseng chicken soup', 'Galbitang'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  basakchicken: { type: 'BarOrPub', cuisine: ['Korean', 'Korean pub', 'Fried chicken', 'Korean snack food'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  golbaengi:    { type: 'BarOrPub', cuisine: ['Korean', 'Korean pub', 'Sea snail', 'Fried chicken'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  jamaedang:    { type: 'Restaurant', cuisine: ['Korean', 'Korean course', 'Seafood', 'Skate', 'Korean BBQ'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  studioan:     { type: 'LocalBusiness', noMenu: true, country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  cheong:       { type: 'Restaurant', cuisine: ['Korean-Chinese', 'Chinese', 'Korean', 'Noodles'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  joseon:       { type: 'Restaurant', cuisine: ['Korean', 'Gamjatang', 'Braised pork neck bones', 'Set menus'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  namme:        { type: 'Restaurant', cuisine: ['Korean', 'Sulsang', 'Kimchi jjim', 'Osam bulgogi', 'Gamjatang'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  inyeon:       { type: 'Restaurant', cuisine: ['Korean', 'Jokbal', 'Pork feet', 'Bossam', 'Korean BBQ'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  naegohyang:   { type: 'Restaurant', cuisine: ['Korean', 'Soondae-guk', 'Pork soup'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  yukdeok:      { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Aged pork', 'Smoked duck'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  sujeong:      { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Beef offal', 'Gopchang'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  kkotdwaeji:   { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork belly', 'Stews'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  badasho:      { type: 'Restaurant', cuisine: ['Korean', 'Seafood', 'Sashimi'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  donamdong:    { type: 'Restaurant', cuisine: ['Korean', 'Korean stew', 'Pancakes', 'Bar snacks'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  mujigae:      { type: 'Restaurant', cuisine: ['Korean', 'Korean street food', 'Sushi', 'Snacks'], country: 'VN', currency: 'VND', og: 'img/hero.jpg' },
  haru:         { type: 'Restaurant', cuisine: ['Japanese', 'Izakaya', 'Omakase', 'Sushi'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  phothin:      { type: 'Restaurant', cuisine: ['Vietnamese', 'Pho', 'Noodles'], country: 'VN', currency: 'VND' },
  chibaengi:    { type: 'Restaurant', cuisine: ['Korean', 'Korean Fried Chicken', 'Pub'], country: 'VN', currency: 'VND', naver: '75034e35cb9a0796e18c8813a4247a29e24b28ec' },
  samwon:       { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  bangatgan:    { type: 'Restaurant', cuisine: ['Korean', 'Korean Pub', 'Pocha'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  chuam:        { type: 'Restaurant', cuisine: ['Korean', 'Korean Herbal Cuisine', 'Seafood'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  eonnine:      { type: 'Restaurant', cuisine: ['Korean', 'Noodles', 'Gimbap'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  ureong:       { type: 'Restaurant', cuisine: ['Korean', 'Ssambap', 'Bibimbap'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  goodday:      { type: 'Restaurant', cuisine: ['Korean', 'Gimbap', 'Korean street food'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  lacherie:     { type: 'CafeOrCoffeeShop', cuisine: ['Coffee', 'Vietnamese coffee', 'Bingsu'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  snackshack:   { type: 'BarOrPub', cuisine: ['American', 'Burgers', 'Mexican', 'Craft beer'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  holoi:        { type: 'Restaurant', cuisine: ['Vietnamese', 'Pho', 'Beef noodle soup'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  ijang:        { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Charcoal grill'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  baba:         { type: 'BarOrPub', cuisine: ['Korean', 'Korean pub', 'Pizza', 'Cocktails', 'Craft beer'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  orimyeongga:  { type: 'Restaurant', cuisine: ['Korean', 'Duck', 'Gamjatang', 'Bossam'], country: 'VN', currency: 'VND', og: 'img/store.jpg' },
  daehansangho: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Pork'], country: 'VN', currency: 'VND', og: 'img/grill.jpg' },
  kangnammyeonok: { type: 'Restaurant', cuisine: ['Korean', 'Cold Noodles', 'Korean BBQ'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  jinmi: { type: 'Restaurant', cuisine: ['Korean', 'Stew', 'Soup', 'Anju'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  bacninhbanjeom: { type: 'Restaurant', cuisine: ['Korean-Chinese', 'Jjajangmyeon', 'Jjamppong'], country: 'VN', currency: 'VND', og: 'img/jjajangmyeon.jpg' },
  oshima: { type: 'Restaurant', cuisine: ['Japanese', 'Yakiniku', 'Wagyu'], country: 'VN', currency: 'VND', og: 'img/sirloin.jpg' },
  ttomoise: { type: 'Restaurant', cuisine: ['Korean', 'Hangover Soup', 'Gukbap', 'Korean BBQ'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  smilebn: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Grill'], country: 'VN', currency: 'VND', og: 'img/bokkeum.jpg' },
  ganghodong: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Beef', 'Pork'], country: 'VN', currency: 'VND', og: 'img/lagalbi.jpg' },
  sangdiegopizza: { type: 'Restaurant', cuisine: ['Western', 'Pizza', 'Steak', 'Pasta', 'BBQ Ribs'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  dabangchicken: { type: 'Restaurant', cuisine: ['Korean', 'Fried Chicken', 'Pizza'], country: 'VN', currency: 'VND', og: 'img/fried.jpg' },
  fujiro: { type: 'Restaurant', cuisine: ['Japanese', 'Tonkatsu', 'Curry Rice'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  okonomiyakimiyakoya: { type: 'Restaurant', cuisine: ['Japanese', 'Okonomiyaki', 'Monjayaki', 'Teppanyaki'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  sumibaozi: { type: 'Restaurant', cuisine: ['Japanese', 'Yakitori', 'Izakaya'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  jeilnaengsam: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork Belly'], country: 'VN', currency: 'VND', og: 'img/p1.jpg' },
  quananngonhdt: { type: 'Restaurant', cuisine: ['Vietnamese', 'Hotpot', 'Seafood'], country: 'VN', currency: 'VND', og: 'img/banhxeo.jpg' },
  nolowachicken: { type: 'Restaurant', cuisine: ['Korean', 'Fried Chicken', 'Korean Snacks'], country: 'VN', currency: 'VND', og: 'img/fried.jpg' },
  bunchadakkim: { type: 'Restaurant', cuisine: ['Vietnamese', 'Bun Cha', 'Spring Rolls'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  chibaengimin: { type: 'Restaurant', cuisine: ['Korean', 'Korean Fried Chicken', 'Korean Chinese', 'Pub'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  donchicken: { type: 'Restaurant', cuisine: ['Korean', 'Fried Chicken', 'Pizza'], country: 'VN', currency: 'VND', og: 'img/fried.jpg' },
  pigwing: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Grill'], country: 'VN', currency: 'VND', og: 'img/samgyeop.jpg' },
  sanhoanago: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Grilled Eel'], country: 'VN', currency: 'VND', og: 'img/anago.jpg' },
  hwadam: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Beef'], country: 'VN', currency: 'VND', og: 'img/beef-set.jpg' },
  heungbi: { type: 'Restaurant', cuisine: ['Korean', 'Set Meal', 'Stew'], country: 'VN', currency: 'VND', og: 'img/budae.jpg' },
  dungcua: { type: 'Restaurant', cuisine: ['Seafood', 'Lobster', 'King Crab', 'Sashimi'], country: 'VN', currency: 'VND', og: 'img/kingcrab.jpg' },
  osaka: { type: 'Restaurant', cuisine: ['Japanese', 'Yakiniku', 'Sashimi', 'Sushi'], country: 'VN', currency: 'VND', og: 'img/sushi.jpg' },
  mikadosushi: { type: 'Restaurant', cuisine: ['Japanese', 'Sushi', 'Conveyor Belt Sushi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  rumor: { type: 'BarOrPub', cuisine: ['Korean', 'Pizza', 'Fried Chicken', 'Steak', 'Craft Beer'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  highba23: { type: 'BarOrPub', cuisine: ['Pub', 'Craft Beer', 'Korean', 'Western'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  obcchicken: { type: 'Restaurant', cuisine: ['Korean', 'Chicken', 'Pub'], country: 'VN', currency: 'VND', og: 'img/blackalio.jpg' },
  pizzapub: { type: 'Restaurant', cuisine: ['Pizza', 'Korean', 'Chicken', 'Spaghetti'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  veteranhoankiem: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Wagyu'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  phothanh: { type: 'Restaurant', cuisine: ['Vietnamese', 'Pho', 'Noodles'], country: 'VN', currency: 'VND', og: 'img/sotvang.jpg' },
  yosakura: { type: 'Restaurant', cuisine: ['Japanese', 'Gyukatsu', 'Unagi'], country: 'VN', currency: 'VND', og: 'img/yosakura-gyukatsu.jpg' },
  unatoto: { type: 'Restaurant', cuisine: ['Japanese', 'Izakaya', 'Eel', 'Yakitori', 'Sashimi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  nikusho: { type: 'Restaurant', cuisine: ['Japanese', 'Yakiniku', 'Wagyu', 'Steak'], country: 'VN', currency: 'VND', og: 'img/yukke.jpg' },
  phoquanbo: { type: 'Restaurant', cuisine: ['Vietnamese', 'Phở', 'Beef'], country: 'VN', currency: 'VND', og: 'img/tai.jpg' },
  zijincheng: { type: 'Restaurant', cuisine: ['Chinese', 'Korean-Chinese', 'Jajangmyeon', 'Jjamppong'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  midam: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Pork Belly'], country: 'VN', currency: 'VND', og: 'img/kkot-samgyeopsal.jpg' },
  arirang: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Hot Pot'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  nangmangui: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Beef'], country: 'VN', currency: 'VND', og: 'img/wagyu.jpg' },
  sosobunsik: { type: 'Restaurant', cuisine: ['Korean', 'Kimbap', 'Tteokbokki', 'Snack'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  sunhuine: { type: 'Restaurant', cuisine: ['Korean', 'BBQ', 'Hot Pot'], country: 'VN', currency: 'VND', og: 'img/yukhoe.jpg' },
  soolzip: { type: 'BarOrPub', cuisine: ['Korean', 'Pub', 'Fried Chicken'], country: 'VN', currency: 'VND', og: 'img/chicken.jpg' },
  solga: { type: 'Restaurant', cuisine: ['Korean', 'BBQ', 'Galbi'], country: 'VN', currency: 'VND', og: 'img/f26.jpg' },
  mokhyang: { type: 'Restaurant', cuisine: ['Korean', 'Korean BBQ', 'Hot Pot'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  gisasikdang: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Hot Pot'], country: 'VN', currency: 'VND', og: 'img/samgyeop.jpg' },
  seochobbq: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue', 'Beef Tripe'], country: 'VN', currency: 'VND', og: 'img/gopchang.jpg' },
  sonjeongbossam: { type: 'Restaurant', cuisine: ['Korean', 'Bossam'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  sodam: { type: 'Restaurant', cuisine: ['Korean', 'Hotpot'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  cheersbia: { type: 'Restaurant', cuisine: ['Korean', 'Pub'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  honggane: { type: 'Restaurant', cuisine: ['Korean', 'Hot pot'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  naegohyangbn: { type: 'Restaurant', cuisine: ['Korean', 'Sundae soup'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  milakggochi: { type: 'Restaurant', cuisine: ['Korean', 'Skewers'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  janggunziptrunghoa: { type: 'Restaurant', cuisine: ['Korean', 'BBQ'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  gyeyeulxa: { type: 'Restaurant', cuisine: ['Korean', 'Chicken'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  ggoltong: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  nodaknodak: { type: 'Restaurant', cuisine: ['Korean', 'Fried Chicken'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  seoulsottukkeung: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  yewon: { type: 'Restaurant', cuisine: ['Korean', 'Chinese'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  chosim: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  pizza4psauco: { type: 'Restaurant', cuisine: ['Italian', 'Pizza'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  olivenbasil: { type: 'Restaurant', cuisine: ['Italian', 'Pizza'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  maiibistro: { type: 'Restaurant', cuisine: ['Korean', 'Vietnamese'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  chopstayho: { type: 'Restaurant', cuisine: ['American', 'Burgers'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  daepaelang: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  namsansundaeguk: { type: 'Restaurant', cuisine: ['Korean', 'Sundae soup'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  mailgukbap: { type: 'Restaurant', cuisine: ['Korean', 'Rice soup'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  kimbapcafe: { type: 'Restaurant', cuisine: ['Korean', 'Snack Bar'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  okukochicken: { type: 'Restaurant', cuisine: ['Korean', 'Chicken'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  bun: { type: 'Restaurant', cuisine: ['Vietnamese'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  histeak: { type: 'Restaurant', cuisine: ['Steakhouse', 'Western'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  doyajijumak: { type: 'Restaurant', cuisine: ['Korean', 'Jokbal'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  nhangnuong: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  meatplusbn: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  jobakshinseoho: { type: 'Restaurant', cuisine: ['Korean', 'Pork Trotters'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  yukgap: { type: 'Restaurant', cuisine: ['Korean', 'Pork BBQ'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  onisushi: { type: 'Restaurant', cuisine: ['Japanese', 'Sushi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  mugunghwa: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  yeunkyung: { type: 'Restaurant', cuisine: ['Korean', 'Chinese'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  cocoichibanya: { type: 'Restaurant', cuisine: ['Japanese', 'Curry'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  jinrobbqbn: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  koala84: { type: 'Restaurant', cuisine: ['Korean', 'Chicken'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  banjiu: { type: 'Restaurant', cuisine: ['Korean', 'Noodles'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  seokjeong: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  tablestar: { type: 'Restaurant', cuisine: ['Korean', 'Italian'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  hanwadam: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  tantannoodles: { type: 'Restaurant', cuisine: ['Korean', 'Noodles'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  fourseasons: { type: 'Restaurant', cuisine: ['Korean', 'Bar food'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  sakurasushi: { type: 'Restaurant', cuisine: ['Japanese', 'Sushi'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  nihontantanramen: { type: 'Restaurant', cuisine: ['Korean', 'Japanese'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  baekjaewon: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  ibierocraftbeer: { type: 'Restaurant', cuisine: ['Korean', 'Craft Beer'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  hongchuncheon: { type: 'Restaurant', cuisine: ['Korean', 'Dakgalbi'], country: 'VN', currency: 'VND', og: 'img/logo.png' },
  migadam: { type: 'Restaurant', cuisine: ['Korean', 'Chinese'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  joseonok: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  huongduong: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  hallagung: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  baekjegalbi: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  buncha27: { type: 'Restaurant', cuisine: ['Vietnamese', 'Bun Cha', 'Yogurt'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  sonamuyp: { type: 'Restaurant', cuisine: ['Korean', 'Chinese'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
  baekdonbuffet: { type: 'Restaurant', cuisine: ['Korean', 'Barbecue'], country: 'VN', currency: 'VND', og: 'img/sign.jpg' },
};

const today = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nm = (o, l) => (o == null ? '' : typeof o === 'string' ? o : o[l] || o.en || o.ko || o.vi || '');
const uniq = (a) => [...new Set(a.filter(Boolean))];

function priceOf(it) {
  if (typeof it.price === 'number') return it.price;
  if (it.sizes) return it.sizes[0][1];
  if (it.prices) return it.prices[0];
  return null;
}

function block(lines) { return `<!-- seo:start (tools/seo.mjs 가 만듦, 직접 고치지 말 것) -->\n${lines.join('\n')}\n<!-- seo:end -->`; }

// 내용이 같으면(줄바꿈 차이만 있어도) 쓰지 않는다 — 안 바뀐 가게 파일까지 수백 개 바뀌던 문제(2026-10-30)
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null);
function writeIfChanged(file, s) {
  if (read(file) === s) return false;
  writeFileSync(file, s);
  return true;
}
// 사이트맵 날짜: 그 페이지가 실제로 바뀐 날만 오늘로, 아니면 원래 날짜를 그대로 둔다
const lastmodOf = (file, loc) => {
  const s = read(file) || '';
  const i = s.indexOf(`<loc>${loc}</loc><lastmod>`);
  return i < 0 ? null : s.slice(i).match(/<lastmod>([^<]+)/)[1];
};

function inject(file, html) {
  // 윈도우 PC는 CRLF로 내려받으므로 LF로 맞춘다
  let s = read(file);
  s = s.replace(/\n?<!-- seo:start[\s\S]*?<!-- seo:end -->/, '');
  s = s.replace('</head>', `${html}\n</head>`);
  return writeIfChanged(file, s);
}

const ONLY = process.argv.slice(2);
for (const s of ONLY) if (!SHOPS[s]) { console.error(`seo.mjs 의 SHOPS 에 없는 가게: ${s}`); process.exit(1); }
const shopUrls = [], shopMod = {};
for (const [shop, cfg] of Object.entries(SHOPS)) {
  const dir = `${ROOT}/restaurants/${shop}`;
  if (ONLY.length && !ONLY.includes(shop)) {
    // 다른 가게는 건드리지 않는다(2026-11-11 배포 멈춤 건: 뒤 가게를 만들 때 앞 가게 파일이 바뀌어 남음)
    const u = `https://${shop}.${DOMAIN}/`;
    shopUrls.push(u);
    shopMod[u] = lastmodOf(`${dir}/sitemap.xml`, u) || lastmodOf(`${ROOT}/sales/sitemap.xml`, u) || today;
    continue;
  }
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(`${dir}/menu.js`, 'utf8'), ctx);
  const R = ctx.window.RESTAURANT, MENU = ctx.window.MENU || [];
  const url = `https://${shop}.${DOMAIN}/`;
  shopUrls.push(url);
  const html = readFileSync(`${dir}/index.html`, 'utf8');
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || shop;
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const brand = typeof R.brand === 'string' ? R.brand : [R.brand.ko, R.brand.en].filter(Boolean).join(' ');
  const phone = cfg.phone === false ? null : R.phone || (R.phones || [])[0] || (R.contacts || [])[0]?.tel;

  const ld = { '@context': 'https://schema.org', '@type': cfg.type, name: brand, url };
  if (R.address) ld.address = { '@type': 'PostalAddress', streetAddress: R.address, addressCountry: cfg.country };
  if (phone) ld.telephone = phone.replace(/\s/g, '');
  ld.image = `${url}${cfg.og || 'print/sns-square.png'}`;
  if (cfg.cuisine) ld.servesCuisine = cfg.cuisine;
  if (R.mapUrl) ld.hasMap = R.mapUrl;
  const sections = MENU.map((cat) => ({
    '@type': 'MenuSection',
    name: nm(cat.name, 'en'),
    hasMenuItem: cat.items.map((it) => {
      const item = { '@type': 'MenuItem', name: nm(it.name, 'en') };
      const alt = uniq(['ko', 'vi', 'zh', 'ja'].map((l) => nm(it.name, l))).filter((x) => x !== item.name);
      if (alt.length) item.alternateName = alt;
      const p = priceOf(it);
      if (p != null) item.offers = { '@type': 'Offer', price: p, priceCurrency: cfg.currency };
      return item;
    }),
  }));
  if (cfg.type === 'Store') {
    ld.hasOfferCatalog = { '@type': 'OfferCatalog', name: brand, itemListElement: sections.map((s) => ({ '@type': 'OfferCatalog', name: s.name, itemListElement: s.hasMenuItem.map((i) => ({ '@type': 'Offer', itemOffered: { '@type': 'Product', name: i.name, alternateName: i.alternateName }, price: i.offers?.price, priceCurrency: cfg.currency })) })) };
  } else if (!cfg.noMenu) {
    ld.hasMenu = { '@type': 'Menu', name: `${brand} menu`, inLanguage: ['ko', 'en', 'zh', 'ja', 'vi'], hasMenuSection: sections };
  }

  const changed = inject(`${dir}/index.html`, block([
    `<link rel="canonical" href="${url}">`,
    cfg.naver ? `<meta name="naver-site-verification" content="${cfg.naver}">` : '',
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    desc ? `<meta property="og:description" content="${esc(desc)}">` : '',
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${url}${cfg.og || 'print/sns-square.png'}">`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean)));
  writeIfChanged(`${dir}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
  const mod = (!changed && lastmodOf(`${dir}/sitemap.xml`, url)) || today;
  shopMod[url] = mod;
  writeIfChanged(`${dir}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url}</loc><lastmod>${mod}</lastmod></url>\n</urlset>\n`);
  if (changed) console.log(`${shop}: ${sections.reduce((n, s) => n + s.hasMenuItem.length, 0)}개 메뉴 → JSON-LD 바뀜, sitemap 날짜 ${mod}`);
}

// 소개서·가게 찾기 (qrmenuasia.com): 전체 사이트맵 하나로 모든 가게를 함께 알린다
const sales = `${ROOT}/sales`;
const main = `https://${DOMAIN}/`;
const salesChanged = ONLY.length ? false : inject(`${sales}/index.html`, block([
  `<link rel="canonical" href="${main}">`,
  `<meta name="naver-site-verification" content="373cad11eece55044bada0b3b79a8f55a2b8e00c">`, // 네이버 서치어드바이저 소유 확인 (지우지 말 것)
  `<meta property="og:type" content="website">`,
  `<meta property="og:url" content="${main}">`,
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'QR Menu Asia', url: main })}</script>`,
]));
const all = [main, `${main}stores/`, ...shopUrls]; // 사장님 자료실 guide/ 는 숨김 동안 뺌(2026-12-04, 정식 공개 때 다시 넣기)
writeIfChanged(`${sales}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /owner/\nDisallow: /report/\nDisallow: /api/\nSitemap: ${main}sitemap.xml\n`);
const salesMod = (u) => shopMod[u] || (!salesChanged && lastmodOf(`${sales}/sitemap.xml`, u)) || today;
writeIfChanged(`${sales}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((u) => `  <url><loc>${u}</loc><lastmod>${salesMod(u)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`sales: 전체 사이트맵 ${all.length}개 주소 → ${main}sitemap.xml`);
if (!existsSync(`${sales}/stores/index.html`)) console.log('주의: sales/stores/index.html 없음');
