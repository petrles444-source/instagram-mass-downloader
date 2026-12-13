# Описания для карточки Chrome Web Store — 7 языков

Один файл: краткое описание (≤132 знака) и полное (≤16 000 знаков) на каждом языке.
Тексты копируются в Dev Console как есть. Счётчики и лимиты проверяются скриптом
`check-descriptions.mjs`, цифры в конце файла — его вывод, а не оценка на глаз.

Правила, по которым написано:

- философия идёт первым абзацем, до списка возможностей;
- исследование десяти расширений — без названий: чужие продукты не упоминаются,
  претензии не персональные;
- списков ключевых слов нет, повторов одного слова — минимум (за это был отказ у 3D-загрузчика);
- слово «бесплатно» не используется ни разу: вместо него «без рекламы, подписок и платежей»;
- ссылка на репозиторий одна, в конце.

---

## English

Этот язык карточки выбирается по умолчанию.

### Short description (≤132 characters)

```
Mass-save photos and videos from Instagram posts you can access. No ads, no payments, no data collection.
```

### Detailed description

```
My philosophy is simple: a tool should do the whole job, not ask for money halfway and not get in the way. This extension follows it without exceptions.

Why it exists

Before writing it I tried ten similar extensions. Not one met all three requirements below — each failed at least one:

1. Save a whole profile in bulk and analyse it: not just the carousel of one post, but every photo and video, separately or together.
2. Work without ads and without asking for money after a few uses.
3. Stay stable: keep going, show where it stopped and continue after a failure.

So I wrote my own. All three are met here — no hidden payments, no ads, no data collection, no access to your messages.

What it does

• One post — the button next to it.
• The latest posts of a profile: 10, 50 or 100.
• Top by likes: across the whole profile or among the latest N posts.
• The whole profile: photos, videos or both; the first photo of a carousel or every file in it.
• Analysis with nothing downloaded: how many posts, photos, videos and files a profile holds.

Where files go

Downloads/Instagram/@profile_name. A number at the start of each name keeps the order of the selection. Two options: a separate folder without the prefix, or one ZIP archive of the whole selection.

You stay in control

Stop the scan, the check or the save at any time. After a lost connection continue from the point it stopped. If the site limits requests, the panel says so and offers a retry.

What it never does

No ads. No subscriptions, no one-off payments. No usage analytics, no developer server, nothing is sent anywhere. It does not read your direct messages and does not reach accounts you cannot already see. It talks only to the site and its CDN to fetch the files you picked.

What you need

Being signed in to Instagram in this browser, and the right to use the material you save. A closed profile needs access, otherwise the panel shows an error instead of pretending.

Open source

MIT licence. Code, issues and build instructions: https://github.com/petrles444-source/instagram-mass-downloader
Read it, build it, change it.
```

---

## Русский

### Краткое описание (≤132 знака)

```
Массово сохраняет фото и видео из доступных вам публикаций Instagram. Без рекламы, платежей и сбора данных.
```

### Полное описание

