// This page contains no analytics, authentication or Firebase SDK calls.
const copy = {
 en: {
  language:"Language",title:"Account and data requests",intro:"Orbita is a personal planner. Contact our support team for account deletion, privacy questions or parental approval for cloud access.",
  unavailable:"This contact pathway is not configured yet. This preview does not accept requests.",
  available:"Support requests are reviewed after we verify account ownership. Sending an email is a request, not confirmation of deletion.",
  deleteTitle:"Request account and data deletion",deleteInfo:"Contact us from the email used for your Orbita account. We will ask you to confirm ownership before making irreversible changes.",
  deleteDetails:"When a verified deletion request is completed, it concerns the Orbita account and associated cloud plan, except records that must legitimately be retained. Your Google account, local guest plan and downloaded backups are separate. You can export your plan in Settings before requesting deletion.",
  deleteLink:"Request account deletion",parentTitle:"Parent or guardian requests",parentInfo:"Teenagers can use Orbita's guest planner without creating an account. Parents or guardians can contact us about requirements and possible approval for cloud access.",
  parentDetails:"Do not include a child's ID, birth certificate, health details or other sensitive records in an initial email. We will explain the approved verification process, if available.",
  parentLink:"Ask about cloud access",privacyTitle:"Access, correction and other privacy requests",privacyInfo:"Contact support to request information, correct data or exercise other applicable privacy rights.",
  privacyLink:"Contact privacy support",safe:"Never email passwords, verification codes, access tokens or private keys. Do not attach your planning or wellbeing records unless we have agreed on a secure process.",back:"Back to Orbita",legal:"Privacy and legal information",
  deleteSubject:"Orbita account deletion request",parentSubject:"Orbita parental approval question",privacySubject:"Orbita privacy request",
  deleteBody:"I would like to request deletion of my Orbita account and associated data. Please tell me how to verify ownership securely.",
  parentBody:"I would like information about the parent or guardian approval process for Orbita cloud access.",
  privacyBody:"I have a privacy question regarding Orbita. Please let me know the secure next steps."
 },
 ru: {
  language:"Язык",title:"Аккаунт и запросы по данным",intro:"Orbita — персональный планировщик. Обратитесь в поддержку по вопросам удаления аккаунта, приватности или родительского согласия для облака.",
  unavailable:"Контакт ещё не настроен. Эта предварительная версия страницы не принимает запросы.",
  available:"Запрос рассматривается после проверки владельца аккаунта. Отправка письма не является подтверждением удаления.",
  deleteTitle:"Запросить удаление аккаунта и данных",deleteInfo:"Напишите с электронной почты, связанной с аккаунтом Orbita. Перед необратимыми действиями мы попросим подтвердить владение аккаунтом.",
  deleteDetails:"При фактическом исполнении проверенного запроса удаление касается аккаунта Orbita и связанного облачного плана, кроме сведений, которые законно необходимо сохранить. Google-аккаунт, локальный гостевой план и скачанные резервные копии независимы. Перед запросом можно экспортировать план в настройках.",
  deleteLink:"Запросить удаление",parentTitle:"Запросы родителей и опекунов",parentInfo:"Подростки могут пользоваться гостевым планировщиком Orbita без аккаунта. Родители и опекуны могут обратиться к нам, чтобы уточнить условия и возможность облачного доступа.",
  parentDetails:"Не прикладывайте к первому письму удостоверение личности ребёнка, свидетельство о рождении, сведения о здоровье и другие чувствительные данные. Мы сообщим о согласованном способе проверки, если он доступен.",
  parentLink:"Узнать об облачном доступе",privacyTitle:"Доступ, исправление и другие запросы приватности",privacyInfo:"Обратитесь в поддержку, чтобы запросить сведения, исправить данные или воспользоваться другими применимыми правами.",
  privacyLink:"Связаться по вопросу приватности",safe:"Никогда не отправляйте пароли, коды подтверждения, токены доступа и приватные ключи. Не прикладывайте планы или записи о самочувствии без согласованного безопасного способа передачи.",back:"Вернуться в Orbita",legal:"Приватность и правовая информация",
  deleteSubject:"Orbita — запрос удаления аккаунта",parentSubject:"Orbita — вопрос о родительском согласии",privacySubject:"Orbita — запрос по приватности",
  deleteBody:"Я хочу запросить удаление моего аккаунта Orbita и связанных данных. Подскажите, как безопасно подтвердить владение аккаунтом.",
  parentBody:"Прошу сообщить, как родитель или опекун может согласовать облачный доступ к Orbita.",
  privacyBody:"У меня есть вопрос по приватности Orbita. Подскажите безопасный порядок действий."
 },
 uz: {
  language:"Til",title:"Akkaunt va ma’lumot so‘rovlari",intro:"Orbita shaxsiy rejalashtiruvchidir. Akkauntni o‘chirish, maxfiylik yoki bulutga kirish uchun ota-ona roziligi haqida yordam xizmatiga murojaat qiling.",
  unavailable:"Aloqa hali sozlanmagan. Bu ko‘rib chiqish sahifasi so‘rovlarni qabul qilmaydi.",
  available:"So‘rov akkaunt egasi tekshirilgach ko‘rib chiqiladi. Xat yuborish o‘chirish tasdig‘i emas.",
  deleteTitle:"Akkaunt va ma’lumotlarni o‘chirishni so‘rash",deleteInfo:"Orbita akkauntingizga bog‘langan elektron pochta orqali murojaat qiling. Qaytarib bo‘lmaydigan harakatlardan oldin egalikni tasdiqlashingizni so‘raymiz.",
  deleteDetails:"Tekshirilgan o‘chirish so‘rovi bajarilganda, bu Orbita akkaunti va unga bog‘liq bulut rejasiga tegishli, qonuniy saqlanishi zarur yozuvlar bundan mustasno. Google akkaunti, mehmon rejasi va yuklangan zaxira fayllari alohida. Oldin sozlamalarda rejangiz nusxasini yuklab olishingiz mumkin.",
  deleteLink:"O‘chirishni so‘rash",parentTitle:"Ota-ona va vasiy so‘rovlari",parentInfo:"O‘smirlar Orbita mehmon rejimidan akkauntsiz foydalanishi mumkin. Ota-ona yoki vasiy bulutga kirish shartlari haqida murojaat qilishi mumkin.",
  parentDetails:"Birinchi xatda bolaning shaxsini tasdiqlovchi hujjat, tug‘ilganlik guvohnomasi, sog‘liq yoki boshqa maxfiy ma’lumotlarni yubormang. Tasdiqlangan tekshiruv tartibi mavjud bo‘lsa, uni tushuntiramiz.",
  parentLink:"Bulutga kirish haqida so‘rash",privacyTitle:"Kirish, tuzatish va boshqa maxfiylik so‘rovlari",privacyInfo:"Ma’lumot olish, tuzatish yoki boshqa tegishli maxfiylik huquqlari uchun yordam xizmatiga murojaat qiling.",
  privacyLink:"Maxfiylik bo‘yicha aloqa",safe:"Parollar, tasdiqlash kodlari, kirish tokenlari yoki maxfiy kalitlarni yubormang. Xavfsiz usul kelishilmaguncha reja yoki salomatlik qaydlarini biriktirmang.",back:"Orbita’ga qaytish",legal:"Maxfiylik va huquqiy ma’lumot",
  deleteSubject:"Orbita akkauntini o‘chirish so‘rovi",parentSubject:"Orbita ota-ona roziligi haqida so‘rov",privacySubject:"Orbita maxfiylik so‘rovi",
  deleteBody:"Orbita akkauntim va bog‘liq ma’lumotlarni o‘chirishni so‘rayman. Egalikni xavfsiz tasdiqlash tartibini tushuntiring.",
  parentBody:"Orbita bulutiga kirish uchun ota-ona yoki vasiy roziligi tartibi haqida ma’lumot so‘rayman.",
  privacyBody:"Orbita maxfiyligi haqida savolim bor. Xavfsiz keyingi qadamlarni tushuntiring."
 }
};
const lang = document.getElementById("language");
try { const saved=localStorage.getItem("orbit-language");if(Object.hasOwn(copy,saved))lang.value=saved; } catch {}
function renderSupport() {
  const l=Object.hasOwn(copy,lang.value)?lang.value:"en", c=copy[l], email=orbitaSupportEmail();
  document.documentElement.lang=l;
  document.title="Orbita — "+c.title;
  const fields={
    "language-label":"language","title":"title","intro":"intro",
    "delete-title":"deleteTitle","delete-info":"deleteInfo","delete-details":"deleteDetails","delete-link":"deleteLink",
    "parent-title":"parentTitle","parent-info":"parentInfo","parent-details":"parentDetails","parent-link":"parentLink",
    "privacy-title":"privacyTitle","privacy-info":"privacyInfo","privacy-link":"privacyLink","safe-data":"safe","back":"back","legal":"legal"
  };
  for(const [id,key] of Object.entries(fields))document.getElementById(id).textContent=c[key];
  document.getElementById("availability").textContent=email?c.available:c.unavailable;
  const emailLink = document.getElementById("email-link");
  document.getElementById("support-address").hidden = !email;
  emailLink.textContent = email;
  if(email) emailLink.href = "mailto:" + email;
  else emailLink.removeAttribute("href");
  for(const [id,subject,body] of [["delete-link","deleteSubject","deleteBody"],["parent-link","parentSubject","parentBody"],["privacy-link","privacySubject","privacyBody"]]){
    const a=document.getElementById(id);
    a.hidden=!email;
    if(email)a.href="mailto:"+email+"?subject="+encodeURIComponent(c[subject])+"&body="+encodeURIComponent(c[body]);
    else a.removeAttribute("href");
  }
}
lang.addEventListener("change",() => {
  renderSupport();
  try { localStorage.setItem("orbit-language",document.documentElement.lang); } catch {}
});
renderSupport();
