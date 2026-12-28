<div dir="ltr" align="center">

[**English**](README.md) / [**فارسی**](README.fa.md)

</div>

<p align="center">
  <img src="view.png" alt="پیش‌نمایش نوار کناری تسک‌های فارسی" />
</p>

<div dir="rtl" lang="fa">

# تسک‌های فارسی برای ابسیدین

یک همراه سبک، مستقل و متمرکز بر یادداشت روزانه برای مدیریت تسک‌ها در [ابسیدین](https://obsidian.md/) با یکپارچه‌سازی اختیاری با [Obsidian Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) و [تقویم فارسی](https://github.com/karfekr/obsidian-persian-calendar). رابط کاربری به دو زبان فارسی (<span dir="ltr">RTL</span>) و انگلیسی (<span dir="ltr">LTR</span>) در دسترس است.

[نصب](#نصب) · [امکانات](#امکانات) · [پروفایل‌های روزانه](#پروفایل‌های-یادداشت-روزانه) · [یکپارچه‌سازی‌های اختیاری](#یکپارچه‌سازی‌های-اختیاری) · [حریم خصوصی و ایمنی خزانه](#حریم-خصوصی-و-ایمنی-خزانه) · [محدودیت‌های شناخته‌شده](#محدودیت‌های-شناخته‌شده) · [توسعه](#توسعه)

## فلسفه و هدف

افزونهٔ تسک‌های فارسی قصد ندارد با <span dir="ltr">Obsidian Tasks</span> رقابت کند یا یک موتور جستجوی پیشرفته در کل خزانه بسازد. تمرکز آن روی تجربه‌ای ساده، دقیق و متمرکز در یک نوار کناری اختصاصی (<code dir="ltr">persian-tasks-day</code>) است:

- یادداشت‌های روزانهٔ <span dir="ltr">Markdown</span> همیشه تنها منبع حقیقت باقی می‌مانند.
- نوار کناری تمیز و خلوت است؛ بدون داشبورد، پنجره‌های ساخت یا ویرایش تسک، سازندهٔ کوئری یا منوی راست‌کلیک روی هر تسک.
- هیچ‌یک از افزونه‌های **تقویم فارسی** و **<span dir="ltr">Obsidian Tasks</span>** وابستگی اجباری نیستند. تسک‌های فارسی به‌تنهایی کاملاً کاربردی است و در صورت فعال بودن نسخهٔ سازگار <span dir="ltr">Obsidian Tasks</span>، پردازش‌های پیشرفته را به API عمومی آن واگذار می‌کند.

## امکانات

- **نوار کناری مینیمال:** گروه‌های بازشوندهٔ **باز** و **انجام‌شده**، نوار پیشرفت روزانه، انتخاب‌گر پروفایل (در صورت وجود چند پروفایل)، جستجوی متنی و چیدمان واکنش‌گرا (<code dir="ltr">@container</code>) برای نوارهای کناری باریک.
- **سربرگ تاریخ هجری شمسی:** تاریخ همیشه به‌صورت هجری شمسی نمایش داده می‌شود، حتی اگر نام فایل یادداشت‌های پروفایل میلادی باشد. ارقام از زبان فعال رابط پیروی می‌کنند (مثلاً `جمعه، ۴ دی ۱۴۰۵` در فارسی و <code dir="ltr">Friday, 4 Dey 1405</code> در انگلیسی). با کلیک روی تاریخ، یادداشت همان روز باز می‌شود و در صورت نبودن آن، پیش از ساخت تأیید گرفته می‌شود.
- **پروفایل‌های یادداشت روزانه:** تعریف یک یا چند الگوی پوشه و نام فایل شمسی یا میلادی همراه با پیشنهاد پوشه‌های خزانه و پیش‌نمایش زنده.
- **تسک‌های تودرتو و توضیحات چندخطی:** حفظ ساختار درختی زیرتسک‌ها و توضیحات چندخطی زیر هر تسک. هر زیرتسک همراه با والد خود درون گروه «باز» یا «انجام‌شده» نمایش داده می‌شود.
- **سلسله‌مراتب بازشونده:** امکان باز و بسته کردن زیرتسک‌های هر والد با ذخیرهٔ وضعیت نمایش.
- **تکمیل بازگشتی تسک‌ها:** با انجام‌شده کردن یک والد، زیرتسک‌های تکمیل‌نشدهٔ آن به‌صورت بازگشتی انجام‌شده می‌شوند. باز کردن تیک فقط همان تسک را تغییر می‌دهد و تکمیل یک زیرتسک روی والد یا هم‌سطح‌هایش اثر نمی‌گذارد.
- **چک‌باکس دایره‌ای اختصاصی با حاشیهٔ اولویت:** پیاده‌سازی‌شده روی عنصر بومی <code dir="ltr">&lt;input type="checkbox"&gt;</code> برای حفظ ناوبری صفحه‌کلید و دسترس‌پذیری. رنگ اولویت مستقیماً در حاشیهٔ دایره‌ای چک‌باکس ادغام می‌شود (بدون نوار کناری رنگی، عنوان رنگی، پس‌زمینهٔ رنگی، برچسب یا ایموجی اضافه).
- **نمایش تمیز و مخفی‌سازی فراداده:** فراداده‌های شناخته‌شدهٔ <span dir="ltr">Obsidian Tasks</span> در نوار کناری نمایش داده نمی‌شوند، اما درون فایل‌های <span dir="ltr">Markdown</span> دست‌نخورده باقی می‌مانند.
- **به‌روزرسانی بی‌صدا:** پروفایل‌سازی پس‌زمینه و تیک زدن معمول تسک‌ها بدون بنر بارگذاری، چرخانک یا اعلان موفقیت انجام می‌شوند. اعلان خطا فقط زمانی نمایش داده می‌شود که خواندن یا ذخیرهٔ یادداشت با مشکل مواجه شود.
- **پشتیبانی دوزبانه (<span dir="ltr">RTL</span> / <span dir="ltr">LTR</span>):** هماهنگی کامل برچسب‌ها، راهنماها، توضیحات دسترس‌پذیری، ارقام تاریخ و نرمال‌سازی جستجو میان فارسی و انگلیسی.

## نصب

1. از **ابسیدین <span dir="ltr">1.13.0</span> یا جدیدتر** (دسکتاپ یا موبایل) استفاده کنید.
2. فایل‌های <code dir="ltr">main.js</code>، <code dir="ltr">manifest.json</code> و <code dir="ltr">styles.css</code> را از آخرین انتشار [obsidian-persian-tasks](https://github.com/HamidRezaAshkiyan/obsidian-persian-tasks/releases) دریافت کنید.
3. آن‌ها را داخل پوشهٔ <code dir="ltr">.obsidian/plugins/persian-tasks/</code> در خزانهٔ خود قرار دهید.
4. ابسیدین را دوباره بارگذاری کنید و افزونه را از مسیر <span dir="ltr">Settings → Community plugins</span> فعال نمایید.
5. در تنظیمات افزونه زبان و پروفایل‌های یادداشت روزانه را تنظیم کنید (یا در صورت استفاده از تقویم فارسی، همگام‌سازی پروفایل را فعال نگه دارید).

برای باز کردن نوار کناری، از آیکون نوار ابزار یا دستور **باز کردن تسک‌های فارسی** در پالت دستورات استفاده کنید.

> نکته: نماهای قدیمی داشبورد (<code dir="ltr">persian-tasks-agenda</code>) هنگام بارگذاری به‌صورت خودکار بسته می‌شوند.

## پروفایل‌های یادداشت روزانه

هر پروفایل شامل یک **الگوی پوشه** و یک **الگوی نام فایل** (بدون <code dir="ltr">.md</code>) است. در الگوی پوشه، نشانه‌های تاریخ داخل کروشه <code dir="ltr">[...]</code> قرار می‌گیرند. در الگوی نام فایل، کروشه برای متن ثابت است. مسیرها همیشه با ارقام لاتین ساخته می‌شوند و به زبان رابط وابسته نیستند.

<div align="center">

| الگوی پوشه                                     | الگوی نام فایل                       | نتیجه برای ۱ فروردین ۱۴۰۴ (۲۱ مارس ۲۰۲۵)            |
| ---------------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| <code dir="ltr">Daily</code>                   | <code dir="ltr">jYYYY-jMM-jDD</code> | <code dir="ltr">Daily/1404-01-01.md</code>          |
| <code dir="ltr">Journal/[jYYYY]/[jMMMM]</code> | <code dir="ltr">jDD</code>           | <code dir="ltr">Journal/1404/Farvardin/01.md</code> |
| <code dir="ltr">Journal/[YYYY]/[MM]</code>     | <code dir="ltr">[Day] DD</code>      | <code dir="ltr">Journal/2025/03/Day 21.md</code>    |
| <code dir="ltr">Notes/[jYYYY]</code>           | <code dir="ltr">YYYY-MM-DD</code>    | <code dir="ltr">Notes/1404/2025-03-21.md</code>     |

</div>

مجموع دو الگو باید یک تاریخ کامل شمسی یا میلادی را مشخص کند. نشانه‌های زمان (<code dir="ltr">HH</code>، <code dir="ltr">mm</code>، <code dir="ltr">ss</code>، <code dir="ltr">A</code> و مانند آن‌ها) پذیرفته نمی‌شوند. فقط یادداشت‌های متعلق به پروفایلٔ فعال پروفایل‌سازی می‌شوند.

## نمونه‌های نوشتن تسک در Markdown

### تسک‌های تودرتو و توضیحات چندخطی

<div dir="ltr">

```markdown
- [ ] Prepare quarterly review
      Collect metrics from Q3 and Q4 notes.
      Share the draft before Thursday.
  - [ ] Export usage summary
  - [x] Verify baseline numbers
```

</div>

### نشانگرهای اولویت و نمایش روی چک‌باکس

تشخیص اولویت هم در حالت مستقل و هم هنگام یکپارچه‌سازی با <span dir="ltr">Obsidian Tasks</span> فعال است. فقط حاشیهٔ دایره‌ای چک‌باکس با استفاده از متغیرهای رنگی بومی ابسیدین تغییر می‌کند و در تم روشن، تیره و تم‌های جامعه سازگار است.

<div align="center">

| اولویت    | نشانگر Markdown | متغیر رنگی ابسیدین                    |
| --------- | :-------------: | ------------------------------------- |
| بالاترین   |      `🔺`       | <code dir="ltr">--color-red</code>    |
| بالا       |      `⏫`       | <code dir="ltr">--color-orange</code> |
| متوسط     |      `🔼`       | <code dir="ltr">--color-yellow</code> |
| پایین     |      `🔽`       | <code dir="ltr">--color-blue</code>   |
| پایین‌ترین |      `⏬`       | <code dir="ltr">--color-cyan</code>   |
| عادی      | _(بدون نشانگر)_ | حاشیهٔ خنثای چک‌باکس                    |

</div>

<div dir="ltr">

```markdown
- [ ] Fix production login issue 🔺
- [ ] Review release checklist ⏫
- [ ] Update onboarding docs 🔼
- [ ] Tidy archive folder 🔽
- [ ] Explore optional refactor ⏬
- [ ] Standard daily task
```

</div>

نشانگرهای داخل کد درون‌خطی، پیوندهای ویکی (<code dir="ltr">[[...]]</code>) و پیوندهای <span dir="ltr">Markdown</span> نادیده گرفته می‌شوند. ترتیب اصلی تسک‌ها در فایل همیشه حفظ می‌شود و تسک‌ها بر اساس اولویت مرتب‌سازی مجدد نمی‌شوند.

### مخفی‌سازی فراداده‌های Obsidian Tasks

فراداده‌های شناخته‌شدهٔ <span dir="ltr">Obsidian Tasks</span> هنگام نمایش در نوار کناری پنهان می‌شوند، اما در متن اصلی یادداشت دست‌نخورده باقی می‌مانند:

- تاریخ تکمیل (<code dir="ltr">✅ YYYY-MM-DD</code>)
- تاریخ سررسید (<code dir="ltr">📅</code> / <code dir="ltr">📆</code> / <code dir="ltr">🗓 YYYY-MM-DD</code>)
- تاریخ برنامه‌ریزی (<code dir="ltr">⏳</code> / <code dir="ltr">⌛ YYYY-MM-DD</code>)
- تاریخ شروع (<code dir="ltr">🛫 YYYY-MM-DD</code>)
- تاریخ ایجاد (<code dir="ltr">➕ YYYY-MM-DD</code>)
- تاریخ لغو (<code dir="ltr">❌ YYYY-MM-DD</code>)
- قوانین تکرار (<code dir="ltr">🔁 every ...</code>، <code dir="ltr">🔁 daily</code>، <code dir="ltr">🔁 weekly</code>، <code dir="ltr">🔁 monthly</code>، <code dir="ltr">🔁 yearly</code>)
- شناسهٔ تسک (<code dir="ltr">🆔</code>)، وابستگی‌ها (<code dir="ltr">⛔</code>) و دستورهای <code dir="ltr">onCompletion</code> (<code dir="ltr">🏁 delete</code> / <code dir="ltr">🏁 keep</code>)
- نشانگرهای خام اولویت (`🔺`، `⏫`، `🔼`، `🔽`، `⏬`)

ایموجی‌های عادی (مانند `🚀`، `🎉` یا شکلک‌های تکی `✅`/`📅`/`🔁`/`🏁` بدون مقدار معتبر)، تاریخ‌های عادی درون عنوان یا توضیحات، برچسب‌ها (<code dir="ltr">#tag</code>)، کد درون‌خطی و پیوندها بدون تغییر باقی می‌مانند. جستجو فقط روی عنوان نمایشی و توضیحات چندخطی انجام می‌شود و فراداده‌های پنهان را جستجو نمی‌کند.

برای مثال، این خط در <span dir="ltr">Markdown</span>:

<div dir="ltr">

```markdown
- [ ] Launch beta 🚀 ⏫ 📅 2026-12-25 🔁 every week 🆔 beta-1 #release
      Coordinate final QA checklist for 2026-12-25.
```

</div>

در نوار کناری این‌گونه نمایش داده می‌شود:

- **عنوان:** <code dir="ltr">Launch beta 🚀 #release</code> (همراه با چک‌باکس دایره‌ای نارنجی برای اولویت بالا)
- **توضیحات:** <code dir="ltr">Coordinate final QA checklist for 2026-12-25.</code>

## یکپارچه‌سازی‌های اختیاری

هیچ‌یک از افزونه‌های جانبی اجباری نیستند و هر چهار حالت زیر پشتیبانی می‌شوند:

1. **تسک‌های فارسی به‌تنهایی** (حالت مستقل <span dir="ltr">Markdown</span>)
2. **تسک‌های فارسی + تقویم فارسی**
3. **تسک‌های فارسی + <span dir="ltr">Obsidian Tasks</span>**
4. **تسک‌های فارسی + هر دو افزونه**

### یکپارچه‌سازی با تقویم فارسی

وقتی [تقویم فارسی](https://github.com/karfekr/obsidian-persian-calendar) نصب باشد و <code dir="ltr">api.getNoteSettings()</code> را ارائه دهد، با فعال بودن گزینهٔ **استفاده از پروفایل‌های تقویم فارسی** در تنظیمات، پروفایلٔ فعال تقویم فارسی به‌طور خودکار دنبال می‌شود و پروفایل‌های محلی شما دست‌نخورده باقی می‌مانند. برای مدیریت مستقل پروفایل‌های محلی، این گزینه را خاموش کنید.

### یکپارچه‌سازی با Obsidian Tasks

تسک‌های فارسی در زمان اجرا فقط از API عمومی و مستند <code dir="ltr">apiV1</code> افزونهٔ [Obsidian Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) استفاده می‌کند و هیچ وابستگی به پیاده‌سازی داخلی ندارد.

<div align="center">

| متد API عمومی                                               |      حداقل نسخهٔ سازگار       | قابلیت واگذارشده                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------- | :--------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <code dir="ltr">apiV1.executeToggleTaskDoneCommand()</code> | <code dir="ltr">7.2.0</code> | تغییر وضعیت‌های سفارشی، درج تاریخ تکمیل/لغو، پردازش <code dir="ltr">onCompletion</code> و تولید خط تسک تکراری                                                                                                                                                                                                                    |
| <code dir="ltr">apiV1.queryTasks()</code>                   | <code dir="ltr">8.7.0</code> | تفسیر اولویت، وضعیت‌های سفارشی (<code dir="ltr">TODO</code>، <code dir="ltr">IN_PROGRESS</code>، <code dir="ltr">ON_HOLD</code>، <code dir="ltr">CANCELLED</code>، <code dir="ltr">DONE</code>، <code dir="ltr">NON_TASK</code>)، تاریخ‌ها، اطلاعات تکرار/شناسه و عنوان تمیز تسک (<code dir="ltr">ReadOnlyTask.description</code>) |

</div>

#### مقایسهٔ حالت مستقل و یکپارچه

<div align="center">

| قابلیت                                                                                         |                            حالت مستقل                             | با <span dir="ltr">Tasks</span> (<code dir="ltr">&gt;= 7.2.0</code>) | با <span dir="ltr">Tasks</span> (<code dir="ltr">&gt;= 8.7.0</code>) |
| ---------------------------------------------------------------------------------------------- | :---------------------------------------------------------------: | :------------------------------------------------------------------: | :------------------------------------------------------------------: |
| کشف یادداشت روزانه، سلسله‌مراتب و توضیحات                                                       |                                بله                                |                                 بله                                  |                                 بله                                  |
| گروه‌ها و زیرتسک‌های بازشونده                                                                    |                                بله                                |                                 بله                                  |                                 بله                                  |
| تشخیص اولویت و حاشیهٔ رنگی چک‌باکس                                                               |                                بله                                |                                 بله                                  |           بله (از طریق <code dir="ltr">queryTasks</code>)            |
| مخفی‌سازی فراداده‌های شناخته‌شده                                                                  |                       بله (مبتنی بر گرامر)                        |                         بله (مبتنی بر گرامر)                         | بله (<code dir="ltr">ReadOnlyTask.description</code> + جایگزین امن)  |
| وضعیت‌های سفارشی (مانند <code dir="ltr">[/]</code> و <code dir="ltr">[-]</code>)                | خیر (فقط <code dir="ltr">[ ]</code> / <code dir="ltr">[x]</code>) |                          فقط هنگام تیک زدن                           |                                 بله                                  |
| درج تاریخ تکمیل / لغو هنگام تغییر وضعیت                                                        |                                خیر                                |                                 بله                                  |                                 بله                                  |
| تولید رخداد بعدی تسک‌های تکراری                                                                 |                                خیر                                |                                 بله                                  |                                 بله                                  |
| رد شدن ایمن از <code dir="ltr">DONE</code> و <code dir="ltr">CANCELLED</code> در تکمیل بازگشتی |                  فقط <code dir="ltr">DONE</code>                  |                   فقط <code dir="ltr">DONE</code>                    |    <code dir="ltr">DONE</code> و <code dir="ltr">CANCELLED</code>    |

</div>

#### منطق ایمن تغییر وضعیت

هنگامی که تغییر وضعیت به <span dir="ltr">Obsidian Tasks</span> واگذار می‌شود:

- ابتدا وضعیت خط والد بررسی می‌شود؛ زیرتسک‌ها فقط زمانی به‌صورت بازگشتی تکمیل می‌شوند که والد واقعاً به وضعیت <code dir="ltr">DONE</code> منتقل شده باشد (مثلاً انتقال <code dir="ltr">TODO → IN_PROGRESS</code> به زیرتسک‌ها دست نمی‌زند).
- زیرتسک‌های <code dir="ltr">DONE</code> و <code dir="ltr">CANCELLED</code> هرگز کورکورانه تغییر داده نمی‌شوند.
- ویرایش زیرتسک‌ها از پایین به بالا انجام می‌شود تا اضافه‌شدن خط جدید در تسک‌های تکراری باعث جابه‌جایی شماره‌خط‌ها نشود.
- رخداد جدید تسک تکراری پیش از والد تکمیل‌شده (<code dir="ltr">recurrenceOnNextLine: false</code>) یا پس از کل زیردرخت توضیحات و زیرتسک‌های آن (<code dir="ltr">recurrenceOnNextLine: true</code>) قرار می‌گیرد.
- در صورت خروجی خالی (<code dir="ltr">onCompletion: delete</code>)، تسک‌های برگی حذف می‌شوند و حذف والدی که توضیحات یا زیرتسک دارد متوقف می‌شود تا ساختار خراب نشود.
- قالب پایان خط (<code dir="ltr">CRLF</code> / <code dir="ltr">LF</code>) حفظ می‌شود.

## حریم خصوصی و ایمنی خزانه

- **کاملاً محلی و آفلاین:** همهٔ پردازش‌ها داخل خزانهٔ ابسیدین انجام می‌شوند؛ بدون هیچ درخواست شبکه یا تله‌متری.
- **<span dir="ltr">Markdown</span> به‌عنوان منبع حقیقت:** هیچ پایگاه دادهٔ موازی نگهداری نمی‌شود و با غیرفعال کردن افزونه، یادداشت‌های شما بدون تغییر باقی می‌مانند.
- **نوشتن اتمی و محافظت در برابر تداخل:** هر تغییر از طریق <code dir="ltr">app.vault.process()</code> انجام می‌شود و پیش از نوشتن، مطابقت نسخهٔ فایل، وضعیت خط، مالکیت پروفایل و وضعیت یکپارچه‌سازی بررسی می‌گردد. در صورت ویرایش هم‌زمان، عملیات بدون بازنویسی اطلاعات جدید متوقف می‌شود.
- **تأیید پیش از ساخت یادداشت:** با کلیک روی روزی که یادداشت آن وجود ندارد، پیش از ساخت پوشه یا فایل تأیید گرفته می‌شود.
- **جلوگیری از پنهان‌شدن ناخواستهٔ تسک‌ها:** کشف تسک‌ها بر پایهٔ <span dir="ltr">Markdown</span> بومی است و <code dir="ltr">queryTasks()</code> همراه با <code dir="ltr">ignore global query</code> فراخوانی می‌شود؛ بنابراین <span dir="ltr">Global Filter</span>، <span dir="ltr">Global Query</span> یا کش سرد در شروع برنامه نمی‌توانند تسک‌های معمولی را مخفی کنند.

## محدودیت‌های شناخته‌شده

- **فیلتر سراسری (<span dir="ltr">Global Filter</span>):** <span dir="ltr">Obsidian Tasks</span> خطوط فاقد فیلتر سراسری را پروفایل‌سازی نمی‌کند. این تسک‌ها در تسک‌های فارسی همچنان نمایش داده می‌شوند، اما <code dir="ltr">executeToggleTaskDoneCommand()</code> برای آن‌ها تغییر وضعیت سادهٔ <code dir="ltr">[ ]</code> / <code dir="ltr">[x]</code> را انجام می‌دهد.
- **کش سرد هنگام راه‌اندازی:** <code dir="ltr">queryTasks()</code> به‌صورت هم‌زمان از کش حافظهٔ <span dir="ltr">Obsidian Tasks</span> می‌خواند و ممکن است پیش از پایان اسکن اولیه آرایهٔ خالی برگرداند. تسک‌ها با کشف بومی نمایش داده می‌شوند و در به‌روزرسانی‌های بعدی غنی‌سازی می‌شوند.
- **عدم وجود سلسله‌مراتب و توضیحات چندخطی در <code dir="ltr">ReadOnlyTask</code>:** به همین دلیل کشف ساختار درختی و توضیحات چندخطی همچنان بر عهدهٔ تجزیه‌گر بومی <span dir="ltr">Markdown</span> است.
- **چرخه‌های چندمرحله‌ای وضعیت سفارشی:** اگر زیرتسکی دارای چرخهٔ چندمرحله‌ای باشد (مثلاً <code dir="ltr"> </code> → <code dir="ltr">/</code> → <code dir="ltr">x</code>)، در تکمیل بازگشتی والد، متد تغییر وضعیت برای آن زیرتسک فقط یک بار فراخوانی می‌شود تا جریان وضعیت <span dir="ltr">Obsidian Tasks</span> دور زده نشود.
- **عدم وجود فرم ساخت یا ویرایش تسک:** مطابق فلسفهٔ افزونه، ایجاد و ویرایش تسک‌ها مستقیماً داخل یادداشت‌های <span dir="ltr">Markdown</span> انجام می‌شود.

## توسعه

از <span dir="ltr">Node.js</span> و <span dir="ltr">pnpm</span> استفاده کنید:

<div dir="ltr">

```bash
pnpm install --frozen-lockfile
pnpm run lint
pnpm run format:check
pnpm run typecheck
pnpm run test -- run
pnpm run build
```

</div>

### انتشار نسخهٔ جدید

۱. تغییرات مورد نظر برای انتشار را در شاخهٔ پیش‌فرض ادغام کنید.
۲. از بخش Actions، گردش کار **Publish new release** را انتخاب کرده و **Run workflow** را بزنید.
۳. شمارهٔ نسخهٔ پایدار و بالاتر از نسخهٔ فعلی را وارد کنید؛ مثلاً <code dir="ltr">1.0.2</code> (بدون پیشوند v).
۴. گردش کار فایل‌های نسخه را به‌روزرسانی می‌کند، بررسی‌ها و ساخت را انجام می‌دهد و سپس کامیت و تگ را با هم ارسال می‌کند. گردش کار **Release plugin** روی همان تگ اجرا می‌شود و سه فایل انتشار بررسی می‌شوند.

حداقل نسخهٔ ابسیدین تغییر نمی‌کند؛ تغییر سازگاری باید از قبل در یک Pull Request بررسی شود. نیازی به Secret اضافی نیست. اگر تگ ایجاد شد ولی انتشار ناموفق بود، گردش کار انتشار را روی همان تگ اجرا کنید، نه اینکه شمارهٔ نسخه را دوباره افزایش دهید. جزئیات بازیابی در [راهنمای انگلیسی](README.md#publishing-a-new-release) آمده است.

### ساختار پروژه

- <code dir="ltr">src/constants/</code> — شناسه‌های نما و افزونه‌های یکپارچه، حداقل نسخه‌های سازگار API، مقادیر پیش‌فرض و آیکون‌ها
- <code dir="ltr">src/types/</code> — مدل‌های مشترک <span dir="ltr">TypeScript</span> و قرارداد قابلیت‌ها
- <code dir="ltr">src/languages/</code> — بومی‌سازی دوزبانه (<code dir="ltr">en.json</code> و <code dir="ltr">fa.json</code>)
- <code dir="ltr">src/utils/</code> — قالب‌بندی تاریخ تهران و شمسی، نرمال‌سازی جستجو و ابزارهای رابط کاربری
- <code dir="ltr">src/services/</code> — <code dir="ltr">taskDomain</code>، <code dir="ltr">tasksBridge</code>، <code dir="ltr">taskProvider</code>، <code dir="ltr">taskIndex</code>، <code dir="ltr">journalService</code>، <code dir="ltr">dailyNoteOpener</code>، <code dir="ltr">calendarBridge</code>، <code dir="ltr">settingsStore</code>، <code dir="ltr">commandRegistry</code>
- <code dir="ltr">src/components/</code> — <code dir="ltr">TaskCheckbox</code>، <code dir="ltr">TaskRow</code>، <code dir="ltr">EmptyState</code>، <code dir="ltr">ConfirmModal</code>، <code dir="ltr">FolderSuggest</code>
- <code dir="ltr">src/templates/</code> — <code dir="ltr">SidebarView</code> و صفحهٔ تنظیمات تک‌برگه (<code dir="ltr">SettingsTab</code>)
- <code dir="ltr">src/styles/</code> — فایل‌های CSS ماژولار که در <code dir="ltr">styles.css</code> تجمیع می‌شوند
- <code dir="ltr">tests/</code> — آزمون‌های رگرسیون با <span dir="ltr">Vitest</span> برای منطق دامنه، یکپارچه‌سازی‌ها، تنظیمات و رابط کاربری

برای چک‌لیست آزمون دستی، [docs/smoke-test.md](docs/smoke-test.md) را ببینید.

## مشارکت و مجوز

تحت مجوز **<span dir="ltr">GPL-3.0-only</span>** — فایل [LICENSE](LICENSE) را ببینید. قالب‌بندی، تجزیه و اعتبارسنجی الگوها با [persian-date-engine](https://github.com/karfekr/persian-date-engine) (<span dir="ltr">GPL-3.0-only</span>) مشترک با تقویم فارسی و محاسبات تقویمی با [@internationalized/date](https://github.com/adobe/react-spectrum) (مجوز <span dir="ltr">Apache-2.0</span>) انجام می‌شود.

گزارش باگ‌ها، پیشنهاد امکانات و <span dir="ltr">Pull Request</span>ها در [گیت‌هاب](https://github.com/HamidRezaAshkiyan/obsidian-persian-tasks) مورد استقبال هستند.

</div>

<div align="center">

[![Website](https://img.shields.io/badge/Website-karfekr.ir-orange)](https://karfekr.ir)
[![Telegram Channel](https://img.shields.io/endpoint?color=neon&label=Karfekr&style=flat-square&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2Fkarfekr)](https://t.me/karfekr)
[![Telegram Group](https://img.shields.io/endpoint?label=ObsidianFarsi&style=flat-square&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2FObsidianFarsi&color=blue)](https://t.me/ObsidianFarsi)

</div>