```
Моя философия проста: инструмент должен делать работу целиком, а не просить денег на середине и не мешать. Это расширение следует ей без оговорок.

Почему оно существует

Перед тем как его написать, я перепробовал десять похожих расширений. Ни одно не выполнило все три условия ниже — каждое спотыкалось хотя бы на одном:

1. Скачать весь профиль массово и разобрать его: не только карусель в одном посте, а все фото и видео, по отдельности или вместе.
2. Работать без рекламы и без требования заплатить после нескольких использований.
3. Не падать: продолжать, показывать, где остановилось, и докачивать после сбоя.

Поэтому я написал своё. Здесь все три условия выполнены: без скрытых платежей и рекламы, без сбора данных, без доступа к переписке.

Что умеет

• Один пост — кнопка рядом с публикацией.
• Последние посты профиля: 10, 50 или 100.
• Топ по лайкам: по всему профилю или среди последних N постов.
• Весь профиль: фото, видео или оба типа; первое фото карусели или все файлы в ней.
• Анализ без скачивания: сколько в профиле постов, фото, видео и файлов.

Куда сохраняет

Загрузки/Instagram/@имя_профиля. Номер в начале имени сохраняет порядок подборки. Два варианта: отдельная папка без префикса или один ZIP-архив всей подборки.

Вы всё контролируете

Остановить поиск, проверку или сохранение можно в любой момент. После обрыва связи загрузка продолжается с места остановки. Если сайт ограничит запросы, панель скажет об этом и предложит повторить.

Чего расширение не делает

Никакой рекламы. Никаких подписок и разовых платежей. Никакой аналитики, своего сервера нет, ничего никуда не отправляется. Оно не читает личные сообщения и не трогает закрытые профили, к которым у вас нет доступа. Оно обращается только к сайту и его CDN за выбранными вами файлами.

Что нужно

Вход в Instagram в этом браузере и право использовать то, что вы сохраняете. Закрытому профилю нужен доступ, иначе панель покажет ошибку, а не сделает вид, что всё получилось.

Открытый исходный код

Лицензия MIT. Код, обсуждения и сборка: https://github.com/petrles444-source/instagram-mass-downloader
Читайте, собирайте, меняйте.
```

---

## Deutsch

### Kurzbeschreibung (≤132 Zeichen)

```
Speichert Fotos und Videos aus zugänglichen Instagram-Beiträgen gesammelt. Ohne Werbung, Zahlungen und Datensammlung.
```

### Ausführliche Beschreibung

```
Meine Philosophie ist einfach: Ein Werkzeug soll die ganze Arbeit erledigen, nicht mittendrin Geld verlangen und nicht im Weg stehen. Diese Erweiterung hält sich ohne Ausnahmen daran.

Warum es sie gibt

Bevor ich sie geschrieben habe, habe ich zehn ähnliche Erweiterungen ausprobiert. Keine erfüllte alle drei Bedingungen — jede scheiterte an mindestens einer:

1. Ein ganzes Profil gesammelt speichern und auswerten: nicht nur das Karussell eines Beitrags, sondern jedes Foto und Video, einzeln oder zusammen.
2. Ohne Werbung arbeiten und ohne Zahlungsaufforderung nach wenigen Nutzungen.
3. Stabil bleiben: weiterlaufen, den Stand zeigen und nach einem Abbruch fortsetzen.

Also habe ich meine eigene geschrieben. Alle drei sind hier erfüllt — keine versteckten Zahlungen, keine Werbung, keine Datensammlung, kein Zugriff auf Nachrichten.

Was sie kann

• Ein Beitrag — die Schaltfläche daneben.
• Die neuesten Beiträge eines Profils: 10, 50 oder 100.
• Top nach Likes: im ganzen Profil oder unter den letzten N Beiträgen.
• Das ganze Profil: Fotos, Videos oder beides; das erste Foto eines Karussells oder alle Dateien daraus.
• Auswertung ohne Download: wie viele Beiträge, Fotos, Videos und Dateien ein Profil enthält.

Wohin gespeichert wird

Downloads/Instagram/@profilname. Eine Nummer am Dateianfang erhält die Reihenfolge. Zwei Optionen: ein eigener Ordner ohne Präfix oder ein ZIP-Archiv der ganzen Auswahl.

Sie behalten die Kontrolle

Suche, Prüfung oder Speichern jederzeit stoppen. Nach einer Unterbrechung dort weitermachen, wo es aufgehört hat. Begrenzt die Seite Anfragen, sagt das Panel es und bietet einen neuen Versuch.

Was sie nie tut

Keine Werbung. Keine Abos, keine Einmalzahlungen. Keine Nutzungsanalyse, kein Entwicklungsserver, nichts wird irgendwohin gesendet. Sie liest keine Direktnachrichten und berührt keine Konten, die Sie ohnehin nicht sehen. Sie spricht nur mit der Seite und ihrem CDN, um die gewählten Dateien zu holen.

Was nötig ist

Eine Anmeldung bei Instagram in diesem Browser und das Recht, das gespeicherte Material zu nutzen. Ein geschlossenes Profil braucht Zugang, sonst zeigt das Panel einen Fehler statt etwas vorzutäuschen.

Open Source

MIT-Lizenz. Code, Tickets und Build-Anleitung: https://github.com/petrles444-source/instagram-mass-downloader
Lesen, bauen, ändern.
```

---

## Français

### Description courte (≤132 caractères)

```
Enregistre en masse photos et vidéos des publications Instagram accessibles. Sans publicité, paiement ni collecte de données.
```

### Description détaillée

```
Ma philosophie est simple : un outil doit faire tout le travail, sans réclamer d’argent en cours de route et sans gêner. Cette extension la suit sans exception.

Pourquoi elle existe

Avant de l’écrire, j’ai essayé dix extensions similaires. Aucune ne remplissait les trois conditions ci-dessous — chacune échouait au moins sur une :

1. Enregistrer un profil entier en masse et l’analyser : pas seulement le carrousel d’une publication, mais toutes les photos et vidéos, séparément ou ensemble.
2. Fonctionner sans publicité et sans demander d’argent après quelques utilisations.
3. Rester stable : continuer, afficher où elle s’est arrêtée et reprendre après une coupure.

J’ai donc écrit la mienne. Les trois conditions sont tenues ici : aucun paiement caché, aucune publicité, aucune collecte de données, aucun accès à vos messages.

Ce qu’elle fait

• Une publication — le bouton à côté.
• Les dernières publications d’un profil : 10, 50 ou 100.
• Les plus likées : sur tout le profil ou parmi les N dernières.
• Tout le profil : photos, vidéos ou les deux ; la première photo d’un carrousel ou tous ses fichiers.
• Une analyse sans rien télécharger : combien de publications, photos, vidéos et fichiers contient un profil.

Où vont les fichiers

Téléchargements/Instagram/@nom_du_profil. Un numéro en début de nom conserve l’ordre de la sélection. Deux options : un dossier séparé sans préfixe, ou une seule archive ZIP de toute la sélection.

Vous gardez la main

Arrêtez la recherche, la vérification ou l’enregistrement à tout moment. Après une coupure, reprenez là où cela s’est arrêté. Si le site limite les requêtes, le panneau le dit et propose de réessayer.

Ce qu’elle ne fait jamais

Aucune publicité. Aucun abonnement, aucun paiement unique. Aucune analyse d’usage, aucun serveur de développeur, rien n’est envoyé nulle part. Elle ne lit pas vos messages privés et ne touche pas aux comptes que vous ne voyez pas déjà. Elle ne contacte que le site et son CDN pour les fichiers choisis.

Ce qu’il faut

Être connecté à Instagram dans ce navigateur et avoir le droit d’utiliser ce que vous enregistrez. Un profil fermé exige un accès, sinon le panneau affiche une erreur au lieu de faire semblant.

Open source

Licence MIT. Code, tickets et compilation : https://github.com/petrles444-source/instagram-mass-downloader
À lire, à compiler, à modifier.
```

---

## Italiano

### Descrizione breve (≤132 caratteri)

```
Salva in blocco foto e video dai post Instagram accessibili. Niente pubblicità, pagamenti o raccolta dati.
```

### Descrizione dettagliata

```
La mia filosofia è semplice: uno strumento deve fare tutto il lavoro, non chiedere soldi a metà e non intralciare. Questa estensione la segue senza eccezioni.

Perché esiste

Prima di scriverla ho provato dieci estensioni simili. Nessuna rispettava tutte e tre le condizioni qui sotto — ognuna ne mancava almeno una:

1. Salvare un intero profilo in blocco e analizzarlo: non solo il carosello di un post, ma tutte le foto e i video, separati o insieme.
2. Funzionare senza pubblicità e senza chiedere soldi dopo pochi utilizzi.
3. Restare stabile: continuare, mostrare dove si è fermata e riprendere dopo un’interruzione.

Così ho scritto la mia. Le tre condizioni qui sono rispettate: nessun pagamento nascosto, nessuna pubblicità, nessuna raccolta di dati, nessun accesso ai tuoi messaggi.

Cosa fa

• Un post — il pulsante accanto.
• Gli ultimi post di un profilo: 10, 50 o 100.
• I più apprezzati: su tutto il profilo o tra gli ultimi N.
• L’intero profilo: foto, video o entrambi; la prima foto di un carosello o tutti i suoi file.
• Un’analisi senza scaricare nulla: quanti post, foto, video e file contiene un profilo.

Dove finiscono i file

Download/Instagram/@nome_profilo. Un numero all’inizio del nome mantiene l’ordine della selezione. Due opzioni: una cartella separata senza prefisso oppure un unico archivio ZIP dell’intera selezione.

Hai sempre il controllo

Ferma ricerca, verifica o salvataggio in qualsiasi momento. Dopo una disconnessione riprendi da dove si era fermato. Se il sito limita le richieste, il pannello lo dice e permette di riprovare.

Cosa non fa mai

Niente pubblicità. Nessun abbonamento, nessun pagamento una tantum. Nessuna analisi d’uso, nessun server dello sviluppatore, nulla viene inviato da nessuna parte. Non legge i tuoi messaggi diretti e non tocca account che già non vedi. Contatta solo il sito e la sua CDN per i file scelti.

Cosa serve

L’accesso a Instagram in questo browser e il diritto di usare ciò che salvi. Un profilo chiuso richiede accesso, altrimenti il pannello mostra un errore invece di fingere.

Open source

Licenza MIT. Codice, segnalazioni e compilazione: https://github.com/petrles444-source/instagram-mass-downloader
Da leggere, compilare, modificare.
```

---

## العربية

### وصف قصير (≤132 حرفًا)

```
يحفظ الصور والفيديوهات من منشورات إنستغرام المتاحة لك بكميات كبيرة. بلا إعلانات أو مدفوعات أو جمع بيانات.
```

### وصف مفصل

```
فلسفتي بسيطة: الأداة يجب أن تُنجز العمل كله، لا أن تطلب المال في منتصفه ولا أن تعطّلك. هذه الإضافة تلتزم بذلك دون استثناء.

لماذا وُجدت

قبل أن أكتبها جرّبت عشر إضافات مشابهة. لم تستوفِ واحدة منها الشروط الثلاثة كلها، بل أخفق كل منها في واحد على الأقل:

1. حفظ حساب كامل بكميات كبيرة وتحليله: لا معرض منشور واحد فحسب، بل كل الصور والفيديوهات، منفردة أو معًا.
2. العمل بلا إعلانات وبلا مطالبة بالدفع بعد استخدامات قليلة.
3. الثبات: ألا تتعطل، وأن تُظهر موضع التوقف وتكمل بعد انقطاع.

لذلك كتبت إضافتي. الشروط الثلاثة منفَّذة هنا: لا مدفوعات خفية، لا إعلانات، لا جمع بيانات، ولا وصول إلى رسائلك.

ما تفعله

• منشور واحد — الزر بجانبه.
• أحدث منشورات الحساب: 10 أو 50 أو 100.
• الأعلى إعجابًا: في الحساب كله أو بين آخر N منشورًا.
• الحساب كاملًا: صور أو فيديوهات أو الاثنان؛ أول صورة من المعرض أو كل ملفاته.
• تحليل دون تنزيل شيء: كم منشورًا وصورة وفيديو وملفًا يحوي الحساب.

مكان الحفظ

التنزيلات/Instagram/@اسم_الحساب. يحافظ الرقم في بداية الاسم على ترتيب الاختيار. خياران: مجلد منفصل بلا بادئة، أو ملف ZIP واحد للاختيار كله.

القرار بيدك

أوقف البحث أو الفحص أو الحفظ في أي وقت. بعد انقطاع الاتصال أكمل من موضع التوقف. وإذا حدّ الموقع من الطلبات، تقول اللوحة ذلك وتتيح المحاولة مرة أخرى.

ما لا تفعله أبدًا

لا إعلانات. لا اشتراكات ولا دفعات لمرة واحدة. لا تحليلات ولا خادم للمطوّر، ولا يُرسَل شيء إلى أي مكان. لا تقرأ رسائلك المباشرة ولا تمسّ حسابات لا تراها أصلًا. تتواصل فقط مع الموقع وشبكته لجلب الملفات التي اخترتها.

ما تحتاجه

تسجيل الدخول إلى إنستغرام في هذا المتصفح، والحق في استخدام ما تحفظه. الحساب المغلق يحتاج إذنًا، وإلا عرضت اللوحة خطأً بدل أن تتظاهر.

المصدر المفتوح

رخصة MIT. الشيفرة والتقارير وطريقة البناء: https://github.com/petrles444-source/instagram-mass-downloader
اقرأها، ابنِها، عدّلها.
```

---

## 中文（简体）

### 简短说明（≤132 字符）

```
批量保存你可访问的 Instagram 帖子中的照片和视频。无广告、无付费、不收集数据。
```

### 详细说明

```
我的想法很简单：工具应该把整件事做完，而不是做到一半就要钱，也不该碍事。这个扩展就是这么做的，没有例外。

为什么会有它

写它之前，我用过十个同类扩展。没有一个能同时满足下面三条，每个至少有一条不合格：

1. 把整份主页批量保存并分析：不只是单条帖子的轮播，而是全部照片和视频，可分开也可一起。
2. 没有广告，也不会用几次就要求付费。
3. 稳定：不中断，显示已经到哪一步，出错后还能接着下。

所以我写了自己的。三条在这里都做到了：没有隐藏收费，没有广告，不收集数据，不读取私信。

它能做什么

• 单条帖子 —— 帖子旁的按钮。
• 主页的最新帖子：10、50 或 100 条。
• 点赞最多：整个主页，或最近 N 条之中。
• 整个主页：照片、视频或两者都要；轮播的第一张，或轮播里的全部文件。
• 不下载也能分析：主页里有多少帖子、照片、视频和文件。

保存到哪里

下载/Instagram/@主页名。文件名开头的编号保持挑选顺序。两种选择：不带前缀的单独文件夹，或把整份挑选打成一个 ZIP。

一切由你控制

随时停止搜索、检查或保存。断线后从停下的位置继续。如果网站限制请求，面板会说明并允许重试。

它从不做什么

没有广告。没有订阅，没有一次性付费。没有使用统计，没有开发者服务器，任何内容都不会发往任何地方。不读取你的私信，也不碰你本来就看不到的账号。只为你要的文件连接网站及其 CDN。

需要什么

在这个浏览器里登录 Instagram，并且有权使用你保存的素材。私密主页需要访问权限，否则面板会显示错误，而不是假装成功。

开源

MIT 许可。代码、问题与构建说明：https://github.com/petrles444-source/instagram-mass-downloader
可以读、可以编译、可以修改。
```
---

## Проверка (замер)

Вывод `node check-descriptions.mjs` на 2026-12-14. Переписывается
ключом `node check-descriptions.mjs --write`, вручную не править.

| Язык | Краткое, знаков | Запас до 132 | Полное, знаков | «Instagram» | Макс. повтор слова |
|---|---|---|---|---|---|
| English | 105 | 27 | 2109 | 3 | 7 |
| Русский | 107 | 25 | 2119 | 3 | 4 |
| Deutsch | 117 | 15 | 2324 | 3 | 5 |
| Français | 125 | 7 | 2365 | 3 | 7 |
| Italiano | 106 | 26 | 2225 | 3 | 7 |
| العربية | 105 | 27 | 1713 | 2 | 6 |
| 中文（简体） | 44 | 88 | 780 | 3 | 3 |

Порог повторов: 8 для значимых слов (служебные не считаются), 7 для «Instagram».
