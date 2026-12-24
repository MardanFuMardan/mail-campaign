const COUNTRIES = { QA: 'Qatar', KW: 'Kuwait', BH: 'Bahrain', OM: 'Oman', AE: 'United Arab Emirates', SA: 'Saudi Arabia' };
const MONTHS_AR = { '01': 'يناير', '02': 'فبراير', '03': 'مارس', '04': 'أبريل', '05': 'مايو', '06': 'يونيو', '07': 'يوليو', '08': 'أغسطس', '09': 'سبتمبر', '10': 'أكتوبر', '11': 'نوفمبر', '12': 'ديسمبر' };
const MONTHS_EN = { '01': 'January', '02': 'February', '03': 'March', '04': 'April', '05': 'May', '06': 'June', '07': 'July', '08': 'August', '09': 'September', '10': 'October', '11': 'November', '12': 'December' };

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasCustomPromoInput(code) {
  var t = String(code == null ? '' : code).trim();
  return !!(t && t !== '{CODE}' && t.indexOf('ضع الكود') === -1 && t.indexOf('put the code') === -1);
}

function defaultCodeFor(country, c, phaseIx) {
  if (c && c.optionalPromo) {
    var ixOpt = parseInt(phaseIx != null ? phaseIx : '0', 10);
    if (c.phases && c.phases[ixOpt] && typeof c.phases[ixOpt].promoCode === 'string' && c.phases[ixOpt].promoCode.trim()) {
      return c.phases[ixOpt].promoCode.trim();
    }
    return (typeof c.promoCode === 'string' && c.promoCode.trim()) ? c.promoCode.trim() : '';
  }
  var ix = parseInt(phaseIx != null ? phaseIx : '0', 10);
  if (c && c.phases && c.phases[ix] && typeof c.phases[ix].promoCode === 'string') {
    return c.phases[ix].promoCode;
  }
  var m = c && c.countryDiscounts && c.countryDiscounts[country];
  if (m) {
    var x = (m.en || '').match(/code \(?([A-Z0-9]{3,20})\)?/);
    if (x && x[1] !== 'CODE') return x[1];
  }
  return (c && c.promoCode) || '';
}

function dateStr(day, monthKey, l) {
  var m = l === 'ar' ? MONTHS_AR[monthKey] : MONTHS_EN[monthKey];
  return day ? (day + ' ' + m) : (l === 'ar' ? '[التاريخ]' : '[Date]');
}

function kpiText(kpi, l) {
  if (kpi) return l === 'ar' ? 'تحقيق <strong>' + kpi + ' مشاهدة</strong>.' : 'Achieve <strong>' + kpi + ' Views</strong>.';
  return l === 'ar' ? 'تحقيق مشاهدات تعادل 50% من إجمالي عدد متابعيك.' : 'Achieve views equivalent to 50% of your total followers.';
}

function isLegacyArchivedCampaign(c) {
  return !!(c && /^(nov2026|oct2026|sep2026|aug2026|apr2026)$/.test(c.id));
}

function getGccTodayIso(refDate) {
  var d = refDate instanceof Date ? refDate : (refDate ? new Date(refDate) : new Date());
  if (isNaN(d.getTime())) d = new Date();
  return new Date(d.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

function isCampaignExpired(c, refDate) {
  if (!c || typeof c.expiresOn !== 'string') return false;
  var exp = c.expiresOn.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exp)) return false;
  return getGccTodayIso(refDate) >= exp;
}

function isCampaignActiveNow(c, refDate) {
  return !!(c && !c.hidden && !isCampaignExpired(c, refDate));
}

function pickDefaultCampaign(list, refDate) {
  var arr = Array.isArray(list) ? list : [];
  for (var i = 0; i < arr.length; i++) {
    if (isCampaignActiveNow(arr[i], refDate)) return arr[i];
  }
  for (var j = 0; j < arr.length; j++) {
    if (arr[j] && !arr[j].hidden) return arr[j];
  }
  return arr[0] || null;
}

function jan2027TagInfo(country) {
  var map = {
    QA: { tag: '@noon_Qar', url: 'https://www.instagram.com/noon_Qar/', ar: 'قطر (QA)', en: 'Qatar (QA)', capAr: 'خصم ثابت 15% بحد أقصى 75 ريال قطري', capEn: 'Flat 15% OFF up to 75 QAR' },
    KW: { tag: '@noon_kuwt', url: 'https://www.instagram.com/noon_kuwt/', ar: 'الكويت (KW)', en: 'Kuwait (KW)', capAr: 'خصم ثابت 15% بحد أقصى 6 دينار كويتي', capEn: 'Flat 15% OFF up to 6 KWD' },
    BH: { tag: '@noon_bahr', url: 'https://www.instagram.com/noon_bahr/', ar: 'البحرين (BH)', en: 'Bahrain (BH)', capAr: 'خصم ثابت 15% بحد أقصى 7.5 دينار بحريني', capEn: 'Flat 15% OFF up to 7.5 BHD' },
    OM: { tag: '@noon_Omn', url: 'https://www.instagram.com/noon_Omn/', ar: 'عُمان (OM)', en: 'Oman (OM)', capAr: 'خصم ثابت 15% بحد أقصى 7.5 ريال عُماني', capEn: 'Flat 15% OFF up to 7.5 OMR' }
  };
  return map[country] || map.QA;
}

function jan2027KpiHtml(kpiRaw, l) {
  var kpiVal = kpiText(kpiRaw, l).replace(/\.\s*$/, '');
  var padSide = l === 'ar' ? 'padding-right' : 'padding-left';
  if (l === 'ar') {
    return '<ul style="margin:0; ' + padSide + ':20px; padding-top:0; padding-bottom:0;">' +
      '<li style="margin-bottom:8px;"><strong>الهدف (KPI) ومدة الحملة:</strong> ' + kpiVal + '. تستمر الحملة <strong>من يوم 1 في الشهر وحتى نهاية الشهر</strong>، ويجب تحقيق عدد المشاهدات المتفق عليه خلال <strong>أسبوعين من نهاية الحملة بحد أقصى</strong>.</li>' +
      '<li style="margin-bottom:8px;"><strong>في حال عدم تحقيق عدد المشاهدات المتفق عليه، يجب الالتزام بالإجراءات التالية بالترتيب:</strong>' +
        '<ol style="margin:6px 0 4px 0; ' + padSide + ':20px;">' +
          '<li style="margin-bottom:4px;">عمل ترويج (Boost) للفيديو لحين الوصول لعدد المشاهدات المتفق عليه.</li>' +
          '<li style="margin-bottom:4px;">إعادة نشر الفيديو بشكل آخر يحقق عدد المشاهدات المتفق عليه.</li>' +
          '<li>لو لم يصل الفيديو لعدد المشاهدات المتفق عليه <strong>خلال أسبوعين من نهاية الحملة</strong>، يلتزم صانع المحتوى بعمل <strong>فيديو مجاني في الحملة التالية</strong>.</li>' +
        '</ol>' +
      '</li>' +
      '<li style="margin-bottom:6px;">يجب أن يظل المحتوى متاحاً على الحساب لمدة عام واحد على الأقل.</li>' +
      '<li>يحتفظ فريق نون بالحق في استخدام وإعادة توظيف المحتوى عبر المنصات التسويقية والإعلانية.</li>' +
    '</ul>';
  }
  return '<ul style="margin:0; ' + padSide + ':20px; padding-top:0; padding-bottom:0;">' +
    '<li style="margin-bottom:8px;"><strong>Target KPI &amp; Campaign Window:</strong> ' + kpiVal + '. The campaign runs <strong>from the 1st to the end of the month</strong>, and agreed views must be achieved within <strong>2 weeks after the campaign ends</strong>.</li>' +
    '<li style="margin-bottom:8px;"><strong>If the agreed views target is not met, the following steps apply in strict order:</strong>' +
      '<ol style="margin:6px 0 4px 0; ' + padSide + ':20px;">' +
        '<li style="margin-bottom:4px;">Promote/boost the video until the agreed number of views is reached.</li>' +
        '<li style="margin-bottom:4px;">Repost the video in an alternative format/cut to reach the agreed target views.</li>' +
        '<li>If the agreed views target is still not reached within <strong>2 weeks from the end of the campaign</strong>, a <strong>free video must be delivered in the following campaign</strong>.</li>' +
      '</ol>' +
    '</li>' +
    '<li style="margin-bottom:6px;">The content must remain live for at least 1 year.</li>' +
    '<li>noon reserves the right to use and repurpose the content across marketing and advertising platforms.</li>' +
  '</ul>';
}

function jan2027SectionBar(num, title, accentHex, l) {
  var pillBg = accentHex || '#111827';
  var pillFg = (pillBg === '#111827' || pillBg === '#141416') ? '#FEEE00' : '#FFFFFF';
  var numCell = '<td style="width:34px; vertical-align:middle; padding:0;"><div style="width:30px; height:26px; line-height:26px; background:' + pillBg + '; color:' + pillFg + '; font-size:11.5px; font-weight:800; text-align:center; border-radius:6px;">' + num + '</div></td>';
  var titleCell = '<td style="vertical-align:middle; padding:' + (l === 'ar' ? '0 10px 0 0' : '0 0 0 10px') + '; font-size:14.5px; font-weight:800; color:#0F172A; letter-spacing:-0.01em;">' + title + '</td>';
  return '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; margin:26px 0 12px 0; border-bottom:1px solid #E2E8F0;"><tr>' + numCell + titleCell + '</tr><tr><td colspan="2" style="height:8px; padding:0;"></td></tr></table>';
}

function buildJan2027Email(c, I, phase, dis, l, STATIC) {
  var resolvedPhase = resolvePhaseForCountry(phase, I && I.country);
  var p = (resolvedPhase && resolvedPhase[l]) || {};
  var inf = I.name || (l === 'ar' ? '[الاسم]' : '[Name]');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var edge = l === 'ar' ? 'border-right' : 'border-left';
  var align = l === 'ar' ? 'right' : 'left';
  var tInfo = jan2027TagInfo(I && I.country);
  var defCode = defaultCodeFor(I && I.country, c, I && I.phaseIx);
  var displayCode = hasCustomPromoInput(I && I.code) ? String(I.code).trim() : (defCode || 'PROMO15');
  var heroBadge = (resolvedPhase && resolvedPhase.isHero)
    ? (l === 'ar'
      ? ' &nbsp;<span style="display:inline-block; background:#FEF3C7; color:#92400E; border:1px solid #FDE68A; font-size:10.5px; font-weight:800; padding:1px 8px; border-radius:99px; vertical-align:middle;">الحملة الرئيسية</span>'
      : ' &nbsp;<span style="display:inline-block; background:#FEF3C7; color:#92400E; border:1px solid #FDE68A; font-size:10.5px; font-weight:800; padding:1px 8px; border-radius:99px; vertical-align:middle;">Hero Campaign</span>')
    : '';
  var offerText = ((dis && dis[l]) ? dis[l] : (l === 'ar' ? '<strong>استخدم كود ({CODE})</strong> — ' + tInfo.capAr : '<strong>Use code ({CODE})</strong> — ' + tInfo.capEn)).replace(/\{CODE\}/g, displayCode);
  var actionLines = String(p.action || '').replace(/\{CODE\}/g, displayCode).split(/\s+•\s+/).filter(Boolean).map(function (item) {
    return '<div style="margin-top:4px;">• ' + item + '</div>';
  }).join('');
  var hashtags = (resolvedPhase && resolvedPhase.countryHashtags && resolvedPhase.countryHashtags[I && I.country]) || (resolvedPhase && resolvedPhase.hashtags) || (c && c.hashtags) || '#noon #noonDeals';
  var briefAr = (c && c.briefUrlAr) || 'https://drive.google.com/file/d/1uDuBzP_am3QjJN-gzPkbv3ksoe-wqKWH/view?usp=drive_link';
  var briefEn = (c && c.briefUrlEn) || 'https://drive.google.com/file/d/17AlOSQJHdgnLQQU0rQKJoKVqbEvLgYsE/view?usp=drive_link';
  var guideUrl = (c && c.guideUrl) || 'https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view';
  var logoUrl = (c && c.logoUrl) || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';
  var portalLink = ((c && c.portalUrl) || 'https://noon-invoice.vercel.app/') + (((c && c.portalUrl) || '').indexOf('?') === -1 ? '?' : '&') + 'month=January';
  var kpiHtml = jan2027KpiHtml(I.kpi, l);

  if (l === 'ar') {
    return '<div style="font-family:Cairo,Segoe UI,Arial,sans-serif; color:#1E293B; font-size:14px; line-height:1.82; direction:rtl; text-align:right;">' +
      '<div style="margin-bottom:18px;">' +
        'مرحباً <strong>' + inf + '</strong>،<br><br>' +
        'نأمل أن تكون بخير ✨<br><br>' +
        'يسعدنا التعاون معك في <strong>' + c.nameAr + '</strong> داخل <strong>' + tInfo.ar + '</strong> خلال الفترة من <strong>1 إلى 31 يناير 2027</strong>. ' +
        'يلخّص هذا الإيميل شروط التعاقد والمخرجات والجدول الزمني والروابط الرسمية وتفاصيل الدفع، بينما تجد كافة الإرشادات الإبداعية الكاملة وقائمة "افعل ولا تفعل" داخل ملفات البريف المرفقة أدناه.' +
      '</div>' +

      '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #0284C7; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
        '<div style="font-size:11.5px; font-weight:800; color:#0369A1; margin-bottom:4px;">المرحلة المخصصة لك</div>' +
        '<div style="font-size:15px; font-weight:800; color:#0F172A;">' + (p.title || '') + heroBadge + ' &nbsp;<span style="color:#B45309; font-size:13px; font-weight:700;">(' + (p.date || '') + ')</span></div>' +
        '<div style="font-size:13px; color:#334155; margin-top:6px;"><strong>السوق المستهدف:</strong> ' + tInfo.ar + '</div>' +
        '<div style="font-size:13px; color:#334155; margin-top:2px;"><strong>الفئات:</strong> ' + (p.categories || '') + '</div>' +
        (actionLines ? '<div style="font-size:13px; color:#334155; margin-top:8px; padding-top:8px; border-top:1px solid #E2E8F0;"><strong>المطلوب باختصار:</strong>' + actionLines + '</div>' : '') +
      '</div>' +

      '<div style="background:#FFFBEB; border:1px solid #FDE68A; ' + edge + ':3px solid #D97706; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
        '<div style="font-size:11.5px; font-weight:800; color:#B45309; margin-bottom:6px;">كود الخصم الفعّال (جميع الفئات والمستخدمين)</div>' +
        '<div style="display:inline-block; background:#FFFFFF; border:1.5px dashed #D97706; color:#92400E; font-size:16.5px; font-weight:900; letter-spacing:1.2px; padding:3px 14px; border-radius:7px; margin-bottom:8px;">' + displayCode + '</div>' +
        '<div style="font-size:13.5px; color:#78350F;">' + offerText + '</div>' +
        '<div style="font-size:12.4px; color:#92400E; margin-top:8px; padding-top:8px; border-top:1px solid #FDE68A;"><strong>القاعدة الذهبية:</strong> يُذكر الكود منطوقاً في الفيديو، نصاً على الشاشة (3+ ثوانٍ)، في أعلى الكابشن، وفي الستوري برابط مباشر.</div>' +
      '</div>' +

      '<div style="border:1px solid #E2E8F0; border-radius:10px; overflow:hidden; margin:22px 0;">' +
        '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:13.2px;">' +
          '<tr style="background:#F8FAFC;"><th colspan="2" style="padding:11px 14px; color:#0F172A; text-align:' + align + '; font-size:13.5px; font-weight:800; border-bottom:1px solid #E2E8F0;">ملخص التعاقد والمخرجات والجدول الزمني</th></tr>' +
          '<tr style="background:#FFFFFF;"><td style="width:32%; padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">المنصة المتفق عليها</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">' + esc(I.platform || 'Instagram Reels / TikTok') + '<div style="font-size:12px; color:#64748B; margin-top:2px;">في حال النشر على TikTok، يُرجى إرسال الـ Spark Code فور النشر.</div></td></tr>' +
          '<tr style="background:#F8FAFC;"><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">المخرجات (ملفان)</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">فيديو قصير / ريلز (9:16) + ستوري داعمة — يُسلّم <strong>ملفان:</strong> (1) الفيديو المعدّل بالكامل + (2) النسخة الخام (RAW) بدون نصوص أو فلاتر.</td></tr>' +
          '<tr style="background:#FFFFFF;"><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">التسليم والنشر</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">تسليم المسودة: <strong>' + sub + '</strong><br>النشر المباشر (Go Live): <strong>' + live + '</strong><div style="color:#B91C1C; font-weight:700; font-size:12.4px; margin-top:4px;">الموافقة الخطية المسبقة على الفيديو والكابشن إلزامية قبل النشر.</div></td></tr>' +
          '<tr style="background:#F8FAFC;"><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">التاج والـ Collab والهاشتاجات</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">دعوة تعاون إلزامية إلى: <a href="' + tInfo.url + '" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">' + tInfo.tag + '</a> + <a href="https://www.instagram.com/noon/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon</a> + <a href="https://www.instagram.com/noon_uae/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon_uae</a><div style="color:#047857; font-weight:700; direction:ltr; unicode-bidi:isolate; text-align:' + align + '; margin-top:4px;">' + hashtags + '</div></td></tr>' +
          '<tr style="background:#FFFFFF;"><td style="padding:11px 14px; font-weight:700; color:#0F172A; vertical-align:top;">أهم ضوابط الهوية</td><td style="padding:11px 14px; color:#334155;">ظهور شعار noon الرسمي عند <strong>00:03–00:04 لمدة 5 ثوانٍ فقط</strong> ثم يختفي، وكتابة كلمة <strong>noon</strong> بحروف صغيرة دائماً. <span style="color:#64748B;">(التفاصيل الإبداعية الكاملة وقائمة افعل ولا تفعل في البريف أدناه)</span></td></tr>' +
        '</table>' +
      '</div>' +

      '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #475569; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
        '<div style="font-size:12.5px; font-weight:800; color:#0F172A; margin-bottom:8px;">الروابط الرسمية وملفات البريف (PDF)</div>' +
        '<div style="font-size:13.2px; line-height:2.0;">' +
          '• <strong>البريف الكامل بالعربية (PDF):</strong> <a href="' + briefAr + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">فتح الملف على Google Drive</a><br>' +
          '• <strong>البريف الكامل بالإنجليزية (PDF):</strong> <a href="' + briefEn + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">فتح الملف على Google Drive</a><br>' +
          '• <strong>الدليل الإبداعي (افعل ولا تفعل):</strong> <a href="' + guideUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">مشاهدة دليل التصوير المرجعي</a><br>' +
          '• <strong>شعارات noon الرسمية (Drive):</strong> <a href="' + logoUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">تحميل الشعار الرسمي</a>' +
        '</div>' +
      '</div>' +

      '<div style="background:#F8FDF9; border:1px solid #BBF7D0; ' + edge + ':3px solid #16A34A; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
        '<div style="font-size:12.5px; font-weight:800; color:#15803D; margin-bottom:8px;">الشروط المالية وإصدار الفاتورة</div>' +
        '<div style="font-size:13.8px; color:#0F172A; margin-bottom:6px;"><strong>قيمة الحملة المتفق عليها:</strong> ' + fee + '</div>' +
        '<div style="font-size:13.2px; color:#166534; margin-bottom:8px;">سيتم تحويل المبلغ إلى حسابك البنكي خلال مدة تتراوح بين <strong>شهر إلى شهر ونصف بحد أقصى</strong> (30 – 45 يوماً) من انتهاء الحملة (بعد 31 يناير 2027).</div>' +
        '<div style="font-size:13px; color:#166534; padding-top:8px; border-top:1px solid #DCFCE7;"><strong>بورتال الفواتير:</strong> يُرجى إصدار فاتورتك عبر <a href="' + portalLink + '" target="_blank" style="color:#15803D; font-weight:800; text-decoration:none; border-bottom:1px solid #86EFAC;">بورتال فواتير نون (شهر يناير)</a> — يتم توليد ملف PDF وتسليمه لفريقنا تلقائياً، ويمكنك الاحتفاظ بنسختك.</div>' +
      '</div>' +

      '<div style="margin:22px 0; padding:15px 18px; border:1px solid #E2E8F0; border-radius:10px; background:#FFFFFF;">' +
        '<div style="font-size:13px; font-weight:800; color:#0F172A; margin-bottom:10px;">مؤشرات الأداء (KPIs) وحقوق الاستخدام</div>' +
        '<div style="font-size:13px; color:#334155; line-height:1.82;">' + kpiHtml + '</div>' +
      '</div>' +

      '<div style="margin-top:22px;">' +
        '<strong>الخطوات التالية</strong><br>' +
        'يُرجى الرد لتأكيد توفرك وموافقتك على الشروط والجدول الزمني أعلاه حتى نرسل لك قائمة المنتجات المخصصة (SKUs) فوراً.<br><br>' +
        'إذا كان لديك أي استفسار، لا تتردد في التواصل معنا، متحمسون لرؤية إبداعك في حملة يناير!<br><br>' +
        'مع خالص التحيات،<br><strong>' + I.sender + '</strong><br><span style="color:#64748B;">فريق تسويق نون</span>' +
      '</div>' +
    '</div>';
  }

  return '<div style="font-family:Cairo,Segoe UI,Arial,sans-serif; color:#1E293B; font-size:14px; line-height:1.8; direction:ltr; text-align:left;">' +
    '<div style="margin-bottom:18px;">' +
      'Hi <strong>' + inf + '</strong>,<br><br>' +
      'We hope you’re doing well ✨<br><br>' +
      'We’re excited to collaborate with you on the <strong>' + c.nameEn + '</strong> in <strong>' + tInfo.en + '</strong>, running from <strong>January 1 to January 31, 2027</strong>. ' +
      'This email summarizes your agreement, deliverables, timeline, official links, and payment terms — full creative direction, typography, and Do\'s &amp; Don\'ts are inside the official PDF briefs below.' +
    '</div>' +

    '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #0284C7; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
      '<div style="font-size:11px; font-weight:800; color:#0369A1; text-transform:uppercase; letter-spacing:0.4px; margin-bottom:4px;">Assigned Campaign Phase</div>' +
      '<div style="font-size:15px; font-weight:800; color:#0F172A;">' + (p.title || '') + heroBadge + ' &nbsp;<span style="color:#B45309; font-size:13px; font-weight:700;">(' + (p.date || '') + ')</span></div>' +
      '<div style="font-size:13px; color:#334155; margin-top:6px;"><strong>Target Market:</strong> ' + tInfo.en + '</div>' +
      '<div style="font-size:13px; color:#334155; margin-top:2px;"><strong>Categories:</strong> ' + (p.categories || '') + '</div>' +
      (actionLines ? '<div style="font-size:13px; color:#334155; margin-top:8px; padding-top:8px; border-top:1px solid #E2E8F0;"><strong>Core Phase Deliverables:</strong>' + actionLines + '</div>' : '') +
    '</div>' +

    '<div style="background:#FFFBEB; border:1px solid #FDE68A; ' + edge + ':3px solid #D97706; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
      '<div style="font-size:11px; font-weight:800; color:#B45309; text-transform:uppercase; letter-spacing:0.4px; margin-bottom:6px;">Active Promo Code (All Categories &amp; All Users)</div>' +
      '<div style="display:inline-block; background:#FFFFFF; border:1.5px dashed #D97706; color:#92400E; font-size:16.5px; font-weight:900; letter-spacing:1.2px; padding:3px 14px; border-radius:7px; margin-bottom:8px;">' + displayCode + '</div>' +
      '<div style="font-size:13.5px; color:#78350F;">' + offerText + '</div>' +
      '<div style="font-size:12.4px; color:#92400E; margin-top:8px; padding-top:8px; border-top:1px solid #FDE68A;"><strong>Golden Rule:</strong> Include code ' + displayCode + ' spoken aloud, on-screen (3+ sec), in the top 2 caption lines, and in Stories with a link sticker.</div>' +
    '</div>' +

    '<div style="border:1px solid #E2E8F0; border-radius:10px; overflow:hidden; margin:22px 0;">' +
      '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:13.2px;">' +
        '<tr style="background:#F8FAFC;"><th colspan="2" style="padding:11px 14px; color:#0F172A; text-align:left; font-size:13.2px; font-weight:800; border-bottom:1px solid #E2E8F0;">Agreement, Deliverables &amp; Timeline Summary</th></tr>' +
        '<tr style="background:#FFFFFF;"><td style="width:30%; padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">Agreed Platform</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">' + esc(I.platform || 'Instagram Reels / TikTok') + '<div style="font-size:12px; color:#64748B; margin-top:2px;">If posting on TikTok, please share the Spark Code immediately after posting.</div></td></tr>' +
        '<tr style="background:#F8FAFC;"><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">Deliverables (2 Files)</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">1 Short Video / Reel (9:16) + companion Stories — submit <strong>2 files:</strong> (1) Fully Edited Video + (2) Clean RAW Footage (no text/filters).</td></tr>' +
        '<tr style="background:#FFFFFF;"><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">Draft &amp; Go-Live Dates</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">Draft Submission: <strong>' + sub + '</strong><br>Scheduled Go-Live: <strong>' + live + '</strong><div style="color:#B91C1C; font-weight:700; font-size:12.4px; margin-top:4px;">Explicit written approval on draft &amp; caption is strictly required prior to posting.</div></td></tr>' +
        '<tr style="background:#F8FAFC;"><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; font-weight:700; color:#0F172A; vertical-align:top;">Collab &amp; Hashtags</td><td style="padding:11px 14px; border-bottom:1px solid #E2E8F0; color:#334155;">Mandatory Collab invite to: <a href="' + tInfo.url + '" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">' + tInfo.tag + '</a> + <a href="https://www.instagram.com/noon/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon</a> + <a href="https://www.instagram.com/noon_uae/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon_uae</a><div style="color:#047857; font-weight:700; margin-top:4px;">' + hashtags + '</div></td></tr>' +
        '<tr style="background:#FFFFFF;"><td style="padding:11px 14px; font-weight:700; color:#0F172A; vertical-align:top;">Key Brand Compliance</td><td style="padding:11px 14px; color:#334155;">Official noon logo strictly at <strong>00:03–00:04 for 5 seconds only</strong> then remove, and always write <strong>noon</strong> in lowercase. <span style="color:#64748B;">(Full Do\'s &amp; Don\'ts inside the Brief below)</span></td></tr>' +
      '</table>' +
    '</div>' +

    '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #475569; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
      '<div style="font-size:12.5px; font-weight:800; color:#0F172A; margin-bottom:8px;">Official Links &amp; Campaign Briefs (PDF)</div>' +
      '<div style="font-size:13.2px; line-height:2.0;">' +
        '• <strong>English Campaign Brief (PDF):</strong> <a href="' + briefEn + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Open on Google Drive</a><br>' +
        '• <strong>Arabic Campaign Brief (PDF):</strong> <a href="' + briefAr + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Open on Google Drive</a><br>' +
        '• <strong>Creative Reference Guide (Do\'s &amp; Don\'ts):</strong> <a href="' + guideUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Watch Reference Guide</a><br>' +
        '• <strong>Official noon Logos (Google Drive):</strong> <a href="' + logoUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Download High-Res Logos</a>' +
      '</div>' +
    '</div>' +

    '<div style="background:#F8FDF9; border:1px solid #BBF7D0; ' + edge + ':3px solid #16A34A; border-radius:10px; padding:15px 18px; margin:20px 0;">' +
      '<div style="font-size:12.5px; font-weight:800; color:#15803D; margin-bottom:8px;">Payment Terms &amp; Invoice Submission</div>' +
      '<div style="font-size:13.8px; color:#0F172A; margin-bottom:6px;"><strong>Agreed Campaign Fee:</strong> ' + fee + '</div>' +
      '<div style="font-size:13.2px; color:#166534; margin-bottom:8px;">The payment will be transferred to your bank account within <strong>1 to 1.5 months maximum</strong> (30–45 days max) after the campaign ends (post January 31, 2027).</div>' +
      '<div style="font-size:13px; color:#166534; padding-top:8px; border-top:1px solid #DCFCE7;"><strong>Invoice Portal:</strong> Please generate your invoice via the <a href="' + portalLink + '" target="_blank" style="color:#15803D; font-weight:800; text-decoration:none; border-bottom:1px solid #86EFAC;">noon Invoice Portal (January)</a> — your PDF is created and delivered to our team automatically, and you keep a copy.</div>' +
    '</div>' +

    '<div style="margin:22px 0; padding:15px 18px; border:1px solid #E2E8F0; border-radius:10px; background:#FFFFFF;">' +
      '<div style="font-size:13px; font-weight:800; color:#0F172A; margin-bottom:10px;">Performance KPIs &amp; Content Rights</div>' +
      '<div style="font-size:13px; color:#334155; line-height:1.82;">' + kpiHtml + '</div>' +
    '</div>' +

    '<div style="margin-top:22px;">' +
      '<strong>Next Steps</strong><br>' +
      'Please reply to confirm your availability and agreement to the terms and timeline above, and we\'ll share your assigned SKU list right away.<br><br>' +
      'If you have any questions, feel free to reach out — we\'d love to see your creative take on the January campaign!<br><br>' +
      'Best regards,<br><strong>' + I.sender + '</strong><br><span style="color:#64748B;">noon Marketing Team</span>' +
    '</div>' +
  '</div>';
}

function buildJan2027Brief(c, I, phase, dis, l, STATIC) {
  var resolvedPhase = resolvePhaseForCountry(phase, I && I.country);
  var p = (resolvedPhase && resolvedPhase[l]) || {};
  var tInfo = jan2027TagInfo(I && I.country);
  var defCode = defaultCodeFor(I && I.country, c, I && I.phaseIx);
  var displayCode = hasCustomPromoInput(I && I.code) ? String(I.code).trim() : (defCode || 'PROMO15');
  var edge = l === 'ar' ? 'border-right' : 'border-left';
  var padLead = l === 'ar' ? 'padding-right:14px;' : 'padding-left:14px;';
  var align = l === 'ar' ? 'right' : 'left';
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var heroBadge = (resolvedPhase && resolvedPhase.isHero)
    ? (l === 'ar'
      ? ' &nbsp;<span style="display:inline-block; background:#FEF3C7; color:#92400E; border:1px solid #FDE68A; font-size:10.5px; font-weight:800; padding:1px 8px; border-radius:99px; vertical-align:middle;">الحملة الرئيسية</span>'
      : ' &nbsp;<span style="display:inline-block; background:#FEF3C7; color:#92400E; border:1px solid #FDE68A; font-size:10.5px; font-weight:800; padding:1px 8px; border-radius:99px; vertical-align:middle;">Hero Campaign</span>')
    : '';
  var hashtags = (resolvedPhase && resolvedPhase.countryHashtags && resolvedPhase.countryHashtags[I && I.country]) || (resolvedPhase && resolvedPhase.hashtags) || (c && c.hashtags) || '#noon #noonDeals';
  var briefAr = (c && c.briefUrlAr) || 'https://drive.google.com/file/d/1uDuBzP_am3QjJN-gzPkbv3ksoe-wqKWH/view?usp=drive_link';
  var briefEn = (c && c.briefUrlEn) || 'https://drive.google.com/file/d/17AlOSQJHdgnLQQU0rQKJoKVqbEvLgYsE/view?usp=drive_link';
  var guideUrl = (c && c.guideUrl) || 'https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view';
  var logoUrl = (c && c.logoUrl) || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';
  var portalLink = ((c && c.portalUrl) || 'https://noon-invoice.vercel.app/') + (((c && c.portalUrl) || '').indexOf('?') === -1 ? '?' : '&') + 'month=January';
  var actionItems = String(p.action || '').replace(/\{CODE\}/g, displayCode).split(/\s+•\s+/).filter(Boolean).map(function (item) {
    return '<div style="margin-bottom:6px;">• ' + item + '</div>';
  }).join('');
  var offerText = ((dis && dis[l]) ? dis[l] : (l === 'ar' ? '<strong>استخدم كود ({CODE})</strong> — ' + tInfo.capAr : '<strong>Use code ({CODE})</strong> — ' + tInfo.capEn)).replace(/\{CODE\}/g, displayCode);
  var kpiHtml = jan2027KpiHtml(I.kpi, l);

  if (l === 'ar') {
    return '<div style="font-family:Cairo,Segoe UI,Arial,sans-serif; color:#334155; font-size:13.8px; line-height:1.82; direction:rtl; text-align:right;">' +
      '<div style="' + edge + ':4px solid #FEEE00; ' + padLead + ' padding-bottom:6px; margin-bottom:16px; border-bottom:1px solid #E2E8F0;">' +
        '<div style="font-size:16.5px; font-weight:800; color:#0F172A; margin-bottom:3px;">' + c.nameAr + '</div>' +
        '<div style="font-size:12.5px; font-weight:600; color:#64748B;">بريف المؤثر والدليل الإبداعي — حملة يناير لدول الخليج</div>' +
      '</div>' +

      jan2027SectionBar('01', 'المرحلة المخصصة والتوجيه الإبداعي', '#0369A1', l) +
      '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #0284C7; border-radius:10px; padding:16px 18px;">' +
        '<div style="font-size:15px; font-weight:800; color:#0F172A; margin-bottom:6px;">' + (p.title || '') + heroBadge + ' &nbsp;<span style="color:#B45309; font-size:13px; font-weight:700;">(' + (p.date || '') + ')</span></div>' +
        '<div style="margin-bottom:10px; font-size:13.2px; color:#334155;"><strong>الفئات المستهدفة:</strong> ' + (p.categories || '') + '</div>' +
        '<div style="font-size:13.2px; color:#0F172A;">' +
          '<div style="font-weight:800; margin-bottom:6px;">متطلبات المحتوى:</div>' +
          actionItems +
          '<div>• الترويج لكود الخصم (<strong>' + displayCode + '</strong>) عبر الفيديو وعلى الشاشة وفي الكابشن والستوري.</div>' +
        '</div>' +
      '</div>' +
      '<div style="margin-top:14px; padding:0 4px; font-size:13.2px; color:#334155;">' +
        '<div style="margin-bottom:8px;"><strong>زوايا محتوى مقترحة:</strong> ' + (p.msg || '') + '</div>' +
        '<div style="font-weight:800; color:#0F172A; margin-bottom:4px;">الخطوط الموصى بها (ثنائية اللغة):</div>' +
        '<div style="margin-bottom:3px;">• <strong>الإنجليزية:</strong> Cairo, Rubik, Elegant</div>' +
        '<div>• <strong>العربية:</strong> BLK القاهرة، BLK الإسكندرية، BLK تجول</div>' +
      '</div>' +

      jan2027SectionBar('02', 'نظرة عامة والفئات الثمان في الحملة', '#111827', l) +
      '<div style="font-size:13.3px; margin-bottom:10px;">تهدف حملة يناير 2027 في دول الخليج (قطر، الكويت، البحرين، وعُمان) إلى زيادة تنزيلات تطبيق noon، وتعزيز استكشاف الفئات الموسمية الكبرى، وتحفيز المشتريات عبر محتوى واقعي يبرز الـ SKUs المحددة وكود <strong>' + displayCode + '</strong>.</div>' +
      '<div style="border:1px solid #E2E8F0; border-radius:8px; overflow:hidden;">' +
        '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12.6px;">' +
          '<tr><td style="width:25%; background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-left:1px solid #E2E8F0; padding:8px 10px;"><strong>1. التخييم والكشتات</strong></td><td style="width:25%; background:#FFFFFF; border-bottom:1px solid #E2E8F0; border-left:1px solid #E2E8F0; padding:8px 10px;"><strong>2. التكنولوجيا والإلكترونيات</strong></td><td style="width:25%; background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-left:1px solid #E2E8F0; padding:8px 10px;"><strong>3. تجهيزات رمضان</strong></td><td style="width:25%; background:#FFFFFF; border-bottom:1px solid #E2E8F0; padding:8px 10px;"><strong>4. العودة للمدارس</strong></td></tr>' +
          '<tr><td style="background:#FFFFFF; border-left:1px solid #E2E8F0; padding:8px 10px;"><strong>5. المنزل والمطبخ</strong></td><td style="background:#F8FAFC; border-left:1px solid #E2E8F0; padding:8px 10px;"><strong>6. الأجهزة الصغيرة</strong></td><td style="background:#FFFFFF; border-left:1px solid #E2E8F0; padding:8px 10px;"><strong>7. الجمال والعطور</strong></td><td style="background:#F8FAFC; padding:8px 10px;"><strong>8. الأزياء واللايف ستايل</strong></td></tr>' +
        '</table>' +
      '</div>' +

      jan2027SectionBar('03', 'كود الخصم الفعّال (' + displayCode + ') وحدود دول الخليج', '#B45309', l) +
      '<div style="border:1px solid #FDE68A; border-radius:8px; overflow:hidden; margin-bottom:14px;">' +
        '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; text-align:center; font-size:12.8px;">' +
          '<tr>' +
            '<td style="width:25%; background:#FFFBEB; border-left:1px solid #FDE68A; padding:10px 8px;"><strong>قطر (QA)</strong><br><span style="color:#92400E; font-weight:800;">15% · حتى 75 ر.ق</span></td>' +
            '<td style="width:25%; background:#FFFBEB; border-left:1px solid #FDE68A; padding:10px 8px;"><strong>الكويت (KW)</strong><br><span style="color:#92400E; font-weight:800;">15% · حتى 6 د.ك</span></td>' +
            '<td style="width:25%; background:#FFFBEB; border-left:1px solid #FDE68A; padding:10px 8px;"><strong>البحرين (BH)</strong><br><span style="color:#92400E; font-weight:800;">15% · حتى 7.5 د.ب</span></td>' +
            '<td style="width:25%; background:#FFFBEB; padding:10px 8px;"><strong>عُمان (OM)</strong><br><span style="color:#92400E; font-weight:800;">15% · حتى 7.5 ر.ع</span></td>' +
          '</tr>' +
        '</table>' +
      '</div>' +
      '<div style="background:#FFFBEB; border:1px solid #FDE68A; ' + edge + ':3px solid #D97706; border-radius:10px; padding:14px 18px; font-size:13.2px; color:#78350F;">' +
        '<div style="margin-bottom:10px;">' + offerText + '</div>' +
        '<div style="font-weight:800; color:#92400E; margin-bottom:4px;">القاعدة الذهبية — يجب ظهور الكود في 4 مواضع معاً:</div>' +
        '<div style="margin-bottom:3px;">1. منطوقاً بصوتك بوضوح داخل الفيديو.</div>' +
        '<div style="margin-bottom:3px;">2. نصاً بارزاً على الشاشة لمدة 3 ثوانٍ على الأقل.</div>' +
        '<div style="margin-bottom:3px;">3. في أول سطرين من الكابشن.</div>' +
        '<div>4. في الستوري مع ستيكر رابط مباشر (مع إظهار تطبيقه عند الدفع Checkout).</div>' +
      '</div>' +

      jan2027SectionBar('04', 'قواعد هوية noon وتصوير الفيديو', '#B45309', l) +
      '<div style="background:#FFFFFF; border:1px solid #E2E8F0; border-radius:10px; padding:16px 18px; font-size:13.3px;">' +
        '<div style="margin-bottom:10px;"><strong>1. قاعدة اللوجو (5 ثوانٍ فقط):</strong> يظهر شعار noon الرسمي في الثانية 3 أو 4 (<strong>00:03 – 00:04</strong>) لمدة <strong>5 ثوانٍ فقط ثم يختفي</strong>. ممنوع ظهوره في أول ثانيتين أو إبقاؤه طوال الفيديو (<a href="' + logoUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">تحميل الشعار الرسمي</a>).</div>' +
        '<div style="margin-bottom:10px;"><strong>2. كرتونة noon الصفراء:</strong> مرحب بظهورها أو تصوير فتح الصندوق (Unboxing) بعفوية في أي وقت ضمن سياق القصة.</div>' +
        '<div style="margin-bottom:10px;"><strong>3. كتابة اسم البراند:</strong> تُكتب كلمة <strong>noon</strong> دائماً بحروف صغيرة بالإنجليزية (وليس NOON أو Noon في كل النصوص والكابشن).</div>' +
        '<div><strong>4. تسجيل الشاشة والـ SKUs:</strong> استخدام تسجيل شاشة مباشر وعالي النقاء لتطبيق noon يُظهر بانر المرحلة، وتجربة الـ SKUs المحددة، وتطبيق كود <strong>' + displayCode + '</strong>.</div>' +
      '</div>' +

      jan2027SectionBar('05', 'قائمة الاعتماد: افعل ولا تفعل', '#111827', l) +
      '<div style="border:1px solid #E2E8F0; border-radius:8px; overflow:hidden;">' +
        '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:13px;">' +
          '<tr>' +
            '<th style="width:50%; background:#ECFDF5; color:#065F46; padding:10px 14px; text-align:' + align + '; border-bottom:1px solid #D1FAE5; border-left:1px solid #E2E8F0; font-weight:800;">افعل — ممارسات مطلوبة (✓)</th>' +
            '<th style="width:50%; background:#FEF2F2; color:#991B1B; padding:10px 14px; text-align:' + align + '; border-bottom:1px solid #FECACA; font-weight:800;">لا تفعل — أسباب الرفض (✗)</th>' +
          '</tr>' +
          '<tr><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; border-left:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ ابدأ بخطّاف عفوي في أول 3 ثوانٍ (ريلز 9:16).</td><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ لا تُظهر شعار noon في أول ثانيتين (00:00 – 00:02).</td></tr>' +
          '<tr><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-left:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ أظهر اللوجو الرسمي عند 00:03–00:04 لمدة 5 ثوانٍ فقط ثم أخفه.</td><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ لا تترك اللوجو ظاهراً طوال مدة الفيديو (5 ثوانٍ كحد أقصى).</td></tr>' +
          '<tr><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; border-left:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ استخدم تسجيل شاشة مباشر لبانر المرحلة واختبار عملي للـ SKUs.</td><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ لا تصوّر شاشة هاتف آخر بكاميرا خارجية.</td></tr>' +
          '<tr><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-left:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ انطق كود ' + displayCode + ' وأظهره على الشاشة 3+ ثوانٍ واكتب noon بحروف صغيرة.</td><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ لا تكتفِ بالكود في الكابشن فقط، ولا تخلط تواريخ دول أخرى.</td></tr>' +
          '<tr><td style="background:#FFFFFF; border-left:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ سلّم الفيديو المعدّل + الخام (RAW) + الكابشن للموافقة الخطية.</td><td style="background:#FFFFFF; padding:10px 14px; color:#991B1B;">✗ لا تنشر قبل الموافقة الخطية الصريحة أو بدون دعوات Collab.</td></tr>' +
        '</table>' +
      '</div>' +

      jan2027SectionBar('06', 'التاج ودعوات التعاون والروابط الرسمية', '#15803D', l) +
      '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #16A34A; border-radius:10px; padding:16px 18px; font-size:13.3px;">' +
        '<div style="margin-bottom:6px;"><strong>حساب دولتك (' + tInfo.ar + '):</strong> <a href="' + tInfo.url + '" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">' + tInfo.tag + '</a></div>' +
        '<div style="margin-bottom:6px;"><strong>الحسابات الرئيسية الإلزامية على كل منشور:</strong> <a href="https://www.instagram.com/noon/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon</a> + <a href="https://www.instagram.com/noon_uae/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon_uae</a></div>' +
        '<div style="margin-bottom:14px;"><strong>هاشتاجات المرحلة المعتمدة:</strong> <span style="color:#047857; font-weight:800; direction:ltr; unicode-bidi:isolate;">' + hashtags + '</span></div>' +
        '<div style="padding-top:12px; border-top:1px solid #E2E8F0; line-height:2.0;">' +
          '• <strong>البريف العربي (PDF):</strong> <a href="' + briefAr + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">فتح الملف على Google Drive</a><br>' +
          '• <strong>البريف الإنجليزي (PDF):</strong> <a href="' + briefEn + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">فتح الملف على Google Drive</a><br>' +
          '• <strong>دليل التصوير (افعل ولا تفعل):</strong> <a href="' + guideUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">مشاهدة الدليل الإبداعي</a><br>' +
          '• <strong>الشعارات الرسمية (Drive):</strong> <a href="' + logoUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">تحميل الشعار الرسمي</a>' +
        '</div>' +
      '</div>' +

      jan2027SectionBar('07', 'المخرجات والمراجعة والجدول الزمني وسياسة الدفع والـ KPI', '#15803D', l) +
      '<div style="background:#FFFFFF; border:1px solid #E2E8F0; border-radius:10px; padding:16px 18px; font-size:13.3px;">' +
        '<div style="margin-bottom:8px;"><strong>المنصة المتفق عليها:</strong> ' + esc(I.platform || 'Instagram Reels / TikTok') + '</div>' +
        '<div style="margin-bottom:8px;"><strong>TikTok Spark Code:</strong> إن كانت TikTok ضمن المنصات، يُرجى إرسال الـ Spark Code فور النشر.</div>' +
        '<div style="margin-bottom:8px;"><strong>المخرجات (ملفان):</strong> 1 ريلز / فيديو قصير (9:16) + ستوري داعمة — تسليم: (1) الفيديو المعدّل بالكامل + (2) النسخة الخام (RAW) بدون نصوص أو فلاتر.</div>' +
        '<div style="margin-bottom:8px;"><strong>المراجعة والموافقة المسبقة:</strong> يُمنع النشر قبل استلام الموافقة الخطية الصريحة على الفيديو والكابشن.</div>' +
        '<div style="margin-bottom:8px;"><strong>الجدول الزمني:</strong> تسليم المسودة <strong>' + sub + '</strong> — النشر المباشر <strong>' + live + '</strong> (ضمن 1 – 31 يناير 2027).</div>' +
        '<div style="margin-bottom:12px;"><strong>سياسة الدفع وإصدار الفاتورة:</strong> يتم التحويل البنكي خلال مدة تتراوح بين <strong>شهر إلى شهر ونصف بحد أقصى</strong> (30 – 45 يوماً) من انتهاء الحملة (بعد 31 يناير 2027) عبر <a href="' + portalLink + '" target="_blank" style="color:#15803D; font-weight:800; text-decoration:none; border-bottom:1px solid #86EFAC;">بورتال فواتير noon (شهر يناير)</a>. <span style="color:#64748B;">(قيمة التعاقد المالية مؤكدة بشكل سري في إيميل الاتفاق الرسمي)</span></div>' +
        '<div style="padding-top:12px; border-top:1px solid #E2E8F0; font-size:13px; color:#334155; line-height:1.82;">' + kpiHtml + '</div>' +
      '</div>' +
    '</div>';
  }

  return '<div style="font-family:Cairo,Segoe UI,Arial,sans-serif; color:#334155; font-size:13.8px; line-height:1.8; direction:ltr; text-align:left;">' +
    '<div style="' + edge + ':4px solid #FEEE00; ' + padLead + ' padding-bottom:6px; margin-bottom:16px; border-bottom:1px solid #E2E8F0;">' +
      '<div style="font-size:16.5px; font-weight:800; color:#0F172A; margin-bottom:3px;">' + c.nameEn + '</div>' +
      '<div style="font-size:12px; font-weight:700; color:#64748B; text-transform:uppercase; letter-spacing:0.6px;">Influencer Brief &amp; Brand Guidelines — GCC January Campaign</div>' +
    '</div>' +

    jan2027SectionBar('01', 'Assigned Phase & Creative Direction', '#0369A1', l) +
    '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #0284C7; border-radius:10px; padding:16px 18px;">' +
      '<div style="font-size:15px; font-weight:800; color:#0F172A; margin-bottom:6px;">' + (p.title || '') + heroBadge + ' &nbsp;<span style="color:#B45309; font-size:13px; font-weight:700;">(' + (p.date || '') + ')</span></div>' +
      '<div style="margin-bottom:10px; font-size:13.2px; color:#334155;"><strong>Categories:</strong> ' + (p.categories || '') + '</div>' +
      '<div style="font-size:13.2px; color:#0F172A;">' +
        '<div style="font-weight:800; margin-bottom:6px;">Content Requirements:</div>' +
        actionItems +
        '<div>• Promote promo code (<strong>' + displayCode + '</strong>) across spoken audio, on-screen text, caption &amp; Stories.</div>' +
      '</div>' +
    '</div>' +
    '<div style="margin-top:14px; padding:0 4px; font-size:13.2px; color:#334155;">' +
      '<div style="margin-bottom:8px;"><strong>Suggested Creative Angles:</strong> ' + (p.msg || '') + '</div>' +
      '<div style="font-weight:800; color:#0F172A; margin-bottom:4px;">Recommended Bilingual Fonts:</div>' +
      '<div style="margin-bottom:3px;">• <strong>English:</strong> Cairo, Rubik, Elegant</div>' +
      '<div>• <strong>Arabic:</strong> BLK Alexandria, BLK Cairo, BLK Tajawal</div>' +
    '</div>' +

    jan2027SectionBar('02', 'Campaign Overview & 8 Featured Categories', '#111827', l) +
    '<div style="font-size:13.3px; margin-bottom:10px;">This January 2027 GCC campaign (Qatar, Kuwait, Bahrain &amp; Oman) drives noon app installs, seasonal category exploration, and hero SKU purchases through authentic creator content featuring code <strong>' + displayCode + '</strong>.</div>' +
    '<div style="border:1px solid #E2E8F0; border-radius:8px; overflow:hidden;">' +
      '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12.6px;">' +
        '<tr><td style="width:25%; background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-right:1px solid #E2E8F0; padding:8px 10px;"><strong>1. Camping &amp; Outdoor</strong></td><td style="width:25%; background:#FFFFFF; border-bottom:1px solid #E2E8F0; border-right:1px solid #E2E8F0; padding:8px 10px;"><strong>2. Electronics &amp; Tech</strong></td><td style="width:25%; background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-right:1px solid #E2E8F0; padding:8px 10px;"><strong>3. Ramadan Essentials</strong></td><td style="width:25%; background:#FFFFFF; border-bottom:1px solid #E2E8F0; padding:8px 10px;"><strong>4. Back to School</strong></td></tr>' +
        '<tr><td style="background:#FFFFFF; border-right:1px solid #E2E8F0; padding:8px 10px;"><strong>5. Home &amp; Kitchen</strong></td><td style="background:#F8FAFC; border-right:1px solid #E2E8F0; padding:8px 10px;"><strong>6. Small Appliances</strong></td><td style="background:#FFFFFF; border-right:1px solid #E2E8F0; padding:8px 10px;"><strong>7. Beauty &amp; Fragrances</strong></td><td style="background:#F8FAFC; padding:8px 10px;"><strong>8. Fashion &amp; Lifestyle</strong></td></tr>' +
      '</table>' +
    '</div>' +

    jan2027SectionBar('03', 'Active Promo Code (' + displayCode + ') & GCC Market Caps', '#B45309', l) +
    '<div style="border:1px solid #FDE68A; border-radius:8px; overflow:hidden; margin-bottom:14px;">' +
      '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; text-align:center; font-size:12.8px;">' +
        '<tr>' +
          '<td style="width:25%; background:#FFFBEB; border-right:1px solid #FDE68A; padding:10px 8px;"><strong>Qatar (QA)</strong><br><span style="color:#92400E; font-weight:800;">15% · up to 75 QAR</span></td>' +
          '<td style="width:25%; background:#FFFBEB; border-right:1px solid #FDE68A; padding:10px 8px;"><strong>Kuwait (KW)</strong><br><span style="color:#92400E; font-weight:800;">15% · up to 6 KWD</span></td>' +
          '<td style="width:25%; background:#FFFBEB; border-right:1px solid #FDE68A; padding:10px 8px;"><strong>Bahrain (BH)</strong><br><span style="color:#92400E; font-weight:800;">15% · up to 7.5 BHD</span></td>' +
          '<td style="width:25%; background:#FFFBEB; padding:10px 8px;"><strong>Oman (OM)</strong><br><span style="color:#92400E; font-weight:800;">15% · up to 7.5 OMR</span></td>' +
        '</tr>' +
      '</table>' +
    '</div>' +
    '<div style="background:#FFFBEB; border:1px solid #FDE68A; ' + edge + ':3px solid #D97706; border-radius:10px; padding:14px 18px; font-size:13.2px; color:#78350F;">' +
      '<div style="margin-bottom:10px;">' + offerText + '</div>' +
      '<div style="font-weight:800; color:#92400E; margin-bottom:4px;">The Golden Rule — Include the Code in All 4 Touchpoints:</div>' +
      '<div style="margin-bottom:3px;">1. Spoken aloud clearly inside the video.</div>' +
      '<div style="margin-bottom:3px;">2. Displayed as bold on-screen text for 3+ seconds.</div>' +
      '<div style="margin-bottom:3px;">3. Placed within the top 2 lines of the caption.</div>' +
      '<div>4. Featured in Stories with a direct link sticker (plus checkout demo).</div>' +
    '</div>' +

    jan2027SectionBar('04', 'Brand Identity & Video Production Rules', '#B45309', l) +
    '<div style="background:#FFFFFF; border:1px solid #E2E8F0; border-radius:10px; padding:16px 18px; font-size:13.3px;">' +
      '<div style="margin-bottom:10px;"><strong>1. 5-Second Logo Rule:</strong> Show the official noon logo strictly at <strong>00:03–00:04 for ONLY 5 seconds</strong> then remove it. Zero logo in 00:00–00:02 or throughout the full video (<a href="' + logoUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Download Official Logos</a>).</div>' +
      '<div style="margin-bottom:10px;"><strong>2. noon Delivery Box:</strong> Featuring the yellow delivery box or natural unboxing is welcome anytime within your story.</div>' +
      '<div style="margin-bottom:10px;"><strong>3. Lowercase "noon":</strong> Always spell <strong>noon</strong> strictly in lowercase everywhere (never NOON or Noon).</div>' +
      '<div><strong>4. Native App Screen Recording &amp; SKUs:</strong> Show your phase banner natively inside the noon app, demo assigned SKUs &amp; enter <strong>' + displayCode + '</strong> at checkout.</div>' +
    '</div>' +

    jan2027SectionBar('05', 'Approval Checklist: Do\'s & Don\'ts', '#111827', l) +
    '<div style="border:1px solid #E2E8F0; border-radius:8px; overflow:hidden;">' +
      '<table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:13px;">' +
        '<tr>' +
          '<th style="width:50%; background:#ECFDF5; color:#065F46; padding:10px 14px; text-align:left; border-bottom:1px solid #D1FAE5; border-right:1px solid #E2E8F0; font-weight:800;">DO — Mandatory Best Practices (✓)</th>' +
          '<th style="width:50%; background:#FEF2F2; color:#991B1B; padding:10px 14px; text-align:left; border-bottom:1px solid #FECACA; font-weight:800;">DON\'T — Rejection Triggers (✗)</th>' +
        '</tr>' +
        '<tr><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; border-right:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ Open with an engaging 3-sec lifestyle hook (9:16 vertical).</td><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ Do NOT show the noon logo in 00:00–00:02.</td></tr>' +
        '<tr><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-right:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ Show the official logo at 00:03–00:04 for 5s only then hide it.</td><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ Do NOT keep the logo pinned all video (5s max).</td></tr>' +
        '<tr><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; border-right:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ Screen-record your phase banner natively &amp; demo SKUs.</td><td style="background:#FFFFFF; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ Do NOT film another phone with an external camera.</td></tr>' +
        '<tr><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; border-right:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ Speak &amp; show ' + displayCode + ' for 3+ sec; spell "noon" lowercase.</td><td style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; padding:10px 14px; color:#991B1B;">✗ Do NOT leave ' + displayCode + ' in caption only or mix country dates.</td></tr>' +
        '<tr><td style="background:#FFFFFF; border-right:1px solid #E2E8F0; padding:10px 14px; color:#166534;">✓ Submit Edited + RAW footage + caption for written sign-off.</td><td style="background:#FFFFFF; padding:10px 14px; color:#991B1B;">✗ Do NOT post before written approval or skip Collab invites.</td></tr>' +
      '</table>' +
    '</div>' +

    jan2027SectionBar('06', 'Tagging, Collab Accounts & Official Links', '#15803D', l) +
    '<div style="background:#F8FAFC; border:1px solid #E2E8F0; ' + edge + ':3px solid #16A34A; border-radius:10px; padding:16px 18px; font-size:13.3px;">' +
      '<div style="margin-bottom:6px;"><strong>Territory Account (' + tInfo.en + '):</strong> <a href="' + tInfo.url + '" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">' + tInfo.tag + '</a></div>' +
      '<div style="margin-bottom:6px;"><strong>Official Main Accounts (Mandatory on ALL posts):</strong> <a href="https://www.instagram.com/noon/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon</a> + <a href="https://www.instagram.com/noon_uae/" target="_blank" style="color:#0369A1; font-weight:800; text-decoration:none;">@noon_uae</a></div>' +
      '<div style="margin-bottom:14px;"><strong>Approved Phase Hashtags:</strong> <span style="color:#047857; font-weight:800;">' + hashtags + '</span></div>' +
      '<div style="padding-top:12px; border-top:1px solid #E2E8F0; line-height:2.0;">' +
        '• <strong>English Brief (PDF):</strong> <a href="' + briefEn + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Open on Google Drive</a><br>' +
        '• <strong>Arabic Brief (PDF):</strong> <a href="' + briefAr + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Open on Google Drive</a><br>' +
        '• <strong>Creative Reference Guide:</strong> <a href="' + guideUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Watch Do\'s &amp; Don\'ts Guide</a><br>' +
        '• <strong>Official noon Logos:</strong> <a href="' + logoUrl + '" target="_blank" style="color:#0284C7; font-weight:700; text-decoration:none; border-bottom:1px solid #BAE6FD;">Download High-Res Logos</a>' +
      '</div>' +
    '</div>' +

    jan2027SectionBar('07', 'Deliverables, Approval, Timeline, Payment Policy & KPIs', '#15803D', l) +
    '<div style="background:#FFFFFF; border:1px solid #E2E8F0; border-radius:10px; padding:16px 18px; font-size:13.3px;">' +
      '<div style="margin-bottom:8px;"><strong>Agreed Platform:</strong> ' + esc(I.platform || 'Instagram Reels / TikTok') + '</div>' +
      '<div style="margin-bottom:8px;"><strong>TikTok Spark Code:</strong> If TikTok is included, share the Spark Code immediately after posting.</div>' +
      '<div style="margin-bottom:8px;"><strong>Deliverables (2 Files):</strong> 1 Vertical Short Video / Reel (9:16) + companion Stories — submit: (1) Fully Edited Video + (2) Clean RAW Footage (no text/filters).</div>' +
      '<div style="margin-bottom:8px;"><strong>Review &amp; Written Pre-Approval:</strong> Do NOT post before receiving explicit written approval on your draft &amp; caption.</div>' +
      '<div style="margin-bottom:8px;"><strong>Timeline:</strong> Draft Submission <strong>' + sub + '</strong> — Scheduled Go-Live <strong>' + live + '</strong> (January 1–31, 2027).</div>' +
      '<div style="margin-bottom:12px;"><strong>Payment Policy &amp; Invoice Portal:</strong> Bank transfer within <strong>1 to 1.5 months maximum</strong> (30–45 days max) after the campaign ends (post Jan 31, 2027) via <a href="' + portalLink + '" target="_blank" style="color:#15803D; font-weight:800; text-decoration:none; border-bottom:1px solid #86EFAC;">noon Invoice Portal (January)</a>. <span style="color:#64748B;">(Individual fee is confirmed privately in your collaboration email)</span></div>' +
      '<div style="padding-top:12px; border-top:1px solid #E2E8F0; font-size:13px; color:#334155; line-height:1.82;">' + kpiHtml + '</div>' +
    '</div>' +
  '</div>';
}

function buildJan2027BriefText(c, I, phase, dis, l, STATIC) {
  var resolvedPhase = resolvePhaseForCountry(phase, I && I.country);
  var p = (resolvedPhase && resolvedPhase[l]) || {};
  var tInfo = jan2027TagInfo(I && I.country);
  var defCode = defaultCodeFor(I && I.country, c, I && I.phaseIx);
  var displayCode = hasCustomPromoInput(I && I.code) ? String(I.code).trim() : (defCode || 'PROMO15');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var heroNote = (resolvedPhase && resolvedPhase.isHero) ? (l === 'ar' ? ' — الحملة الرئيسية' : ' — Hero Campaign') : '';
  var hashtags = (resolvedPhase && resolvedPhase.countryHashtags && resolvedPhase.countryHashtags[I && I.country]) || (resolvedPhase && resolvedPhase.hashtags) || (c && c.hashtags) || '#noon #noonDeals';
  var briefAr = (c && c.briefUrlAr) || 'https://drive.google.com/file/d/1uDuBzP_am3QjJN-gzPkbv3ksoe-wqKWH/view?usp=drive_link';
  var briefEn = (c && c.briefUrlEn) || 'https://drive.google.com/file/d/17AlOSQJHdgnLQQU0rQKJoKVqbEvLgYsE/view?usp=drive_link';
  var guideUrl = (c && c.guideUrl) || 'https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view';
  var logoUrl = (c && c.logoUrl) || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';
  var portalLink = ((c && c.portalUrl) || 'https://noon-invoice.vercel.app/') + (((c && c.portalUrl) || '').indexOf('?') === -1 ? '?' : '&') + 'month=January';
  var actionText = stripHtml(p.action || '');
  var offerText = stripHtml(((dis && dis[l]) ? dis[l] : (l === 'ar' ? tInfo.capAr : tInfo.capEn)).replace(/\{CODE\}/g, displayCode));

  if (l === 'ar') {
    return '================================================================================\n' +
      'بريف المؤثرين الرسمي — شركة نون (دول الخليج)\n' +
      c.nameAr + '\n' +
      'الدولة المستهدفة: ' + tInfo.ar + (I.name ? ' | صانع المحتوى: ' + I.name : '') + '\n' +
      'فترة الحملة: 1 – 31 يناير 2027 | كود الخصم الفعّال: ' + displayCode + '\n' +
      '================================================================================\n\n' +
      '01. المرحلة المخصصة لك ومتطلبات المحتوى:\n' +
      '• المرحلة: ' + (p.title || '') + heroNote + ' (' + (p.date || '') + ')\n' +
      '• الفئات المستهدفة: ' + (p.categories || '') + '\n' +
      '• المطلوب في المحتوى:\n' + actionText + '\n' +
      '• الترويج لكود الخصم (' + displayCode + ') في الفيديو وعلى الشاشة وفي الكابشن والستوري.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '02. الفئات الثمان المميزة عبر دول الخليج:\n' +
      '1. التخييم والكشتات الشتوية (Camping & Outdoor)\n' +
      '2. التكنولوجيا والإلكترونيات (Electronics & Tech)\n' +
      '3. تجهيزات رمضان المبكرة (Ramadan Essentials)\n' +
      '4. العودة للمدارس (Back to School)\n' +
      '5. المنزل والمطبخ (Home & Kitchen)\n' +
      '6. الأجهزة الصغيرة (Small Appliances)\n' +
      '7. الجمال والعطور (Beauty & Fragrances)\n' +
      '8. الأزياء واللايف ستايل (Fashion & Lifestyle)\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '03. كود الخصم الفعّال (' + displayCode + ') وحدود دول الخليج:\n' +
      '• قطر (QA): خصم 15% حتى 75 ريال قطري\n' +
      '• الكويت (KW): خصم 15% حتى 6 دينار كويتي\n' +
      '• البحرين (BH): خصم 15% حتى 7.5 دينار بحريني\n' +
      '• عُمان (OM): خصم 15% حتى 7.5 ريال عُماني\n' +
      '• تفاصيل العرض: ' + offerText + '\n' +
      '• القاعدة الذهبية (4 مواضع معاً): (1) منطوقاً بصوتك في الفيديو، (2) نصاً بارزاً على الشاشة 3+ ثوانٍ، (3) أول سطرين في الكابشن، (4) ستوري برابط مباشر + تطبيقه عند الدفع (Checkout).\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '04. قواعد هوية noon وتصوير الفيديو:\n' +
      '1. قاعدة اللوجو (5 ثوانٍ فقط): يظهر شعار noon الرسمي في 00:03 – 00:04 لمدة 5 ثوانٍ فقط ثم يختفي.\n' +
      '2. كرتونة noon الصفراء: مرحب بظهورها أو عمل Unboxing عفوي.\n' +
      '3. الكتابة بحروف صغيرة: تُكتب كلمة noon دائماً بحروف صغيرة (وليس NOON أو Noon).\n' +
      '4. تسجيل الشاشة والـ SKUs: تسجيل شاشة مباشر لتطبيق noon يُظهر البانر والـ SKUs وتطبيق كود ' + displayCode + '.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '05. قائمة افعل ولا تفعل:\n' +
      '• افعل: خطّاف قوي أول 3 ثوانٍ (9:16) | اللوجو 00:03–00:04 لـ 5 ثوانٍ فقط | تسجيل شاشة مباشر للبانر والـ SKUs | نطق وعرض ' + displayCode + ' لـ 3+ ثوانٍ | تسليم Edited + RAW للموافقة الخطية.\n' +
      '• لا تفعل: اللوجو في 00:00–00:02 | إبقاء اللوجو طوال الفيديو | تصوير هاتف آخر بكاميرا خارجية | ترك الكود في الكابشن فقط أو خلط تواريخ دول أخرى | النشر قبل الموافقة الخطية.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '06. التوجيه الإبداعي والروابط الرسمية:\n' +
      '• الخطوط الموصى بها: إنجليزي (Cairo, Rubik, Elegant) | عربي (BLK القاهرة، BLK الإسكندرية، BLK تجول).\n' +
      '• البريف العربي (PDF): ' + briefAr + '\n' +
      '• البريف الإنجليزي (PDF): ' + briefEn + '\n' +
      '• الدليل الإبداعي (افعل ولا تفعل): ' + guideUrl + '\n' +
      '• ملف شعارات noon الرسمية: ' + logoUrl + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '07. التاج ودعوات التعاون (Collab Invites) والهاشتاجات:\n' +
      '• حساب دولتك الإلزامي: ' + tInfo.tag + ' (' + tInfo.url + ')\n' +
      '• الحسابات الرئيسية الإلزامية على كل منشور: @noon + @noon_uae\n' +
      '• هاشتاجات المرحلة: ' + hashtags + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '08. المخرجات والمراجعة والجدول الزمني وسياسة الدفع والـ KPI:\n' +
      '• عملية المراجعة والموافقة المسبقة: لا تنشر قبل اعتماد الفيديو والكابشن بموافقة خطية صريحة.\n' +
      '• المنصة المتفق عليها: ' + (I.platform || 'Instagram Reels / TikTok') + '\n' +
      '• TikTok: إن كانت من منصاتك، أرسل الـ Spark Code فوراً بعد النشر.\n' +
      '• ملفات التسليم (ملفان): 1 ريلز / فيديو قصير (9:16) + ستوري داعمة — (1) الفيديو المعدّل بالكامل + (2) النسخة الخام (RAW) بدون نصوص أو فلاتر.\n' +
      '• موعد تسليم المسودة: ' + sub + ' | موعد النشر: ' + live + '\n' +
      '• سياسة الدفع: يُحوّل خلال مدة تتراوح بين شهر إلى شهر ونصف بحد أقصى (30 – 45 يوماً) من انتهاء الحملة (بعد 31 يناير 2027) عبر بورتال فواتير noon (' + portalLink + '). قيمة التعاقد مؤكدة بشكل سري في إيميل الاتفاق الرسمي.\n' +
      activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', true) +
      'مرسل البريف: ' + I.sender + ' — فريق تسويق نون\n' +
      '================================================================================';
  }

  return '================================================================================\n' +
    'OFFICIAL INFLUENCER BRIEF — noon GCC (JANUARY 2027)\n' +
    c.nameEn + '\n' +
    'Target Territory: ' + tInfo.en + (I.name ? ' | Creator: ' + I.name : '') + '\n' +
    'Campaign Window: Jan 1 – Jan 31, 2027 | Active Code: ' + displayCode + '\n' +
    '================================================================================\n\n' +
    '01. ASSIGNED PHASE & CONTENT REQUIREMENTS:\n' +
    '• Phase: ' + (p.title || '') + heroNote + ' (' + (p.date || '') + ')\n' +
    '• Categories: ' + (p.categories || '') + '\n' +
    '• Requirements:\n' + actionText + '\n' +
    '• Promote promo code (' + displayCode + ') across video audio, on-screen text, caption & Stories.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '02. 8 FEATURED CATEGORIES (ACROSS GCC MARKETS):\n' +
    '1. Camping & Outdoor\n' +
    '2. Electronics & Tech\n' +
    '3. Ramadan Essentials (Pre-Ramadan & Ramadan Ready)\n' +
    '4. Back to School\n' +
    '5. Home & Kitchen\n' +
    '6. Small Appliances\n' +
    '7. Beauty & Fragrances\n' +
    '8. Fashion & Lifestyle\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '03. ACTIVE PROMO CODE (' + displayCode + ') & GCC MARKET CAPS:\n' +
    '• Qatar (QA): 15% OFF up to 75 QAR\n' +
    '• Kuwait (KW): 15% OFF up to 6 KWD\n' +
    '• Bahrain (BH): 15% OFF up to 7.5 BHD\n' +
    '• Oman (OM): 15% OFF up to 7.5 OMR\n' +
    '• Offer Details: ' + offerText + '\n' +
    '• Golden Rule (4 Touchpoints): (1) spoken aloud, (2) bold on-screen overlay 3+ sec, (3) top 2 caption lines, (4) Story link sticker + checkout demo.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '04. STRICT noon BRAND IDENTITY & VIDEO RULES:\n' +
    '1. 5-Second Logo Rule: Official noon logo strictly at 00:03–00:04 for ONLY 5 seconds then disappear.\n' +
    '2. noon Delivery Box: Yellow delivery box or natural unboxing welcome anytime.\n' +
    '3. Lowercase "noon": Always spell "noon" in lowercase everywhere (never NOON or Noon).\n' +
    '4. Native Screen Recording & SKUs: Show phase banner natively in the noon app, demo assigned SKUs & enter ' + displayCode + '.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '05. DO\'S & DON\'TS CHECKLIST:\n' +
    '• DO: Strong 3-sec hook (9:16) | Logo at 00:03–00:04 for 5s only | Native screen recording & SKUs | Speak & show ' + displayCode + ' 3+ sec | Submit Edited + RAW for written sign-off.\n' +
    '• DON\'T: Logo in 00:00–00:02 | Logo pinned all video | Film another phone externally | Hide code in caption only or mix market dates | Post before written approval.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '06. CREATIVE DIRECTION & OFFICIAL LINKS:\n' +
    '• Recommended Fonts: English (Cairo, Rubik, Elegant) | Arabic (BLK Alexandria, BLK Cairo, BLK Tajawal).\n' +
    '• English Brief (PDF): ' + briefEn + '\n' +
    '• Arabic Brief (PDF): ' + briefAr + '\n' +
    '• Creative Do\'s & Don\'ts Guide: ' + guideUrl + '\n' +
    '• Official High-Res noon Logos: ' + logoUrl + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '07. MANDATORY TAGGING, COLLAB INVITES & HASHTAGS:\n' +
    '• Territory Account: ' + tInfo.tag + ' (' + tInfo.url + ')\n' +
    '• Official Main Accounts (ALL posts): @noon + @noon_uae\n' +
    '• Approved Phase Hashtags: ' + hashtags + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '08. DELIVERABLES, REVIEW, TIMELINE, PAYMENT POLICY & KPIs:\n' +
    '• REVIEW & APPROVAL PROCESS: Do NOT post before explicit written approval on draft & caption.\n' +
    '• Agreed Platform(s): ' + (I.platform || 'Instagram Reels / TikTok') + '\n' +
    '• TikTok: Share Spark Code immediately after posting if applicable.\n' +
    '• Required Deliverables (2 Files): 1 9:16 Short Video / Reel + companion Stories — (1) Fully Edited Video + (2) Clean RAW Footage (no text/filters).\n' +
    '• Draft Submission: ' + sub + ' | Scheduled Go Live: ' + live + '\n' +
    '• Payment Policy: Bank transfer within 1 to 1.5 months maximum (30–45 days max) after the campaign ends (post Jan 31, 2027) via noon Invoice Portal (' + portalLink + '). Individual agreed fee is confirmed privately in your collaboration email.\n' +
    activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', true) +
    'Sender: ' + I.sender + ' — noon Marketing Team\n' +
    '================================================================================';
}

function resolvePhaseForCountry(phase, country) {
  if (!phase || typeof phase !== 'object') return phase;
  var ov = phase.countryOverrides && country && phase.countryOverrides[country];
  if (!ov) return phase;
  return Object.assign({}, phase, {
    en: Object.assign({}, phase.en || {}, ov.en || {}),
    ar: Object.assign({}, phase.ar || {}, ov.ar || {})
  });
}

function activePaymentHtml(l, isDec) {
  if (l === 'ar') {
    return isDec
      ? 'سيتم تحويل المبلغ إلى حسابك البنكي خلال مدة تتراوح بين <strong>شهر إلى شهر ونصف بحد أقصى</strong> (30 – 45 يوماً) من انتهاء الحملة (بعد 31 ديسمبر).<br><br>'
      : 'سيتم تحويل المبلغ إلى حسابك البنكي خلال مدة تتراوح بين <strong>شهر إلى شهر ونصف بحد أقصى</strong> (30 – 45 يوماً) من انتهاء الحملة.<br><br>';
  }
  return isDec
    ? 'The payment will be transferred to your bank account within <strong>1 to 1.5 months maximum</strong> (30–45 days max) after the campaign ends (post December 31).<br><br>'
    : 'The payment will be transferred to your bank account within <strong>1 to 1.5 months maximum</strong> (30–45 days max) after the campaign ends.<br><br>';
}

function activePaymentBriefInline(feeDisplay, portalLink, portalLabel, l, isDec) {
  if (l === 'ar') {
    var postAr = isDec ? 'من انتهاء الحملة (بعد 31 ديسمبر)' : 'من انتهاء الحملة';
    return '• <strong>قيمة الحملة وشروط الدفع:</strong> ' + feeDisplay + ' — يُحوّل خلال مدة تتراوح بين <strong>شهر إلى شهر ونصف بحد أقصى</strong> (30 – 45 يوماً) ' + postAr + ' عبر <a href="' + portalLink + '" target="_blank" style="color:#0284c7; font-weight:bold;">' + portalLabel + '</a>.<br>';
  }
  var postEn = isDec ? 'after the campaign ends (post Dec 31)' : 'after campaign completion';
  return '• <strong>Campaign Fee &amp; Payment Terms:</strong> ' + feeDisplay + ' — Bank transfer within <strong>1 to 1.5 months maximum</strong> (30–45 days max) ' + postEn + ' via <a href="' + portalLink + '" target="_blank" style="color:#0284c7; font-weight:bold;">' + portalLabel + '</a>.<br>';
}

function activePaymentPlainText(l, isDec, fee, portalLink) {
  if (l === 'ar') {
    var postAr = isDec ? 'من انتهاء الحملة (بعد 31 ديسمبر)' : 'من انتهاء الحملة';
    var portalNameAr = isDec ? 'بورتال فواتير نون' : 'بورتال الفواتير';
    var baseAr = 'يُحوّل خلال مدة تتراوح بين شهر إلى شهر ونصف بحد أقصى (30 – 45 يوماً) ' + postAr + ' عبر ' + portalNameAr;
    if (fee) return '• قيمة الحملة وشروط الدفع: ' + fee + ' — ' + baseAr + (portalLink ? ' (' + portalLink + ')' : '') + '.\n';
    return '• شروط الدفع: ' + baseAr + (portalLink ? ' (' + portalLink + ')' : '') + '.\n';
  }
  var postEn = isDec ? 'after the campaign ends (post Dec 31)' : 'after campaign completion';
  var portalNameEn = isDec ? 'noon Invoice Portal' : 'Invoice Portal';
  var baseEn = 'Bank transfer within 1 to 1.5 months maximum (30–45 days max) ' + postEn + ' via ' + portalNameEn;
  if (fee) return '• Campaign Fee & Payment Terms: ' + fee + ' — ' + baseEn + (portalLink ? ' (' + portalLink + ')' : '') + '.\n';
  return '• Payment Terms: ' + baseEn + (portalLink ? ' (' + portalLink + ')' : '') + '.\n';
}

function activeKpiTermsBlock(kpiRaw, l, ownerEn, ownerAr, isPlainText) {
  var kpiVal = kpiText(kpiRaw, l);
  if (isPlainText) {
    kpiVal = kpiVal.replace(/<[^>]+>/g, '');
    if (l === 'ar') {
      return '• الهدف (KPI) ومدة الحملة: ' + kpiVal + ' — تستمر مدة الحملة من يوم 1 في الشهر وحتى نهاية الشهر، ويجب تحقيق عدد المشاهدات المتفق عليه خلال أسبوعين من نهاية الحملة بحد أقصى.\n' +
        '• في حال عدم تحقيق عدد المشاهدات المتفق عليه، يجب الالتزام بالإجراءات التالية بالترتيب:\n' +
        '  1. عمل ترويج (Boost) للفيديو لحين الوصول لعدد المشاهدات المتفق عليه.\n' +
        '  2. إعادة نشر الفيديو بشكل آخر يحقق عدد المشاهدات المتفق عليه.\n' +
        '  3. لو لم يصل الفيديو لعدد المشاهدات المتفق عليه خلال أسبوعين من نهاية الحملة، يلتزم صانع المحتوى بعمل فيديو مجاني في الحملة التالية.\n' +
        '• يجب أن يظل المحتوى متاحاً على الحساب لمدة عام واحد على الأقل.\n' +
        '• يحتفظ ' + ownerAr + ' بالحق في استخدام وإعادة توظيف المحتوى عبر المنصات التسويقية والإعلانية.\n\n';
    }
    return '• Target KPI & Campaign Window: ' + kpiVal + ' — The campaign runs from the 1st to the end of the month, and agreed views must be achieved within 2 weeks after the campaign ends.\n' +
      '• If the agreed views target is not met, the following steps apply in strict order:\n' +
      '  1. Promote/boost the video until the agreed number of views is reached.\n' +
      '  2. Repost the video in an alternative format/cut to reach the agreed target views.\n' +
      '  3. If the agreed views target is still not reached within 2 weeks from the end of the campaign, a free video must be delivered in the following campaign.\n' +
      '• The content must remain live for at least 1 year.\n' +
      '• ' + ownerEn + ' reserves the right to use and repurpose the content across marketing and advertising platforms.\n\n';
  }
  if (l === 'ar') {
    return '• <strong>الهدف (KPI) ومدة الحملة:</strong> ' + kpiVal + ' — تستمر مدة الحملة <strong>من يوم 1 في الشهر وحتى نهاية الشهر</strong>، ويجب تحقيق عدد المشاهدات المتفق عليه خلال <strong>أسبوعين من نهاية الحملة بحد أقصى</strong>.<br>' +
      '• <strong>في حال عدم تحقيق عدد المشاهدات المتفق عليه، يجب الالتزام بالإجراءات التالية بالترتيب:</strong><br>' +
      '&nbsp;&nbsp;1. عمل ترويج (Boost) للفيديو لحين الوصول لعدد المشاهدات المتفق عليه.<br>' +
      '&nbsp;&nbsp;2. إعادة نشر الفيديو بشكل آخر يحقق عدد المشاهدات المتفق عليه.<br>' +
      '&nbsp;&nbsp;3. لو لم يصل الفيديو لعدد المشاهدات المتفق عليه <strong>خلال أسبوعين من نهاية الحملة</strong>، يلتزم صانع المحتوى بعمل <strong>فيديو مجاني في الحملة التالية</strong>.<br>' +
      '• يجب أن يظل المحتوى متاحاً على الحساب لمدة عام واحد على الأقل.<br>' +
      '• يحتفظ ' + ownerAr + ' بالحق في استخدام وإعادة توظيف المحتوى عبر المنصات التسويقية والإعلانية.';
  }
  return '• <strong>Target KPI &amp; Campaign Window:</strong> ' + kpiVal + ' — The campaign runs <strong>from the 1st to the end of the month</strong>, and agreed views must be achieved within <strong>2 weeks after the campaign ends</strong>.<br>' +
    '• <strong>If the agreed views target is not met, the following steps apply in strict order:</strong><br>' +
    '&nbsp;&nbsp;1. Promote/boost the video until the agreed number of views is reached.<br>' +
    '&nbsp;&nbsp;2. Repost the video in an alternative format/cut to reach the agreed target views.<br>' +
    '&nbsp;&nbsp;3. If the agreed views target is still not reached within <strong>2 weeks from the end of the campaign</strong>, a <strong>free video must be delivered in the following campaign</strong>.<br>' +
    '• The content must remain live for at least 1 year.<br>' +
    '• ' + ownerEn + ' reserves the right to use and repurpose the content across marketing and advertising platforms.';
}

function phaseBox(phase, l) {
  var p = phase[l];
  if (l === 'ar') {
    return '<div style="background-color: #f8fafc; padding: 14px; margin: 12px 0; border-right: 3px solid #eab308; border-radius: 6px;">' +
      '<strong>' + p.title + '</strong><br>' + p.date + '<br><strong>الفئات:</strong> ' + p.categories + '</div>';
  }
  return '<div style="background-color: #f8fafc; padding: 14px; margin: 12px 0; border-left: 3px solid #eab308; border-radius: 6px;">' +
    '<strong>' + p.title + '</strong><br>' + p.date + '<br><strong>Categories:</strong> ' + p.categories + '</div>';
}

function discountBox(dis, code, l, phase, STATIC) {
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var hasCode = !!(code && code.trim() && code.trim() !== '{CODE}');
  var displayCode = hasCode ? code.trim() : (l === 'ar' ? '[ضع الكود هنا]' : '[put the code here]');
  var text = (dis[l] || '').replace(/\{CODE\}/g, displayCode);

  var isYfsHype = phase && phase.secondaryCode === 'YFS2026';
  var badge1Title = isYfsHype
    ? (l === 'ar' ? 'كود الخصم الفعّال حالياً (خصم 15%):' : 'ACTIVE PROMO CODE (15% OFF):')
    : (l === 'ar' ? 'كود المؤثر الحصري (خصم 25%):' : 'INFLUENCER CODE (25% OFF):');
  var badge2Title = isYfsHype
    ? (l === 'ar' ? 'كود الهايب القادم للجمعة الصفراء (خصم 25% من 19 نوفمبر):' : 'UPCOMING YFS HYPE CODE (25% OFF FROM NOV 19):')
    : (l === 'ar' ? 'كود عروض التطبيق (اشترِ 1 واحصل على 1):' : 'ONSITE CODE (BUY 1 GET 1):');

  var codeBadge;
  if (phase && phase.secondaryCode) {
    codeBadge = '<div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:8px;">' +
      '<div>' +
      '<div style="font-size:11px; color:#c2410c; font-weight:bold; margin-bottom:2px;">' + badge1Title + '</div>' +
      (hasCode
        ? '<div style="font-size: 18px; font-weight: bold; color: #ea580c; letter-spacing: 1px; background-color: #ffedd5; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>'
        : '<div style="font-size: 15px; font-weight: bold; color: #dc2626; letter-spacing: 1px; background-color: #fee2e2; border: 1.5px dashed #ef4444; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>') +
      '</div>' +
      '<div>' +
      '<div style="font-size:11px; color:#15803d; font-weight:bold; margin-bottom:2px;">' + badge2Title + '</div>' +
      '<div style="font-size: 18px; font-weight: bold; color: #166534; letter-spacing: 1px; background-color: #dcfce7; border:1px solid #86efac; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + phase.secondaryCode + '</div>' +
      '</div>' +
      '</div>';
  } else {
    codeBadge = hasCode
      ? '<div style="font-size: 18px; font-weight: bold; color: #ea580c; letter-spacing: 1px; margin-bottom: 6px; background-color: #ffedd5; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>'
      : '<div style="font-size: 15px; font-weight: bold; color: #dc2626; letter-spacing: 1px; margin-bottom: 6px; background-color: #fee2e2; border: 1.5px dashed #ef4444; display: inline-block; padding: 4px 12px; border-radius: 4px;">' + displayCode + '</div>';
  }

  var titleText = (phase && phase.secondaryCode)
    ? (isYfsHype
        ? (l === 'ar' ? 'أكواد الحملة الإلزامية — (كود التخفيض الحالي + تشويق وهايب كود الجمعة الصفراء)' : 'Mandatory Campaign Codes — (Active Code + Upcoming YFS Hype Code)')
        : (l === 'ar' ? 'أكواد الخصم الإلزامية — (يجب التحدث عن الكودين معاً في الفيديو وشرحهما)' : 'Mandatory Discount Codes — (Both Codes Must Be Spoken & Explained in Video)'))
    : (l === 'ar' ? 'كود الخصم الإلزامي' : 'Mandatory Discount Code');

  var dualCodeAlert;
  if (phase && phase.secondaryCode) {
    if (isYfsHype) {
      dualCodeAlert = (l === 'ar'
        ? '<div style="margin-top: 10px; font-size: 12.5px; color: #991b1b; background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 10px; line-height: 1.6;"><strong>🚨 شرط إلزامي لصانع المحتوى (التحدث عن الكودين معاً وعمل هايب لكود YFS2026):</strong><br>في هذه الفترة (13 - 18 نوفمبر)، يجب عليك <strong>التحدث عن الكودين معاً بصوتك في الفيديو</strong>:<br>1. كود <strong>(' + displayCode + ')</strong>: كود الخصم الفعلي الشغال حالياً (خصم 15% على طلباتكم اليومية).<br>2. كود <strong>(' + phase.secondaryCode + ')</strong>: عمل هايب وتشويق قوي للجمهور للإعلان أنه سينطلق رسمياً يوم 19 نوفمبر بخصم جبار 25% وأقوى عروض الجمعة الصفراء السنوية! حثهم على حفظ الكود وتجهيز سلاتهم.<br><em>* إلزامي نطق الكودين بصوتك وإظهارهما كنص بارز على الشاشة لـ 3 ثوانٍ على الأقل وفي أول سطرين من الكابشن.</em></div>'
        : '<div style="margin-top: 10px; font-size: 12.5px; color: #991b1b; background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 10px; line-height: 1.6;"><strong>🚨 Mandatory Creator Mandate (Dual Code Callout & YFS Hype):</strong><br>In this phase (Nov 13 – 18), you MUST <strong>speak about BOTH codes out loud in your video</strong>:<br>1. Active Code <strong>(' + displayCode + ')</strong>: Currently active for flat 15% off daily orders.<br>2. Hype Code <strong>(' + phase.secondaryCode + ')</strong>: Build massive hype for the upcoming Yellow Friday Sale launching Nov 19 with 25% off! Urge followers to bookmark the code and build wishlists.<br><em>* Speaking both codes aloud and displaying both on screen for 3+ seconds is mandatory.</em></div>');
    } else {
      dualCodeAlert = (l === 'ar'
        ? '<div style="margin-top: 10px; font-size: 12.5px; color: #991b1b; background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 10px; line-height: 1.6;"><strong>🚨 شرط إلزامي لصانع المحتوى (التحدث عن الكودين معاً بصوتك):</strong><br>في هذه المرحلة من الحملة، يجب عليك <strong>التحدث عن الكودين معاً بصوتك في الفيديو</strong> وشرح ميزة كل كود لجمهورك:<br>• كود المؤثر الحصري <strong>(' + displayCode + ')</strong>: خصم 25% على الطلب.<br>• كود عروض التطبيق <strong>(' + phase.secondaryCode + ')</strong>: عرض (اشترِ 1 واحصل على 1 مجاناً).<br><em>* يُمنع التحدث عن كود واحد وإهمال الآخر، ويجب إظهار كلا الكودين في ترجمة الشاشة وأول سطرين من الكابشن والستوري.</em></div>'
        : '<div style="margin-top: 10px; font-size: 12.5px; color: #991b1b; background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 10px; line-height: 1.6;"><strong>🚨 Mandatory Creator Mandate (Speak About Both Codes):</strong><br>In this phase, you MUST <strong>speak about BOTH codes out loud in your video</strong> and explain both offers to your audience:<br>• Creator Code <strong>(' + displayCode + ')</strong>: 25% OFF discount.<br>• Onsite Code <strong>(' + phase.secondaryCode + ')</strong>: Buy 1 Get 1 Free offer.<br><em>* Mentioning only one code is strictly forbidden. Both codes must be spoken aloud in the video, shown on screen for 3+ seconds, in the caption preview, and in Stories.</em></div>');
    }
  } else {
    dualCodeAlert = ('<div style="margin-top: 10px; font-size: 12px; color: #b45309; border-top: 1px solid #fdba74; padding-top: 8px;"><em>' + (l === 'ar' ? STATIC.goldenRuleAr.replace(/\{CODE\}/g, displayCode) : STATIC.goldenRuleEn.replace(/\{CODE\}/g, displayCode)) + '</em></div>');
  }

  return '<div style="background-color: #fff7ed; ' + rtl + ': 3px solid #fb923c; padding: 14px; border-radius: 6px; margin: 16px 0;">' +
    '<div style="font-size: 13.5px; color: #c2410c; margin-bottom: 6px; font-weight: bold;">' + titleText + '</div>' +
    codeBadge +
    '<div style="margin-top: 4px; color: #9a3412; font-size: 14px;"><strong>' + (l === 'ar' ? 'تفاصيل العرض:' : 'Offer Details:') + '</strong><br>' + text + '</div>' +
    dualCodeAlert +
    '</div>';
}

function spotTheBagBox(c, I, l) {
  var isSep = (c && c.monthEn && c.monthEn.toLowerCase().indexOf('sep') !== -1) ||
              (c && c.id === 'sep2026') ||
              (c && c.nameEn && c.nameEn.toLowerCase().indexOf('september') !== -1);
  if (I.country !== 'BH' || !isSep) return '';
  var rtl = l === 'ar' ? 'border-right' : 'border-left';

  if (l === 'ar') {
    return '<div style="background-color: #fefce8; ' + rtl + ': 4px solid #eab308; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
      '<div style="color: #854d0e; font-size: 14.5px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>🚨</span> تحديث هام وإلزامي (خاص بمملكة البحرين) — فعالية SPOT THE BAG (#SpotTheNoonBag)' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #713f12; line-height: 1.6; margin-bottom: 12px;">' +
      '<strong>فعالية ميدانية كبرى في البحرين:</strong> كجزء استثنائي وهام من الحملة في البحرين، ستقوم نون باجتياح أشهر وأكبر المولات بـ <strong>20 مروّجاً (Ushers) يحملون أكياس نون صفراء عملاقة</strong> عليها كود QR ضخم في الخلف. المطلوب منك تحفيز وتحدي جمهورك للبحث عنهم وتتبعهم في المولات للدخول في سحب رسمي للفوز بجهاز <strong>iPhone 18 Pro</strong> جديد!' +
      '</div>' +
      '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; margin-bottom: 10px; font-size: 13px; color: #1f2937; line-height: 1.6;">' +
      '<strong style="color: #b45309;">🎯 فكرة الفعالية — لعبة مطاردة وبحث واقعية في المولات (Scavenger Hunt):</strong><br>' +
      'مروّجون يحملون أكياس تسوق نون ضخمة مزودة بكود QR عملاق في الظهر، سيتجولون في المولات الأكثر ازدحاماً. أي شخص يلمح الكيس ويمسح الكود بكاميرا الموبايل يدخل السحب على جهاز iPhone 18 Pro جديد.<br>' +
      '<strong>الشعار الأساسي للحملة:</strong> <span style="background: #fef08a; padding: 2px 6px; border-radius: 4px; font-weight: bold; color: #854d0e;">"دوّر على الكيس.. امسح الكود.. واكسب آيفون!"</span>' +
      '</div>' +
      '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; margin-bottom: 10px; font-size: 13px; color: #1f2937; line-height: 1.6;">' +
      '<strong style="color: #b45309;">📦 المخرجات المطلوبة من المؤثر (إلزامية):</strong><br>' +
      '• <strong>1x فيديو ريلز / تيك توك (Reel / TikTok):</strong> نداء حماسي وتشويقي عالي الطاقة للإعلان عن اجتياح نون للمولات، مع ذكر أسماء المولات وتشجيع المتابعين وتحديهم للنزول والبحث عن الأكياس.<br>' +
      '• <strong>1x ستوري يوم الفعالية (Story Post):</strong> نشر تغطية مباشرة وإعادة نشر (Repost) لفيديوهات وتفاعل المتابعين أثناء رصدهم للأكياس في المولات لزيادة التفاعل والحماس.' +
      '</div>' +
      '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; margin-bottom: 10px; font-size: 13px; color: #1f2937; line-height: 1.6;">' +
      '<strong style="color: #b45309;">🗣️ نقاط الحديث الأساسية (Key Talking Points):</strong><br>' +
      '• لاحظوا ودوّروا على أكياس نون الصفراء العملاقة المتجولة في <strong>[مول 1، مول 2، مول 3]</strong>.<br>' +
      '• امسحوا كود الـ QR على الكيس للدخول في سحب هدية <strong>iPhone 18 Pro</strong>.<br>' +
      '• استخدموا الهاشتاق الرسمي <strong>#SpotTheNoonBag</strong> واعملوا منشن لحساب نون البحرين <strong>@noon.bahr</strong> في كل تغطياتكم.' +
      '</div>' +
      '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; font-size: 12.5px; color: #1f2937; line-height: 1.6;">' +
      '<strong style="color: #b45309;">📍 تفاصيل الفعالية:</strong><br>' +
      '• <strong>الدولة:</strong> البحرين 🇧🇭<br>' +
      '• <strong>التاريخ:</strong> 25 و 26 سبتمبر 2026<br>' +
      '• <strong>الأماكن:</strong> [مول 1، مول 2، مول 3] — <em>(في انتظار التأكيد النهائي للتراخيص الحكومية وسيتم مشاركة الأسماء فوراً)</em>.<br>' +
      '• <strong>التوقيت:</strong> سيتم تأكيده ومشاركته قبل موعد الانطلاق.' +
      '</div>' +
      '</div>';
  }

  return '<div style="background-color: #fefce8; ' + rtl + ': 4px solid #eab308; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
    '<div style="color: #854d0e; font-size: 14.5px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
    '<span>🚨</span> IMPORTANT UPDATE (BAHRAIN ONLY) — SPOT THE BAG CAMPAIGN (#SpotTheNoonBag)' +
    '</div>' +
    '<div style="font-size: 13.5px; color: #713f12; line-height: 1.6; margin-bottom: 12px;">' +
    '<strong>Special On-Ground Activation in Bahrain:</strong> noon is taking over Bahrain\'s top malls with <strong>20 ushers carrying giant yellow noon bags</strong>, and we need you to challenge your audience to track them down for a chance to win a brand-new <strong>iPhone 18 Pro</strong>!' +
    '</div>' +
    '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; margin-bottom: 10px; font-size: 13px; color: #1f2937; line-height: 1.6;">' +
    '<strong style="color: #b45309; text-transform: uppercase;">🎯 The Concept — Real-World Scavenger Hunt:</strong><br>' +
    'Promoters carrying oversized noon shopping bags with a giant QR code on the back will be roaming high-traffic malls. Anyone who finds a bag and scans the code enters the official draw for a brand-new iPhone 18 Pro.<br>' +
    '<strong>Primary Slogan:</strong> <span style="background: #fef08a; padding: 2px 6px; border-radius: 4px; font-weight: bold; color: #854d0e;">"Find the bag. Scan the code. Win an iPhone!"</span>' +
    '</div>' +
    '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; margin-bottom: 10px; font-size: 13px; color: #1f2937; line-height: 1.6;">' +
    '<strong style="color: #b45309; text-transform: uppercase;">📦 Mandatory Influencer Deliverables:</strong><br>' +
    '• <strong>1x Reel / TikTok Video:</strong> Post a high-energy call-out teasing the takeover. Tell your followers which malls the ushers are in and urge them to go hunting.<br>' +
    '• <strong>1x Story Post (Day of Event):</strong> Share real-time updates or repost follower sightings to keep the buzz alive.' +
    '</div>' +
    '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; margin-bottom: 10px; font-size: 13px; color: #1f2937; line-height: 1.6;">' +
    '<strong style="color: #b45309; text-transform: uppercase;">🗣️ Key Talking Points:</strong><br>' +
    '• Spot the giant yellow noon bags roaming <strong>[Mall 1, Mall 2, Mall 3]</strong>.<br>' +
    '• Scan the QR code on the bag and enter the draw to win an <strong>iPhone 18 Pro</strong> giveaway.<br>' +
    '• Use the official hashtag <strong>#SpotTheNoonBag</strong> in your sightings and tag <strong>@noon.bahr</strong>.' +
    '</div>' +
    '<div style="background: #ffffff; padding: 12px; border-radius: 6px; border: 1px solid #fef08a; font-size: 12.5px; color: #1f2937; line-height: 1.6;">' +
    '<strong style="color: #b45309; text-transform: uppercase;">📍 Event Details:</strong><br>' +
    '• <strong>Country:</strong> Bahrain 🇧🇭<br>' +
    '• <strong>Date:</strong> 25th & 26th September, 2026<br>' +
    '• <strong>Locations:</strong> [Mall 1, Mall 2, Mall 3] — <em>Awaiting final confirmation from government bodies regarding permissions (exact mall names will be shared ASAP)</em>.<br>' +
    '• <strong>Timing:</strong> Awaited (will be confirmed prior to activation).' +
    '</div>' +
    '</div>';
}

function dubaiMallDiscountBox(dis, code, l) {
  var hasCode = hasCustomPromoInput(code);
  if (!hasCode) return '';
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var displayCode = String(code).trim();
  var fallbackText = l === 'ar'
    ? 'كود الخصم الاختياري الخاص بك: <strong>' + displayCode + '</strong>.'
    : 'Your campaign promo code: <strong>' + displayCode + '</strong>.';
  var text = (dis && dis[l] ? dis[l] : fallbackText).replace(/\{CODE\}/g, displayCode);
  return '<div style="background-color: #fff7ed; ' + rtl + ': 3px solid #fb923c; padding: 14px; border-radius: 6px; margin: 16px 0;">' +
    '<div style="font-size: 13.5px; color: #c2410c; margin-bottom: 6px; font-weight: bold;">' + (l === 'ar' ? 'كود الخصم (اختياري للحملة)' : 'Campaign Promo Code') + '</div>' +
    '<div style="font-size: 18px; font-weight: bold; color: #ea580c; letter-spacing: 1px; margin-bottom: 6px; background-color: #ffedd5; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>' +
    '<div style="margin-top: 4px; color: #9a3412; font-size: 14px;"><strong>' + (l === 'ar' ? 'تفاصيل الكود:' : 'Code Details:') + '</strong><br>' + text + '</div>' +
    '<div style="margin-top: 8px; font-size: 12px; color: #b45309; border-top: 1px solid #fdba74; padding-top: 8px;"><em>' +
    (l === 'ar'
      ? 'يُذكر كود الخصم (' + displayCode + ') بشكل طبيعي وعفوي داخل الفيديو وعلى الشاشة وفي الوصف (Caption).'
      : 'Mention code (' + displayCode + ') naturally in the video, on-screen text, and near the top/middle of your caption.') +
    '</em></div>' +
    '</div>';
}

function decDiscountBox(dis, code, l, st) {
  if (!hasCustomPromoInput(code)) return '';
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var displayCode = String(code).trim();
  var fallbackText = l === 'ar'
    ? 'استخدم كود <strong>(' + displayCode + ')</strong> للحصول على توفير إضافي على طلبك عبر تطبيق نون!'
    : 'Use code <strong>(' + displayCode + ')</strong> for extra savings on your order on the noon app!';
  var offerText = ((dis && dis[l]) ? dis[l] : fallbackText).replace(/\{CODE\}/g, displayCode);
  var goldenText = l === 'ar'
    ? ((st && st.goldenRuleAr) ? st.goldenRuleAr : 'يجب أن يظهر كود الخصم في كل تنسيق محتوى: منطوقاً أو مكتوباً على الشاشة في الفيديو، وفي بداية أو منتصف النص المكتوب (Caption)، وفي الستوري مع رابط مباشر/دعوة لاتخاذ إجراء.').replace(/\{CODE\}/g, displayCode)
    : ((st && st.goldenRuleEn) ? st.goldenRuleEn : 'The discount code <strong>MUST</strong> appear in every content format: spoken/on-screen in the video, top/middle of caption, and in Stories with a link sticker/CTA.').replace(/\{CODE\}/g, displayCode);
  return '<div style="background-color: #fff7ed; ' + rtl + ': 3px solid #fb923c; padding: 14px; border-radius: 6px; margin: 16px 0;">' +
    '<div style="font-size: 13.5px; color: #c2410c; margin-bottom: 6px; font-weight: bold;">' + (l === 'ar' ? 'كود الخصم الترويجي' : 'Campaign Promo Code') + '</div>' +
    '<div style="font-size: 18px; font-weight: bold; color: #ea580c; letter-spacing: 1px; margin-bottom: 6px; background-color: #ffedd5; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>' +
    '<div style="margin-top: 4px; color: #9a3412; font-size: 14px;"><strong>' + (l === 'ar' ? 'تفاصيل العرض:' : 'Offer Details:') + '</strong><br>' + offerText + '</div>' +
    '<div style="margin-top: 10px; font-size: 12px; color: #b45309; border-top: 1px solid #fdba74; padding-top: 8px;"><em>' + goldenText + '</em></div>' +
    '</div>';
}

function decBrandGuidelinesBox(c, I, l) {
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var isJanBox = !!(c && (c.brandProfile === 'noon_jan2027' || c.id === 'jan2027'));
  var isDecBox = !!(c && (c.brandProfile === 'noon_dec' || c.id === 'dec2026')) || isJanBox;
  var fallbackBoxCode = (isDecBox && !c.optionalPromo) ? defaultCodeFor(I && I.country, c, I && I.phaseIx) : '';
  var effectiveBoxCode = hasCustomPromoInput(I && I.code) ? String(I.code).trim() : fallbackBoxCode;
  var hasCode = !!effectiveBoxCode;
  var displayCode = effectiveBoxCode;
  var logoUrl = (c && c.logoUrl) || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';

  if (l === 'ar') {
    return '<div style="background-color: #fffdf0; ' + rtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
      '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>🎬</span> القواعد الإرشادية لهوية نون وتصوير الفيديو (' + (isJanBox ? 'ROGCC — يناير 2027' : 'ROGCC — ديسمبر 2026') + ')' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
      '<strong>🚨 شروط إلزامية لاعتماد الفيديو:</strong><br>' +
      '1. <strong>توقيت ومدة ظهور اللوجو (5 ثوانٍ فقط):</strong> يجب أن يظهر لوجو نون الرسمي في الثانية 3 أو 4 (00:03 - 00:04) ولمدة <strong>5 ثوانٍ فقط ثم يختفي</strong>. ممنوع تماماً ظهور اللوجو في أول ثانيتين (00:00 - 00:02) للحفاظ على الخطّاف العفوي الطبيعي (Hook)، وممنوع إبقاؤه ظاهراً طوال مدة الفيديو (<a href="' + logoUrl + '" target="_blank" style="color:#0284c7; font-weight:bold;">تحميل اللوجو الرسمي</a>).<br>' +
      '2. <strong>كرتونة / بوكس نون:</strong> مرحب بظهور كرتونة نون والتحدث عنها أو تصوير فتح الصندوق (Unboxing) بسلاسة وعفوية في أي وقت ضمن سياق القصة، ولا مانع من ظهور اللوجو مع الكرتونة باحترافية.<br>' +
      '3. <strong>كتابة اسم البراند:</strong> تُكتب كلمة <strong>noon</strong> دائماً بحروف صغيرة بالإنجليزية (<strong>noon</strong> وليس NOON أو Noon في كل النصوص والكابشن).<br>' +
      '4. <strong>تسجيل شاشة التطبيق والمنتجات (SKUs):</strong> إظهار تسجيل شاشة واقعي وعالي الدقة لتطبيق نون يوضح النقر على بنر المرحلة المخصصة، وإبراز وتجربة المنتجات المحددة (SKUs) بوضوح داخل الفيديو' +
      (hasCode ? ' مع تطبيق كود الخصم <strong>(' + displayCode + ')</strong> في صفحة الدفع.' : '.') +
      '</div>' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
      '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
      '<strong style="color: #15803d; font-size: 13.5px;">✓ إرشادات إلزامية (افعل):</strong><br>' +
      '• ابدأ بخطّاف مشوق وعفوي في أول 3 ثوانٍ.<br>' +
      '• أظهر لوجو نون الرسمي في الثانية 3 أو 4 (لمدة 5 ثوانٍ فقط ثم يختفي).<br>' +
      '• استعرض المنتجات المحددة (SKUs) بوضوح وأسلوب نمط حياة طبيعي.<br>' +
      '• استخدم تسجيل شاشة مباشر وعالي النقاء لتطبيق نون يوضح بنر المرحلة.<br>' +
      (hasCode ? '• انطق كود الخصم (<strong>' + displayCode + '</strong>) بصوتك واعرضه على الشاشة لـ 3+ ثوانٍ.<br>' : '') +
      '• أرسل المسودة (فيديو + كابشن) للموافقة الخطية قبل النشر.' +
      '</div>' +
      '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
      '<strong style="color: #b91c1c; font-size: 13.5px;">✗ محظورات تؤدي للرفض (لا تفعل):</strong><br>' +
      '• لا تظهر لوجو نون في أول ثانيتين إطلاقاً (00:00 - 00:02).<br>' +
      '• لا تترك لوجو نون ظاهراً طوال مدة الفيديو (5 ثوانٍ فقط ثم يختفي).<br>' +
      '• لا تصور شاشة جوال آخر بكاميرا خارجية (تسجيل الشاشة المباشر إلزامي).<br>' +
      '• لا تكتب كلمة noon بحروف كبيرة (ممنوع NOON أو Noon).<br>' +
      (hasCode ? '• لا تكتفِ بوضع الكود في الكابشن فقط (النطق والعرض الشاشي إلزاميان).<br>' : '') +
      '• لا تنشر قبل استلام الموافقة الخطية الصريحة.' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  return '<div style="background-color: #fffdf0; ' + rtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
    '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
    '<span>🎬</span> Brand Video Production Guidelines — noon Identity &amp; Logo Rules' +
    '</div>' +
    '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
    '<strong>🚨 Mandatory Video Approval Guidelines:</strong><br>' +
    '1. <strong>Logo Timing &amp; Duration (5 Seconds Only):</strong> The official noon logo must appear specifically at second 3 or 4 (00:03 - 00:04) and remain on-screen for <strong>ONLY 5 seconds then disappear</strong>. Strictly NO logo in seconds 00:00 - 00:02 to preserve an organic hook, and strictly do NOT keep the logo visible throughout the entire video (<a href="' + logoUrl + '" target="_blank" style="color:#0284c7; font-weight:bold;">Official noon Logos</a>).<br>' +
    '2. <strong>noon Delivery Box:</strong> You are welcome to feature the yellow noon delivery box, talk about it, or film an unboxing naturally at any suitable point in your script; showing the logo with the box is allowed when natural to your video.<br>' +
    '3. <strong>Brand Name Typography:</strong> Always type <strong>\"noon\"</strong> strictly in lowercase letters everywhere (never \"NOON\" or \"Noon\" in captions or on-screen text).<br>' +
    '4. <strong>Direct App Screen Recording &amp; SKU Demo:</strong> Include a crisp, authentic screen recording of the noon app showing the specific campaign phase banner click, while visibly demonstrating your assigned SKUs' +
    (hasCode ? ' and applying promo code <strong>(' + displayCode + ')</strong> at checkout.' : '.') +
    '</div>' +
    '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
    '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
    '<strong style="color: #15803d; font-size: 13.5px; text-transform: uppercase;">✓ Mandatory Best Practices (DO):</strong><br>' +
    '• Hook viewers in the first 3 seconds with relatable lifestyle storytelling.<br>' +
    '• Introduce the official noon logo at second 3 or 4 (for 5 seconds only then hide it).<br>' +
    '• Clearly showcase and demonstrate assigned SKUs inside your video.<br>' +
    '• Include crisp native in-app screen recording showing the dedicated phase banner.<br>' +
    (hasCode ? '• Pronounce code (<strong>' + displayCode + '</strong>) aloud and display on screen for 3+ seconds.<br>' : '') +
    '• Submit your draft (video + caption) for written approval prior to posting.' +
    '</div>' +
    '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
    '<strong style="color: #b91c1c; font-size: 13.5px; text-transform: uppercase;">✗ Rejection Triggers (DON\'T):</strong><br>' +
    '• Do NOT show the noon logo in the first 2 seconds (00:00 - 00:02).<br>' +
    '• Do NOT keep the noon logo visible throughout the entire video (5 seconds only).<br>' +
    '• Do NOT film another phone screen with an external camera (native screen recording required).<br>' +
    '• Do NOT capitalize "noon" (never NOON or Noon in overlays or captions).<br>' +
    (hasCode ? '• Do NOT hide the code in the caption only; spoken audio &amp; on-screen text are mandatory.<br>' : '') +
    '• Do NOT publish without explicit written approval.' +
    '</div>' +
    '</div>' +
    '</div>';
}

function brandGuidelinesBox(c, I, l) {
  if (c && c.brandProfile === 'dubai_mall') {
    var dmRtl = l === 'ar' ? 'border-right' : 'border-left';
    var dmHasCode = hasCustomPromoInput(I && I.code);
    if (l === 'ar') {
      return '<div style="background-color: #fffdf0; ' + dmRtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
        '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
        '<span>🎬</span> القواعد الإرشادية للعلامة التجارية والإنتاج (Dubai Mall Online)' +
        '</div>' +
        '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
        '<strong>🚨 شروط وقواعد إنتاجية إلزامية لاعتماد الفيديو:</strong><br>' +
        '1. <strong>توقيت ومدة ظهور اللوجو (5 ثوانٍ فقط):</strong> يجب أن يظهر اللوجو الرسمي في الثانية 3 أو 4 (00:03 - 00:04) ولمدة <strong>5 ثوانٍ فقط ثم يختفي</strong>. ممنوع تماماً ظهور اللوجو في أول ثانيتين (00:00 - 00:02) للحفاظ على الخطّاف العفوي الطبيعي، وممنوع إبقاؤه ظاهراً طوال مدة الفيديو.<br>' +
        '2. <strong>الأسلوب والسرد القصصي (Storytelling First):</strong> قدّم القصة وتجربة اليوم العفوية أولاً؛ اجعل تطبيق <strong>Dubai Mall Online</strong> جزءاً طبيعياً من التجربة لا إعلاناً مباشراً أو شرحاً تعليمياً جامداً (Tutorial)، وحافظ على أسلوبك ونبرة صوتك المعتادة.<br>' +
        '3. <strong>استعراض التطبيق بسلاسة:</strong> اعرض ميزات التطبيق الواقعية بشكل طبيعي (مثل المواقف والتنقل، قائمة الأمنيات، مسح الفواتير للمكافآت، أو التصفح المنزلي عبر تسجيل شاشة واضح أو لقطة عفوية).<br>' +
        '4. <strong>منع ذكر المتاجر والانتقالات المتكلفة:</strong> يُمنع تماماً ذكر أو منشن أو إظهار أسماء أي علامات تجارية أو محلات أخرى داخل دبي مول طوال الفيديو، وتجنب القطعات الجامدة بين المول والمنزل.' +
        '</div>' +
        '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
        '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
        '<strong style="color: #15803d; font-size: 13.5px;">✓ إرشادات إلزامية (Do\'s):</strong><br>' +
        '• حافظ على محتوى عفوي، حقيقي، وقريب من الجمهور بأسلوبك الخاص.<br>' +
        '• اجذب الانتباه منذ الثواني الأولى بخطّاف طبيعي مشوق.<br>' +
        '• التزم بإضاءة ممتازة، صوت نقي، وجودة تصوير عالية.<br>' +
        '• اعتمد على تجربتك الشخصية ورأيك الصادق وتأكد من دقة كل معلومة.<br>' +
        '• أظهر اللوجو عند الثانية 3 أو 4 (لمدة 5 ثوانٍ فقط ثم يختفي).<br>' +
        (dmHasCode ? '• اذكر كود الخصم (<strong>' + I.code.trim() + '</strong>) بوضوح في الفيديو وعلى الشاشة.<br>' : '') +
        '• أرسل مسودة الفيديو للموافقة الخطية قبل النشر.' +
        '</div>' +
        '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
        '<strong style="color: #b91c1c; font-size: 13.5px;">✗ محظورات تؤدي للرفض (Don\'ts):</strong><br>' +
        '• لا تجعل المحتوى يبدو مصطنعاً أو ترويجياً مبالغاً فيه أو كأنك تقرأ من بريف.<br>' +
        '• لا تقدم وعوداً مبالغاً فيها أو معلومات غير دقيقة.<br>' +
        '• <strong>يُمنع ذكر أو منشن أو تسمية أي براندات أو محلات أخرى داخل دبي مول طوال الفيديو.</strong><br>' +
        '• <strong>يُمنع ظهور أي إشارات أو تاجات ترويجية لمستأجري المول الآخرين.</strong><br>' +
        '• <strong>تجنب الانتقالات الجامدة (No Stiff Transitions)</strong> بين المول والمنزل؛ يجب أن يكون التدرج طبيعياً.<br>' +
        '• لا تظهر اللوجو في أول ثانيتين ولا تتركه طوال الفيديو (5 ثوانٍ فقط).' +
        '</div>' +
        '</div>' +
        '</div>';
    }
    return '<div style="background-color: #fffdf0; ' + dmRtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
      '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>🎬</span> Brand &amp; Video Production Guidelines — Dubai Mall Online' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
      '<strong>🚨 Mandatory Creative &amp; Approval Guidelines:</strong><br>' +
      '1. <strong>Logo Timing &amp; Duration (5 Seconds Only):</strong> Introduce the official campaign logo specifically at second 3 or 4 (00:03 - 00:04) and keep it visible for <strong>ONLY 5 seconds then disappear</strong>. Strictly NO logo in seconds 00:00 - 00:02 to preserve an organic hook, and do NOT keep it visible throughout the entire video.<br>' +
      '2. <strong>Vibe, Tone &amp; Storytelling First:</strong> Keep the video authentic, highly organic, relatable, and seamless — let the <strong>Dubai Mall Online</strong> app be part of your real day rather than a heavily produced advertisement or structured tutorial. Maintain your own voice and personality.<br>' +
      '3. <strong>Seamless App Integration:</strong> Showcase relevant features naturally (parking/mall navigation, wishlists, scanning receipts, or cozy at-home browsing via crisp screen-recording or natural over-the-shoulder shots).<br>' +
      '4. <strong>Strict Tenant &amp; Transition Rules:</strong> ZERO verbal or visual mentions/tags of other brands or stores inside Dubai Mall, and avoid jarring/stiff transitions between home and the mall.' +
      '</div>' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
      '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
      '<strong style="color: #15803d; font-size: 13.5px; text-transform: uppercase;">✓ The Do\'s:</strong><br>' +
      '• Keep content authentic, natural, relatable, and aligned with your personal style.<br>' +
      '• Make content engaging from the first 2–3 seconds to capture viewer attention.<br>' +
      '• Ensure good lighting, clear audio, and high-quality visuals.<br>' +
      '• Use your own genuine experience and opinions; ensure all shared details are accurate.<br>' +
      '• Introduce official logo at 00:03–00:04 for ONLY 5 seconds then hide it.<br>' +
      (dmHasCode ? '• Clearly mention code (<strong>' + I.code.trim() + '</strong>) aloud and on screen.<br>' : '') +
      '• Submit draft content for approval before publishing.' +
      '</div>' +
      '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
      '<strong style="color: #b91c1c; font-size: 13.5px; text-transform: uppercase;">✗ Strict Don\'ts (Rejection Triggers):</strong><br>' +
      '• Don\'t make content feel scripted, forced, overly promotional, or read from a brief.<br>' +
      '• Don\'t make exaggerated claims or share misleading information.<br>' +
      '• <strong>Don\'t mention, tag, or verbally name ANY other brands or stores located within Dubai Mall throughout the video.</strong><br>' +
      '• <strong>Don\'t include visible brand tags, mentions, or promotional references to other mall tenants.</strong><br>' +
      '• <strong>No Stiff Transitions:</strong> Avoid jarring cuts between the mall and home; transitions must feel like a natural progression of your day.<br>' +
      '• Don\'t flash logo in 00:00–00:02 or keep logo onscreen all video (5s only).' +
      '</div>' +
      '</div>' +
      '</div>';
  }
  if (c && c.brandProfile === 'cutebee') {
    return cutebeeBrandGuidelinesBox(c, I, l);
  }
  if (c && (c.brandProfile === 'noon_dec' || c.id === 'dec2026')) {
    return decBrandGuidelinesBox(c, I, l);
  }
  var isNov = (c && c.id === 'nov2026') || (c && c.monthEn && c.monthEn.toLowerCase().indexOf('nov') !== -1);
  if (!isNov) return '';
  var rtl = l === 'ar' ? 'border-right' : 'border-left';

  if (l === 'ar') {
    return '<div style="background-color: #fffdf0; ' + rtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
      '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>🎬</span> القواعد الإرشادية للعلامة التجارية في تصوير الفيديو' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
      '<strong>🚨 شروط إلزامية لاعتماد الفيديو:</strong><br>' +
      '1. <strong>توقيت ومدة ظهور اللوجو (5 ثوانٍ فقط):</strong> يجب أن يظهر لوجو نون في الثانية 3 أو 4 (00:03 - 00:05) ولمدة <strong>5 ثوانٍ فقط ثم يختفي</strong>. ممنوع تماماً ظهور اللوجو في أول ثانيتين (00:00 - 00:02) للحفاظ على الخطّاف العفوي الطبيعي (Hook)، وممنوع إبقاؤه ظاهراً طوال مدة الفيديو.<br>' +
      '2. <strong>كرتونة / بوكس نون:</strong> مرحب بظهور كرتونة نون والتحدث عنها أو تصوير فتح الصندوق (Unboxing) بسلاسة وعفوية في أي وقت من الفيديو ضمن سياق القصة والاسكريبت. وإذا ظهر البوكس، <strong>ليس ممنوعاً وضع اللوجو معه</strong>؛ يمكن دمجهما معاً باحترافية حسب سياق الفيديو.<br>' +
      '3. <strong>كتابة اسم البراند:</strong> تُكتب كلمة noon دائماً بحروف صغيرة بالإنجليزية (noon وليس NOON أو Noon في النصوص والكابشن).<br>' +
      '4. <strong>تسجيل شاشة التطبيق:</strong> إظهار تسجيل شاشة واقعي وعالي الدقة لتطبيق نون يوضح النقر على بنر الحملة وتطبيق كود الخصم في صفحة الدفع.' +
      '</div>' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
      '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
      '<strong style="color: #15803d; font-size: 13.5px;">✓ إرشادات إلزامية (افعل):</strong><br>' +
      '• ابدأ بخطّاف مشوق وعفوي في أول ثانيتين.<br>' +
      '• أظهر لوجو نون في الثانية 3 أو 4 (يظهر لمدة 5 ثوانٍ فقط ثم يختفي).<br>' +
      '• تحدث عن كرتونة نون أو استعرض فتح الصندوق (Unboxing) بأسلوب احترافي وعفوي.<br>' +
      '• لا مانع من ظهور اللوجو مع الكرتونة في نفس المشهد إذا خدم سياق الاسكريبت.<br>' +
      '• استخدم تسجيل شاشة مباشر وعالي النقاء لتطبيق نون.<br>' +
      '• انطق كود الخصم بصوتك واعرضه بحجم كبير لـ 3 ثوانٍ على الأقل.' +
      '</div>' +
      '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
      '<strong style="color: #b91c1c; font-size: 13.5px;">✗ محظورات تؤدي للرفض (لا تفعل):</strong><br>' +
      '• لا تظهر لوجو نون في أول ثانيتين إطلاقاً.<br>' +
      '• لا تترك لوجو نون ظاهراً طوال مدة الفيديو (اللوجو يظهر لمدة 5 ثوانٍ فقط ثم يختفي).<br>' +
      '• لا تصور شاشة جوال آخر بكاميرا خارجية (تسجيل الشاشة إلزامي).<br>' +
      '• لا تكتفِ بوضع الكود في الكابشن فقط (النطق والعرض الشاشي إلزاميان).' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  return '<div style="background-color: #fffdf0; ' + rtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
    '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
    '<span>🎬</span> Brand Video Production Guidelines — Logo & Box Rules' +
    '</div>' +
    '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
    '<strong>🚨 Mandatory Video Approval Guidelines:</strong><br>' +
    '1. <strong>Logo Timing & Duration (5 Seconds Only):</strong> The official noon logo must appear specifically at second 3 or 4 (00:03 - 00:05) and remain on-screen for <strong>ONLY 5 seconds then disappear</strong>. Absolutely NO logo in seconds 00:00 - 00:02 to maintain an organic, relatable hook, and strictly do NOT keep the logo visible throughout the entire video.<br>' +
    '2. <strong>noon Delivery Box:</strong> You are welcome to feature the yellow noon delivery box, talk about it, or film an unboxing at any suitable point in the video as fits your script. If the box appears, <strong>it is NOT forbidden to show the logo with it</strong> — both can appear together naturally according to the video context.<br>' +
    '3. <strong>Brand Name Typography:</strong> Always type \"noon\" entirely in lowercase letters (strictly \"noon\", never \"NOON\" or \"Noon\" in captions or overlays).<br>' +
    '4. <strong>Direct App Screen Recording:</strong> Include a crisp, authentic screen recording of the noon app demonstrating the campaign banner click, product selection, and entering the promo code at checkout.' +
    '</div>' +
    '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
    '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
    '<strong style="color: #15803d; font-size: 13.5px; text-transform: uppercase;">✓ Mandatory Best Practices (DO):</strong><br>' +
    '• Hook viewers in 00:00 - 00:02 with relatable real-life problem or discount news.<br>' +
    '• Introduce noon logo at second 3 or 4 (for 5 seconds only then hide it).<br>' +
    '• Feature the yellow noon box or unboxing smoothly within your video story.<br>' +
    '• You MAY show the box and logo together whenever natural to your script.<br>' +
    '• Include clean native in-app screen recording showing banner and promo code.<br>' +
    '• Pronounce promo code aloud with your voice and display text for 3+ seconds.' +
    '</div>' +
    '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
    '<strong style="color: #b91c1c; font-size: 13.5px; text-transform: uppercase;">✗ Rejection Triggers (DON\'T):</strong><br>' +
    '• Do NOT flash noon logo in the first 2 seconds.<br>' +
    '• Do NOT keep the noon logo visible throughout the entire video (5 seconds only).<br>' +
    '• Do NOT film an external phone screen with an outside camera.<br>' +
    '• Do NOT hide the code only in caption; spoken audio and text are mandatory.' +
    '</div>' +
    '</div>' +
    '</div>';
}

function dubaiMallCollabBox(c, I, l) {
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var hashtags = (c && c.hashtags) || '#DubaiMallOnline #DubaiMall #DubaiMallApp #TheDubaiMall #دبي_مول';
  var hasCustomCode = hasCustomPromoInput(I && I.code);
  var codeRuleAr = hasCustomCode
    ? '<div style="font-size: 12px; color: #15803d;">• <strong>متطلبات الوصف (Caption):</strong> يُرجى ذكر كود الخصم الاختياري <strong>(' + String(I.code).trim() + ')</strong> بوضوح بالقرب من أعلى أو منتصف الوصف، وكذلك على الشاشة داخل الفيديو.</div>'
    : '';
  var codeRuleEn = hasCustomCode
    ? '<div style="font-size: 12px; color: #15803d;">• <strong>Caption Requirement:</strong> Include optional promo code <strong>(' + String(I.code).trim() + ')</strong> clearly near the top/middle of your caption and on-screen in the video.</div>'
    : '';

  if (l === 'ar') {
    return '<div style="background-color: #f0fdf4; ' + rtl + ': 4px solid #16a34a; padding: 14px; border-radius: 8px; margin: 16px 0;">' +
      '<div style="color: #15803d; font-size: 14px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>👥</span> الحساب الرسمي والهاشتاقات المعتمدة — الإمارات العربية المتحدة 🇦🇪' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #166534; line-height: 1.7; margin-bottom: 10px;">' +
      '<strong>النطاق الجغرافي للحملة:</strong> دولة الإمارات العربية المتحدة فقط 🇦🇪<br>' +
      '• <strong>حساب دبي مول الرسمي:</strong> <a href="https://www.instagram.com/thedubaimall/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@thedubaimall</strong></a><br>' +
      '<span style="font-size:12px; color:#15803d;">• <strong>تنبيه هام:</strong> يُمنع تماماً ذكر أو عمل تاج (Tag) أو منشن لأي متجر أو براند آخر داخل دبي مول؛ تُعتمد صيغة التاج/التعاون والكابشن النهائي مع اعتماد المسودة.</span>' +
      '</div>' +
      '<div style="background: #ffffff; padding: 10px 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #14532d; line-height: 1.6;">' +
      '<strong>📌 الهاشتاقات المعتمدة (Hashtags):</strong><br>' +
      '<div style="margin: 4px 0; font-weight: 800; font-size: 13.5px; color: #047857; direction: ltr; text-align: right;">' + hashtags + '</div>' +
      '<div style="font-size: 12px; color: #15803d; margin-top: 4px;">• التزم بالهاشتاقات أعلاه ولا تضف تاجات لمتاجر أخرى داخل المول.</div>' +
      codeRuleAr +
      '</div>' +
      '</div>';
  }

  return '<div style="background-color: #f0fdf4; ' + rtl + ': 4px solid #16a34a; padding: 14px; border-radius: 8px; margin: 16px 0;">' +
    '<div style="color: #15803d; font-size: 14px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
    '<span>👥</span> Official Account &amp; Campaign Hashtags — UAE Only 🇦🇪' +
    '</div>' +
    '<div style="font-size: 13.5px; color: #166534; line-height: 1.7; margin-bottom: 10px;">' +
    '<strong>Target Territory:</strong> United Arab Emirates 🇦🇪<br>' +
    '• <strong>Official Dubai Mall Account:</strong> <a href="https://www.instagram.com/thedubaimall/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@thedubaimall</strong></a><br>' +
    '<span style="font-size:12px; color:#15803d;">• <strong>Important:</strong> Strictly NO mentions, tags, or references to any other mall tenants/stores. Final collab/caption details are confirmed alongside draft approval.</span>' +
    '</div>' +
    '<div style="background: #ffffff; padding: 10px 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #14532d; line-height: 1.6;">' +
    '<strong>📌 Recommended Campaign Hashtags:</strong><br>' +
    '<div style="margin: 4px 0; font-weight: 800; font-size: 13.5px; color: #047857; direction: ltr; text-align: left;">' + hashtags + '</div>' +
    '<div style="font-size: 12px; color: #15803d; margin-top: 4px;">• Use the official hashtags above; avoid tagging third-party brands located inside Dubai Mall.</div>' +
    codeRuleEn +
    '</div>' +
    '</div>';
}

function cutebeeDiscountBox(dis, code, l) {
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var displayCode = String(code || 'CUTEBEE30').trim();
  var offerText = ((dis && dis[l]) ? dis[l] : (l === 'ar'
    ? 'خصم ثابت <strong>30%</strong> حصرياً على بيوت ومجسمات كيوت بي المصغرة عبر تطبيق نون ونون سوبر مول مع توصيل خلال 60 دقيقة في الإمارات! واستخدم كود <strong>' + displayCode + '</strong>.'
    : 'Enjoy a flat <strong>30% OFF</strong> exclusively on Cutebee miniature houses and book nooks on the noon app & noon Supermall with 60-minute quick delivery across the UAE! Use code <strong>' + displayCode + '</strong>.')).replace(/\{CODE\}/g, displayCode);

  return '<div style="background-color: #fff7ed; ' + rtl + ': 3px solid #fb923c; padding: 14px; border-radius: 6px; margin: 16px 0;">' +
    '<div style="font-size: 13.5px; color: #c2410c; margin-bottom: 6px; font-weight: bold;">' + (l === 'ar' ? 'العرض الحصري وكود الخصم (30% خصم + كود التوفير)' : 'Exclusive Offer & Promo Code (Flat 30% OFF + Code)') + '</div>' +
    '<div style="font-size: 18px; font-weight: bold; color: #ea580c; letter-spacing: 1px; margin-bottom: 6px; background-color: #ffedd5; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>' +
    '<div style="margin-top: 4px; color: #9a3412; font-size: 14px;"><strong>' + (l === 'ar' ? 'تفاصيل العرض والتوصيل:' : 'Offer & Delivery Details:') + '</strong><br>' + offerText + '</div>' +
    '<div style="margin-top: 8px; font-size: 12px; color: #b45309; border-top: 1px solid #fdba74; padding-top: 8px;"><em>' +
    (l === 'ar'
      ? 'يُذكر كود الخصم (' + displayCode + ') مع التنويه على خصم 30% الحصري والتوصيل السريع خلال 60 دقيقة في الفيديو وعلى الشاشة وفي الكابشن.'
      : 'Mention promo code (' + displayCode + '), highlighting the flat 30% discount and 60-minute quick delivery in your video, on-screen text, and caption.') +
    '</em></div>' +
    '</div>';
}

function cutebeeCollabBox(c, I, l) {
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var hashtags = (c && c.hashtags) || '#Cutebee #noon #noonSupermall #DIYKit #BookNook #MiniatureHouse #HomeDecor #ASMR #نون #نون_سوبر_مول #عروض_نون';
  var effectiveCode = (I && I.code && I.code.trim() && I.code.trim() !== '{CODE}' && I.code.indexOf('ضع الكود') === -1)
    ? I.code.trim()
    : 'CUTEBEE30';

  if (l === 'ar') {
    return '<div style="background-color: #f0fdf4; ' + rtl + ': 4px solid #16a34a; padding: 14px; border-radius: 8px; margin: 16px 0;">' +
      '<div style="color: #15803d; font-size: 14px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>👥</span> الحساب الرسمي والهاشتاقات المعتمدة — الإمارات العربية المتحدة 🇦🇪' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #166534; line-height: 1.7; margin-bottom: 10px;">' +
      '<strong>النطاق الجغرافي للحملة:</strong> دولة الإمارات العربية المتحدة فقط 🇦🇪<br>' +
      '• <strong>حساب نون الرسمي للتاج والكولاب:</strong> <a href="https://www.instagram.com/noon/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon</strong></a> و <a href="https://www.instagram.com/noon_uae/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon_uae</strong></a> (دعوة تعاون كولاب إلزامية)<br>' +
      '• <strong>روابط ملفات الهوية المعتمدة:</strong><br>' +
      '&nbsp;&nbsp;📁 <a href="https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS" target="_blank" style="color: #0284c7; text-decoration: underline; font-weight: 600;">تحميل شعارات نون الرسمية (Logo Assets)</a><br>' +
      '&nbsp;&nbsp;📄 <a href="https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view" target="_blank" style="color: #0284c7; text-decoration: underline; font-weight: 600;">الدليل الإرشادي لهوية نون (Brand Guidelines)</a>' +
      '</div>' +
      '<div style="background: #ffffff; padding: 10px 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #14532d; line-height: 1.6;">' +
      '<strong>📌 الهاشتاقات المعتمدة (Hashtags):</strong><br>' +
      '<div style="margin: 4px 0; font-weight: 800; font-size: 13.5px; color: #047857; direction: ltr; text-align: right;">' + hashtags + '</div>' +
      '<div style="font-size: 12px; color: #15803d; margin-top: 4px;">• <strong>متطلبات الوصف (Caption):</strong> الإشارة إلى <strong>@noon</strong>، وتوضيح خصم 30% الحصري، والتوصيل خلال 60 دقيقة من نون سوبر مول، مع كود الخصم (<strong>' + effectiveCode + '</strong>).</div>' +
      '</div>' +
      '</div>';
  }

  return '<div style="background-color: #f0fdf4; ' + rtl + ': 4px solid #16a34a; padding: 14px; border-radius: 8px; margin: 16px 0;">' +
    '<div style="color: #15803d; font-size: 14px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
    '<span>👥</span> Official Accounts &amp; Campaign Hashtags — UAE Only 🇦🇪' +
    '</div>' +
    '<div style="font-size: 13.5px; color: #166534; line-height: 1.7; margin-bottom: 10px;">' +
    '<strong>Target Territory:</strong> United Arab Emirates 🇦🇪<br>' +
    '• <strong>Official noon Accounts:</strong> <a href="https://www.instagram.com/noon/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon</strong></a> &amp; <a href="https://www.instagram.com/noon_uae/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon_uae</strong></a> (Mandatory Collab invite)<br>' +
    '• <strong>Official Brand Asset Links:</strong><br>' +
    '&nbsp;&nbsp;📁 <a href="https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS" target="_blank" style="color: #0284c7; text-decoration: underline; font-weight: 600;">Download Official noon Logos (Drive Folder)</a><br>' +
    '&nbsp;&nbsp;📄 <a href="https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view" target="_blank" style="color: #0284c7; text-decoration: underline; font-weight: 600;">Official noon Brand Guidelines PDF</a>' +
    '</div>' +
    '<div style="background: #ffffff; padding: 10px 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #14532d; line-height: 1.6;">' +
    '<strong>📌 Recommended Campaign Hashtags:</strong><br>' +
    '<div style="margin: 4px 0; font-weight: 800; font-size: 13.5px; color: #047857; direction: ltr; text-align: left;">' + hashtags + '</div>' +
    '<div style="font-size: 12px; color: #15803d; margin-top: 4px;">• <strong>Caption Requirement:</strong> Tag <strong>@noon</strong>, highlight the flat 30% discount, 60-minute quick delivery via noon Supermall, and promo code (<strong>' + effectiveCode + '</strong>).</div>' +
    '</div>' +
    '</div>';
}

function cutebeeBrandGuidelinesBox(c, I, l) {
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var effectiveCode = (I && I.code && I.code.trim() && I.code.trim() !== '{CODE}' && I.code.indexOf('ضع الكود') === -1)
    ? I.code.trim()
    : 'CUTEBEE30';

  if (l === 'ar') {
    return '<div style="background-color: #fffdf0; ' + rtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
      '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>🎬</span> القواعد الإرشادية للعلامة التجارية والإنتاج (Cutebee x noon & noon Supermall)' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
      '<strong>🚨 شروط وقواعد إنتاجية إلزامية لاعتماد الفيديو:</strong><br>' +
      '1. <strong>توقيت ومدة ظهور اللوجو (5 ثوانٍ فقط):</strong> يجب أن يظهر لوجو نون الرسمي في الثانية 3 أو 4 (00:03 - 00:05) ولمدة <strong>5 ثوانٍ فقط ثم يختفي</strong>. ممنوع تماماً ظهور اللوجو في أول ثانيتين (00:00 - 00:02) للحفاظ على الخطّاف العفوي الطبيعي (Hook)، وممنوع إبقاؤه ظاهراً طوال مدة الفيديو.<br>' +
      '2. <strong>كتابة اسم البراند:</strong> تُكتب كلمة <strong>noon</strong> دائماً بحروف صغيرة بالإنجليزية (noon وليس NOON أو Noon في النصوص والكابشن).<br>' +
      '3. <strong>حصرية نون وسوبر مول والتوصيل السريع:</strong> منتجات كيوت بي (Cutebee) متوفرة <strong>حصرياً عبر تطبيق نون ونون سوبر مول (Supermall)</strong> مع ميزة <strong>التوصيل فائق السرعة خلال 60 دقيقة</strong> فقط داخل الإمارات.<br>' +
      '4. <strong>الخصم الحصري (30%):</strong> إبراز خصم 30% الثابت (Flat 30% OFF) المتاح حصرياً على نون مع كود الخصم (<strong>' + effectiveCode + '</strong>).<br>' +
      '5. <strong>هيكل الفيديو المقترح (Suggested Video Structure):</strong><br>' +
      '&nbsp;&nbsp;• <strong>Frame 1 — الخطّاف (0-5 ثوانٍ):</strong> البدء بالمجسم المكتمل بإضاءته الدافئة وتفاصيله الدقيقة بين الكتب أو ركن القراءة (مع إمكانية وضع مجسم صغير مثل Smiski).<br>' +
      '&nbsp;&nbsp;• <strong>Frame 2 — فتح الصندوق (اختياري):</strong> إظهار تغليف المنتج الأنيق والمكونات والقطع الخشبية المصغرة.<br>' +
      '&nbsp;&nbsp;• <strong>Frame 3 — مراحل التركيب والتجميع:</strong> تصوير لقطات مقربة (Close-up) ومريحة لمراحل البناء والتزيين مع أصوات ASMR طبيعية وانتقالات سلسة.<br>' +
      '&nbsp;&nbsp;• <strong>Frame 4 — الكشف النهائي والدعوة للشراء:</strong> استعراض التحفة المكتملة بإضاءتها ضمن ديكور المنزل مع دعوة واضحة للطلب من نون ونون سوبر مول.<br>' +
      '6. <strong>المواصفات الفنية للمحتوى:</strong> فيديو رأسي (9:16) لريلز إنستغرام أو تيك توك، المدة أقل من 45 ثانية (أو أطول إن لزم لاستعراض تفاصيل المنتج بشكل وافٍ). استخدام موسيقى تريندي، الكلام اختياري (تُشجع المشاهد الجمالية والانتقالات وأصوات ASMR).' +
      '</div>' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
      '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
      '<strong style="color: #15803d; font-size: 13.5px;">✓ إرشادات إلزامية (Do\'s):</strong><br>' +
      '• ابدأ بالمنتج النهائي المكتمل ومضاءً في أول 3–5 ثوانٍ لجذب الانتباه.<br>' +
      '• استخدم موسيقى تريند، لقطات جذابة، وأصوات ASMR مريحة وطبيعية.<br>' +
      '• أبرز التفاصيل الدقيقة، الإضاءة الدافئة، والتصميم المبتكر للمجسم.<br>' +
      '• صوّر مراحل البناء بلقطات مقربة (Close-ups) وانتقالات ممتعة.<br>' +
      '• اعرض المجسم النهائي في ركن قراءة دافئ، أو رف كتب، أو ديكور منزلي مميز.<br>' +
      '• أظهر لوجو نون في الثانية 3 أو 4 (لمدة 5 ثوانٍ فقط ثم يختفي).<br>' +
      '• اذكر كود الخصم (<strong>' + effectiveCode + '</strong>) بوضوح في الفيديو وعلى الشاشة.<br>' +
      '• أشر إلى <strong>@noon</strong> ودعوة كولاب مع <strong>@noon</strong> و <strong>@noon_uae</strong>.<br>' +
      '• وضّح حصرية نون، التوصيل في 60 دقيقة، وخصم 30%.<br>' +
      '• أرسل المسودة للموافقة الخطية قبل النشر.' +
      '</div>' +
      '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
      '<strong style="color: #b91c1c; font-size: 13.5px;">✗ محظورات تؤدي للرفض (Don\'ts):</strong><br>' +
      '• لا تستخدم إضاءة ضعيفة أو خلفيات مشوشة وفوضوية.<br>' +
      '• لا تتعجل لقطات التجميع دون إبراز تفاصيل القطع وجمالها.<br>' +
      '• <strong>يُمنع منعاً باتاً ذكر أو ظهور أي منصات أو متاجر منافسة (حصري لنون وسوبر مول).</strong><br>' +
      '• لا تقدم أي ادعاءات غير دقيقة أو مضللة عن المنتج.<br>' +
      '• لا تستخدم موسيقى عليها حقوق ملكية أو غير لائقة.<br>' +
      '• لا تجعل الفيديو يبدو إعلانياً متكلفاً؛ حافظ على طابع ممتع وعفوي.<br>' +
      '• لا تُظهر اللوجو في أول ثانيتين، ولا تبقه على الشاشة طوال الفيديو (5 ثوانٍ فقط).<br>' +
      '• لا تنشر إطلاقاً قبل استلام الموافقة الخطية المسبقة.' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  return '<div style="background-color: #fffdf0; ' + rtl + ': 4px solid #d97706; padding: 16px; border-radius: 8px; margin: 18px 0;">' +
    '<div style="color: #b45309; font-size: 14.5px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
    '<span>🎬</span> Brand Guidelines &amp; Video Production Rules (Cutebee x noon &amp; noon Supermall)' +
    '</div>' +
    '<div style="font-size: 13.5px; color: #78350f; line-height: 1.7; margin-bottom: 12px;">' +
    '<strong>🚨 Mandatory Production &amp; Approval Guidelines:</strong><br>' +
    '1. <strong>Logo Timing &amp; Duration (5 Seconds Only):</strong> Introduce the official noon logo specifically at second 3 or 4 (00:03 - 00:05) and keep it visible for <strong>ONLY 5 seconds then disappear</strong>. Strictly NO logo in seconds 00:00 - 00:02 to maintain an organic, relatable hook, and strictly do NOT keep the logo visible throughout the entire video.<br>' +
    '2. <strong>Brand Name Typography:</strong> Always type <strong>\"noon\"</strong> strictly in lowercase letters everywhere (never \"NOON\" or \"Noon\" in video text or captions).<br>' +
    '3. <strong>Exclusivity &amp; 60-Minute Fast Delivery:</strong> Cutebee products are <strong>exclusively available through noon and noon Supermall</strong>, backed by a <strong>60-minute quick-commerce delivery guarantee</strong> in the UAE.<br>' +
    '4. <strong>Exclusive Flat 30% OFF Discount:</strong> Clearly highlight the flat 30% discount available exclusively on noon, along with promo code (<strong>' + effectiveCode + '</strong>).<br>' +
    '5. <strong>Suggested Video Structure:</strong><br>' +
    '&nbsp;&nbsp;• <strong>Frame 1 — The Hook (0–5 seconds):</strong> Start by showcasing the fully assembled, illuminated miniature placed between books or in a cozy reading corner (optional small cute figurine like Smiski).<br>' +
    '&nbsp;&nbsp;• <strong>Frame 2 — Unboxing (Optional):</strong> Show the product packaging and the delicate miniature components and materials.<br>' +
    '&nbsp;&nbsp;• <strong>Frame 3 — The Making Process:</strong> Film the assembly through satisfying close-up shots, highlighting miniature details, decorating stages, and natural ASMR crafting sounds.<br>' +
    '&nbsp;&nbsp;• <strong>Frame 4 — Final Reveal &amp; CTA:</strong> Reveal the completed miniature with its warm internal lighting, styled in home décor, concluding with a clear call-to-action to order on noon &amp; Supermall.<br>' +
    '6. <strong>Format &amp; Technical Specs:</strong> 1 vertical video 9:16 (Instagram Reel or TikTok), duration under 45 seconds (or longer if needed to showcase assembly). Trendy background music, speaking is optional (aesthetic visuals, transitions, and ASMR-style sounds are encouraged).' +
    '</div>' +
    '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">' +
    '<div style="background: #f0fdf4; padding: 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #166534; line-height: 1.6;">' +
    '<strong style="color: #15803d; font-size: 13.5px; text-transform: uppercase;">✓ The Do\'s:</strong><br>' +
    '• Showcase the final assembled product within the first 3–5 seconds to grab attention.<br>' +
    '• Use trendy music, aesthetic transitions, and satisfying ASMR-style crafting sounds.<br>' +
    '• Highlight miniature details, warm lighting, and delicate craftsmanship.<br>' +
    '• Capture the assembly process through close-ups and engaging shots.<br>' +
    '• Show final product styled in a cozy reading corner, bookshelf, or home décor setup.<br>' +
    '• Introduce noon logo at 00:03–00:04 for ONLY 5 seconds then hide it.<br>' +
    '• Clearly mention promo code (<strong>' + effectiveCode + '</strong>) aloud and on screen.<br>' +
    '• Tag <strong>@noon</strong> and invite <strong>@noon</strong> &amp; <strong>@noon_uae</strong> as Collaborator.<br>' +
    '• Clearly communicate the flat 30% discount, noon exclusivity, and 60-min delivery.<br>' +
    '• Submit draft video for approval before publishing.' +
    '</div>' +
    '<div style="background: #fef2f2; padding: 12px; border-radius: 6px; border: 1px solid #fecaca; font-size: 13px; color: #991b1b; line-height: 1.6;">' +
    '<strong style="color: #b91c1c; font-size: 13.5px; text-transform: uppercase;">✗ Strict Don\'ts (Rejection Triggers):</strong><br>' +
    '• Don\'t use poor lighting or cluttered backgrounds.<br>' +
    '• Don\'t rush through the assembly shots without showing the product details.<br>' +
    '• <strong>Don\'t feature competing platforms or retailers (Strictly exclusive to noon &amp; Supermall).</strong><br>' +
    '• Don\'t make unverified claims about the product.<br>' +
    '• Don\'t use copyrighted or inappropriate music.<br>' +
    '• Don\'t make the video overly promotional; keep it natural, cozy, and entertaining.<br>' +
    '• Don\'t flash logo in seconds 00:00–00:02 or leave logo on screen throughout whole video (5s only).<br>' +
    '• Never post without prior written approval on your draft.' +
    '</div>' +
    '</div>' +
    '</div>';
}

function collabAndHashtagsBox(c, I, l) {
  if (c && c.brandProfile === 'dubai_mall') {
    return dubaiMallCollabBox(c, I, l);
  }
  if (c && c.brandProfile === 'cutebee') {
    return cutebeeCollabBox(c, I, l);
  }
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var isDec = !!(c && (c.brandProfile === 'noon_dec' || c.id === 'dec2026' || c.brandProfile === 'noon_jan2027' || c.id === 'jan2027'));
  var countryTagMap = isDec
    ? { QA: '@noon_Qar', KW: '@noon_kuwt', BH: '@noon_bahr', OM: '@noon_Omn', AE: '@noon_uae', SA: '@noon_ksa' }
    : { QA: '@noon_qar', KW: '@noon_kuwt', BH: '@noon.bahr', OM: '@noon_omn', AE: '@noon_uae', SA: '@noon_ksa' };
  var countryUrlMap = isDec
    ? {
        QA: 'https://www.instagram.com/noon_qar/',
        KW: 'https://www.instagram.com/noon_kuwt/',
        BH: 'https://www.instagram.com/noon_bahr/',
        OM: 'https://www.instagram.com/noon_omn/',
        AE: 'https://www.instagram.com/noon_uae/',
        SA: 'https://www.instagram.com/noon_ksa/'
      }
    : {
        QA: 'https://www.instagram.com/noon_qar/',
        KW: 'https://www.instagram.com/noon_kuwt/',
        BH: 'https://www.instagram.com/noon.bahr/',
        OM: 'https://www.instagram.com/noon_omn/',
        AE: 'https://www.instagram.com/noon_uae/',
        SA: 'https://www.instagram.com/noon_ksa/'
      };
  var countryNameMap = {
    QA: { ar: 'قطر 🇶🇦', en: 'Qatar 🇶🇦' },
    KW: { ar: 'الكويت 🇰🇼', en: 'Kuwait 🇰🇼' },
    BH: { ar: 'البحرين 🇧🇭', en: 'Bahrain 🇧🇭' },
    OM: { ar: 'عُمان 🇴🇲', en: 'Oman 🇴🇲' },
    AE: { ar: 'الإمارات العربية المتحدة 🇦🇪', en: 'United Arab Emirates 🇦🇪' },
    SA: { ar: 'السعودية 🇸🇦', en: 'Saudi Arabia 🇸🇦' }
  };
  var cTag = countryTagMap[I.country] || '@noon';
  var cUrl = countryUrlMap[I.country] || 'https://www.instagram.com/noon/';
  var cName = countryNameMap[I.country] ? countryNameMap[I.country][l] : I.country;
  var phaseObj = (c && c.phases && (c.phases[I.phaseIx] || c.phases[0])) || null;
  var hashtags = (phaseObj && phaseObj.countryHashtags && phaseObj.countryHashtags[I.country]) ||
                 (phaseObj && phaseObj.hashtags) ||
                 c.hashtags ||
                 '#noon #HealthAndFitness #noonHome #noonBeauty';
  var effectiveCollabCode = hasCustomPromoInput(I && I.code)
    ? String(I.code).trim()
    : (isDec && !c.optionalPromo ? defaultCodeFor(I && I.country, c, I && I.phaseIx) : (I && I.code ? String(I.code) : ''));
  var hasCode = hasCustomPromoInput(effectiveCollabCode);
  var omitCodeLine = !!(c && c.optionalPromo && !hasCode);
  var hashSubAr = isDec
    ? '• استخدم الهاشتاق الأساسي (#noon) مع هاشتاقات المرحلة المخصصة أعلاه، وتأكد من كتابة كلمة noon بحروف صغيرة دائماً.'
    : '• يجب دمج الهاشتاغات الأساسية مع أي هاشتاغ خاص بالحملة الفرعية.';
  var hashSubEn = isDec
    ? '• Combine the mandatory core hashtag (#noon) with your phase-specific hashtags above, and always spell "noon" in lowercase.'
    : '• Combine the 4 core hashtags with your assigned sub-campaign hashtag.';
  var capReqAr = omitCodeLine
    ? ''
    : '<div style="font-size: 12px; color: #15803d;">• <strong>متطلبات الوصف (Caption):</strong> يجب أن يظهر كود الخصم <strong>(' + effectiveCollabCode + ')</strong> بوضوح بالقرب من أعلى أو منتصف الوصف، وكذلك على الشاشة داخل الفيديو.</div>';
  var capReqEn = omitCodeLine
    ? ''
    : '<div style="font-size: 12px; color: #15803d;">• <strong>Caption Requirement:</strong> The discount code <strong>(' + effectiveCollabCode + ')</strong> must clearly appear near the top/middle of your caption and on-screen in the video.</div>';

  if (l === 'ar') {
    return '<div style="background-color: #f0fdf4; ' + rtl + ': 4px solid #16a34a; padding: 14px; border-radius: 8px; margin: 16px 0;">' +
      '<div style="color: #15803d; font-size: 14px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
      '<span>👥</span> الحسابات الإلزامية للمشاركة ودعوة التعاون (Mandatory Collab Accounts)' +
      '</div>' +
      '<div style="font-size: 13.5px; color: #166534; line-height: 1.7; margin-bottom: 10px;">' +
      '<strong>يُرجى العلم أنه بالنسبة لأي حساب سيتم التعاون معه، يتوجب عليكم إرسال دعوة تعاون (Collab) إلى:</strong><br>' +
      '• حساب الدولة الخاص بك (' + cName + '): <a href="' + cUrl + '" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">' + cTag + '</strong></a><br>' +
      '• <strong>بالإضافة إلى إرسال دعوة تعاون (Collab) أيضاً وبشكل إلزامي إلى:</strong><br>' +
      '&nbsp;&nbsp;&nbsp;1. حساب نون الأساسي: <a href="https://www.instagram.com/noon/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon</strong></a><br>' +
      '&nbsp;&nbsp;&nbsp;2. حساب نون الإمارات: <a href="https://www.instagram.com/noon_uae/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon_uae</strong></a>' +
      '</div>' +
      '<div style="background: #ffffff; padding: 10px 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #14532d; line-height: 1.6;">' +
      '<strong>📌 الهاشتاغات الإلزامية في الوصف (Mandatory Hashtags):</strong><br>' +
      '<div style="margin: 4px 0; font-weight: 800; font-size: 13.5px; color: #047857; direction: ltr; text-align: right;">' + hashtags + '</div>' +
      '<div style="font-size: 12px; color: #15803d; margin-top: 4px;">' + hashSubAr + '</div>' +
      capReqAr +
      '</div>' +
      '</div>';
  }

  return '<div style="background-color: #f0fdf4; ' + rtl + ': 4px solid #16a34a; padding: 14px; border-radius: 8px; margin: 16px 0;">' +
    '<div style="color: #15803d; font-size: 14px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">' +
    '<span>👥</span> Mandatory Collab Accounts' +
    '</div>' +
    '<div style="font-size: 13.5px; color: #166534; line-height: 1.7; margin-bottom: 10px;">' +
    '<strong>Please note that for any collaboration post, you must send a Collab invite to:</strong><br>' +
    '• Your country account (' + cName + '): <a href="' + cUrl + '" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">' + cTag + '</strong></a><br>' +
    '• <strong>Plus, it is MANDATORY to also invite:</strong><br>' +
    '&nbsp;&nbsp;&nbsp;1. Main noon account: <a href="https://www.instagram.com/noon/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon</strong></a><br>' +
    '&nbsp;&nbsp;&nbsp;2. noon UAE account: <a href="https://www.instagram.com/noon_uae/" target="_blank" style="text-decoration:none;"><strong style="background: #dcfce7; color: #14532d; padding: 2px 8px; border-radius: 4px; font-size: 14px; border: 1px solid #86efac;">@noon_uae</strong></a>' +
    '</div>' +
    '<div style="background: #ffffff; padding: 10px 12px; border-radius: 6px; border: 1px solid #bbf7d0; font-size: 13px; color: #14532d; line-height: 1.6;">' +
    '<strong>📌 Mandatory Caption Hashtags:</strong><br>' +
    '<div style="margin: 4px 0; font-weight: 800; font-size: 13.5px; color: #047857; direction: ltr; text-align: left;">' + hashtags + '</div>' +
    '<div style="font-size: 12px; color: #15803d; margin-top: 4px;">' + hashSubEn + '</div>' +
    capReqEn +
    '</div>' +
    '</div>';
}

function dubaiMallOptionalBriefBlock(c, l, rtl) {
  var briefTxt = l === 'ar' ? 'الدليل الإرشادي الشامل (Brief)' : 'Full Campaign Brief';
  var hasDualBrief = !!(c.briefUrlEn && c.briefUrlAr && c.briefUrlEn !== c.briefUrlAr);
  if (hasDualBrief) {
    var lblEn = l === 'ar' ? 'البريف بالإنجليزية (Brief EN)' : 'English Brief (EN)';
    var lblAr = l === 'ar' ? 'البريف بالعربية (Brief AR)' : 'Arabic Brief (AR)';
    var clickEn = l === 'ar' ? 'اضغط هنا لفتح البريف الإنجليزي' : 'Click Here for the English Brief';
    var clickAr = l === 'ar' ? 'اضغط هنا لفتح البريف العربي' : 'Click Here for the Arabic Brief';
    return '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 16px 0;"><strong>🔗 ' + briefTxt + ':</strong><br>' +
      (l === 'ar' ? 'يُرجى قراءة البريف المناسب للغتك بدقة قبل البدء بالتصوير:' : 'Please read the brief in your preferred language carefully before filming:') + '<br><br>' +
      '👉 <a href="' + c.briefUrlEn + '" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickEn + ' — ' + lblEn + '</a><br><br>' +
      '👉 <a href="' + c.briefUrlAr + '" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickAr + ' — ' + lblAr + '</a></div><br>';
  }
  var singleBriefUrl = c.briefUrl || c.briefUrlAr || c.briefUrlEn;
  if (singleBriefUrl) {
    var clickTxt = l === 'ar' ? 'اضغط هنا لفتح ملف البريف الرسمي' : 'Click Here for the Full Campaign Brief';
    return '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 16px 0;"><strong>🔗 ' + briefTxt + ':</strong><br>' +
      (l === 'ar' ? 'يُرجى قراءة ملف البريف الإرشادي التالي بدقة قبل البدء بالتصوير:' : 'Please read the full detailed brief carefully before filming:') + '<br>👉 <a href="' + singleBriefUrl + '" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickTxt + '</a></div><br>';
  }
  return '';
}

function buildDubaiMallEmail(c, I, phase, dis, l) {
  var inf = I.name || (l === 'ar' ? '[الاسم]' : '[Name]');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? I.fee + ' AED' : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var p = (phase && phase[l]) || {};
  var hasCustomCode = hasCustomPromoInput(I && I.code);
  var actionHtml = String(p.action || '').replace(/\s+•\s+/g, '<br>• ');
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');
  var briefBlock = dubaiMallOptionalBriefBlock(c, l, rtl);
  var optDiscountHtml = hasCustomCode ? (dubaiMallDiscountBox(dis, I.code, l) + '<br>') : '';

  if (l === 'ar') {
    var objectivesAr = [
      'تعزيز الوعي وتحقيق تفاعل وتحويلات فورية لتطبيق <strong>دبي مول أونلاين (Dubai Mall Online)</strong> الجديد في الإمارات.',
      'تقديم محتوى عفوي، واقعي، وقريب من المتابعين يبدو كجزء طبيعي من يوم صانع المحتوى لا كإعلان تقليدي.',
      'إبراز كيف يُبسّط التطبيق تجربة دبي مول سواء أثناء التواجد داخل المول أو عند التصفح من المنزل.'
    ];
    if (hasCustomCode) {
      objectivesAr.push('الترويج لكود الخصم الاختياري (<strong>' + String(I.code).trim() + '</strong>) بسلاسة داخل المحتوى.');
    }
    var kpiBlockAr = activeKpiTermsBlock(I.kpi, l, 'The brand / campaign team', 'فريق الحملة والعلامة التجارية', false);

    return 'مرحباً <strong>' + inf + '</strong>،<br><br>' +
      'نأمل أن تكون بخير ✨<br><br>' +
      'يسعدنا التعاون معك في <strong>' + c.nameAr + '</strong> داخل <strong>دولة الإمارات العربية المتحدة</strong>.<br><br>' +
      'تهدف هذه الحملة إلى نشر الوعي وتحقيق تحويلات مباشرة لتطبيق <strong>Dubai Mall Online</strong> الجديد من خلال قصص يومية حقيقية وملهمة بأسلوبك الشخصي المعتاد، بحيث يندمج التطبيق بشكل طبيعي في يومك (أولوية السرد القصصي على الإعلان المباشر).<br><br>' +
      '<strong>أهداف الحملة</strong><br>' + objectivesAr.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>المسار والاتجاه الإبداعي المخصص لك</strong><br>' + phaseBox(phase, l) +
      '<div style="background-color: #f0f9ff; padding: 12px 14px; ' + rtl + ': 3px solid #38bdf8; border-radius: 6px; margin: 10px 0 16px 0; font-size: 13.5px; color: #0f172a; line-height: 1.65;">' +
      '<strong style="color: #0369a1;">🎬 أفكار القصة والتصوير المقترحة لهذا الجزء:</strong><br>• ' + actionHtml +
      '</div>' +
      optDiscountHtml +
      collabAndHashtagsBox(c, I, l) +
      brandGuidelinesBox(c, I, l) +
      '<strong>الخطوط الرئيسية للمحتوى والعناصر الإلزامية</strong><br>' +
      '• <strong>السرد القصصي أولاً:</strong> اجعل التطبيق جزءاً طبيعياً من تجربتك وليس محور الفيديو كله كشرح جامد.<br>' +
      '• <strong>الأسلوب والنبرة:</strong> عفوي، سلس، غير متكلف، مع الحفاظ على شخصيتك وأسلوبك المعتاد بدون مبالغة أو عبارات بيعية ثقيلة.<br>' +
      '• <strong>جودة الإنتاج:</strong> خطّاف جذاب في أول 2–3 ثوانٍ، إضاءة جيدة، صوت نقي، ولقطة واضحة لتصفح التطبيق.<br>' +
      '• <strong>التزام حاسم:</strong> يُمنع تماماً ذكر أو منشن أو الإشارة إلى أي براندات أو متاجر أخرى داخل دبي مول، مع تجنب الانتقالات الجامدة.<br><br>' +
      '<strong>المخرجات المطلوبة (Deliverables)</strong><br>' +
      '• <strong>1 فيديو إنستغرام ريلز أو تيك توك</strong> (المنصة المتفق عليها: <strong>' + esc(I.platform || 'Instagram Reels / TikTok') + '</strong>)<br>' +
      '• ستوري داعمة إذا لزم الأمر<br>' +
      '• تسليم <strong>ملفين للفيديو:</strong> (1) الفيديو المعدل بالكامل + (2) النسخة الخام (RAW) بدون نصوص أو فلاتر<br><br>' +
      '<strong>التسليم والجدول الزمني</strong><br>' +
      'نحتاج إلى استلام مسودة الفيديو للمراجعة بحلول <strong>' + sub + '</strong> كحد أقصى، حيث سيتم النشر في <strong>' + live + '</strong>.<br>' +
      '<strong>الموافقة الخطية المسبقة مطلوبة قبل النشر نهائياً.</strong><br><br>' +
      briefBlock +
      '<strong>تفاصيل الدفع</strong><br>قيمة الحملة: <strong>' + fee + '</strong><br><br>' +
      activePaymentHtml(l, false) +
      '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 الفاتورة المطلوبة:</strong><br>يُرجى إصدار فاتورتك عبر بورتال الفواتير أدناه — سيتم توليد ملف الـ PDF وتسليمه لفريقنا تلقائياً، ويمكنك الاحتفاظ بنسخة من الفاتورة:<br>🔗 <a href="' + portalLink + '" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">بورتال إصدار الفواتير (Invoice Portal)</a></div><br>' +
      '<strong>ملاحظات هامة ومؤشرات الأداء (KPIs)</strong><br>' + kpiBlockAr + '<br><br>' +
      '<strong>الخطوات التالية</strong><br>يُرجى تأكيد مدى توفرك وموافقتك على المشاركة في هذه الحملة.<br><br>' +
      'إذا كان لديك أي استفسار، لا تتردد في التواصل معنا، متحمسون لرؤية إبداعك العفوي!<br><br>' +
      'مع خالص التحيات،<br><strong>' + I.sender + '</strong><br>فريق إدارة حملات المؤثرين';
  }

  var objectivesEn = [
    'Drive awareness and generate immediate conversions for the new <strong>Dubai Mall Online Application</strong> in the UAE.',
    'Keep content authentic, highly organic, relatable, and seamless — feeling like a natural part of your day rather than a heavily produced ad.',
    'Highlight how the app enhances or simplifies the Dubai Mall experience (both in-mall and at-home).'
  ];
  if (hasCustomCode) {
    objectivesEn.push('Promote optional campaign promo code (<strong>' + String(I.code).trim() + '</strong>) naturally within your content.');
  }
  var kpiBlockEn = activeKpiTermsBlock(I.kpi, l, 'The brand / campaign team', 'فريق الحملة والعلامة التجارية', false);

  return 'Hi <strong>' + inf + '</strong>,<br><br>' +
    'We hope you’re doing well ✨<br><br>' +
    'We’re excited to collaborate with you on the <strong>' + c.nameEn + '</strong> across the <strong>United Arab Emirates</strong>.<br><br>' +
    'This campaign is focused on driving awareness and immediate conversions for the new <strong>Dubai Mall Online Application</strong> through authentic, day-in-the-life lifestyle storytelling tailored specifically for audiences who love shopping at Dubai Mall.<br><br>' +
    '<strong>Campaign Objectives</strong><br>' + objectivesEn.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
    '<strong>Assigned Creative Direction Track</strong><br>' + phaseBox(phase, l) +
    '<div style="background-color: #f0f9ff; padding: 12px 14px; ' + rtl + ': 3px solid #38bdf8; border-radius: 6px; margin: 10px 0 16px 0; font-size: 13.5px; color: #0f172a; line-height: 1.65;">' +
    '<strong style="color: #0369a1;">🎬 Storyboard Concepts &amp; Creative Focus:</strong><br>• ' + actionHtml +
    '</div>' +
    optDiscountHtml +
    collabAndHashtagsBox(c, I, l) +
    brandGuidelinesBox(c, I, l) +
    '<strong>Key Points &amp; Storytelling Principles</strong><br>' +
    '• <strong>Storytelling First:</strong> Let the app be part of your real experience, not a rigid app tutorial or overly promotional pitch.<br>' +
    '• <strong>Personal Voice:</strong> Maintain your usual tone, personality, lighting, and relatable lifestyle feel (no scripted dialogue or exaggerated claims).<br>' +
    '• <strong>Strong Hook &amp; Crisp Visuals:</strong> Engage viewers in the first 2–3 seconds and showcase relevant app screens cleanly.<br>' +
    '• <strong>Strict Compliance:</strong> Do NOT mention, tag, or name any other brands or stores inside Dubai Mall, and avoid stiff transitions between home and mall.<br><br>' +
    '<strong>Deliverables</strong><br>' +
    '• <strong>1 Instagram Reel or TikTok Video</strong> (Agreed Platform: <strong>' + esc(I.platform || 'Instagram Reels / TikTok') + '</strong>)<br>' +
    '• Supporting Story if applicable<br>' +
    '• Submit <strong>2 video files:</strong> (1) Fully Edited Video + (2) RAW Footage (unedited, no text/filters)<br><br>' +
    '<strong>Submission &amp; Timeline</strong><br>' +
    'We need your draft video for review by <strong>' + sub + '</strong> at the latest, with scheduled Go Live on <strong>' + live + '</strong>.<br>' +
    '<strong>Explicit written approval is required before publishing.</strong><br><br>' +
    briefBlock +
    '<strong>Payment Details</strong><br>Campaign fee: <strong>' + fee + '</strong><br><br>' +
    activePaymentHtml(l, false) +
    '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 Invoice Submission:</strong><br>Please generate your invoice through our portal below — your PDF is created and delivered to our team automatically, and you keep a copy:<br>🔗 <a href="' + portalLink + '" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">Creator Invoice Submission Portal</a></div><br>' +
    '<strong>Notes &amp; KPIs</strong><br>' + kpiBlockEn + '<br><br>' +
    '<strong>Next Steps</strong><br>Please confirm your availability and interest in participating in this campaign.<br><br>' +
    'If you have any questions, feel free to reach out — we’d love to see your authentic creative take!<br><br>' +
    'Best regards,<br><strong>' + I.sender + '</strong><br>Influencer Marketing Team';
}

function buildCutebeeEmail(c, I, phase, dis, l, STATIC) {
  var inf = I.name || (l === 'ar' ? '[الاسم]' : '[Name]');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? I.fee + ' AED' : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var p = (phase && phase[l]) || {};
  var effectiveCode = (I && I.code && I.code.trim() && I.code.trim() !== '{CODE}' && I.code.indexOf('ضع الكود') === -1 && I.code.indexOf('put the code') === -1)
    ? I.code.trim()
    : ((phase && phase.promoCode) || c.promoCode || 'CUTEBEE30');
  var actionHtml = String(p.action || '').replace(/\s+•\s+/g, '<br>• ');
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + '?camp=cutebee';
  var discountHtml = cutebeeDiscountBox(dis, effectiveCode, l);

  if (l === 'ar') {
    var objectivesAr = [
      'نشر الوعي وتحقيق تحويلات ومبيعات فورية لمجموعات بيوت ومجسمات كيوت بي المصغرة (DIY Miniature Houses & Book Nooks) المتوفرة <strong>حصرياً عبر تطبيق نون ونون سوبر مول</strong> في الإمارات.',
      'إبراز ميزة التوصيل فائق السرعة خلال <strong>60 دقيقة (60-Minute Delivery)</strong> والخصم الحصري الثابت <strong>30%</strong> على نون.',
      'تقديم تجربة كيوت بي كهواية يدوية مريحة بعيداً عن الشاشات، ووقت ممتع ومريح (Me-Time)، وديكور منزلي دافئ وأنيق لرفوف الكتب.',
      'الترويج لكود الخصم (<strong>' + effectiveCode + '</strong>) بوضوح عبر جميع تنسيقات الفيديو والستوري.'
    ];
    var kpiBlockAr = activeKpiTermsBlock(I.kpi, l, 'noon & Cutebee management', 'فريق نون والعلامة التجارية', false);

    return 'مرحباً <strong>' + inf + '</strong>،<br><br>' +
      'نأمل أن تكون بخير ✨<br><br>' +
      'يسعدنا التعاون معك في <strong>' + c.nameAr + '</strong> داخل <strong>دولة الإمارات العربية المتحدة</strong>.<br><br>' +
      'تتميز علامة <strong>Cutebee</strong> بتصميم بيوت مصغرة ورفوف كتب مبتكرة (Book Nooks) تجمع بين الإبداع والحرفية والديكور المنزلي الأنيق. وتأتي هذه الحملة بالشراكة الحصرية مع <strong>نون ونون سوبر مول (Supermall)</strong> لتقديم تجربة تسوق سريعة ومميزة للمتابعين في الإمارات مع ضمان التوصيل خلال 60 دقيقة وخصم 30% حصري.<br><br>' +
      '<strong>أهداف الحملة</strong><br>' + objectivesAr.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>المسار والاتجاه الإبداعي المخصص لك</strong><br>' + phaseBox(phase, l) +
      '<div style="background-color: #f0f9ff; padding: 12px 14px; ' + rtl + ': 3px solid #38bdf8; border-radius: 6px; margin: 10px 0 16px 0; font-size: 13.5px; color: #0f172a; line-height: 1.65;">' +
      '<strong style="color: #0369a1;">🎬 فكرة وتفاصيل التصوير المقترحة لهذا المسار:</strong><br>• ' + actionHtml +
      '</div>' +
      discountHtml + '<br>' +
      cutebeeCollabBox(c, I, l) +
      cutebeeBrandGuidelinesBox(c, I, l) +
      '<strong>الخطوط الرئيسية للمحتوى والعناصر الإلزامية</strong><br>' +
      '• <strong>هيكل الفيديو:</strong> البدء بالمجسم المكتمل بإضاءته الدافئة في أول 3-5 ثوانٍ، لقطات تركيب وتجميع مقربة بأصوات ASMR طبيعية، ثم كشف نهائي جذاب ودعوة للشراء (CTA).<br>' +
      '• <strong>الأسلوب والمؤثرات الصوتية:</strong> موسيقى تريندي، الكلام اختياري (تُشجع المشاهد الجمالية والانتقالات وأصوات ASMR الطبيعية للتركيب والتغليف).<br>' +
      '• <strong>قواعد لوجو نون:</strong> يظهر لوجو نون في الثانية 3 أو 4 ولمدة <strong>5 ثوانٍ فقط ثم يختفي</strong>، وممنوع ظهوره في أول ثانيتين أو طوال الفيديو.<br>' +
      '• <strong>اسم البراند:</strong> تُكتب كلمة <strong>noon</strong> دائماً بحروف صغيرة في كل مكان.<br>' +
      '• <strong>الحصرية والسرعة:</strong> التأكيد على حصرية نون ونون سوبر مول، والتوصيل خلال 60 دقيقة، وخصم 30%.<br><br>' +
      '<strong>المخرجات المطلوبة (Deliverables)</strong><br>' +
      '• <strong>1 فيديو رأسي 9:16</strong> (إنستغرام ريلز أو تيك توك، المنصة المتفق عليها: <strong>' + esc(I.platform || 'Instagram Reels / TikTok') + '</strong>)<br>' +
      '• المدة: أقل من 45 ثانية (أو أطول إن لزم لاستعراض تفاصيل المنتج والتركيب)<br>' +
      '• ستوري داعمة لكل فيديو<br>' +
      '• تسليم <strong>ملفين للفيديو:</strong> (1) الفيديو المعدل بالكامل + (2) النسخة الخام (RAW) بدون نصوص أو فلاتر<br><br>' +
      '<strong>التسليم والجدول الزمني</strong><br>' +
      'نحتاج إلى استلام مسودة الفيديو للمراجعة بحلول <strong>' + sub + '</strong> كحد أقصى، حيث سيتم النشر المباشر في <strong>' + live + '</strong>.<br>' +
      '<strong>الموافقة الخطية المسبقة مطلوبة قبل النشر نهائياً.</strong><br><br>' +
      '<strong>تفاصيل الدفع</strong><br>قيمة الحملة: <strong>' + fee + '</strong><br><br>' +
      activePaymentHtml(l, false) +
      '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 الفاتورة المطلوبة:</strong><br>يُرجى إصدار فاتورتك عبر بورتال الفواتير أدناه — سيتم توليد ملف الـ PDF وتسليمه لفريقنا تلقائياً، ويمكنك الاحتفاظ بنسخة من الفاتورة:<br>🔗 <a href="' + portalLink + '" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">بورتال إصدار الفواتير (Invoice Portal)</a></div><br>' +
      '<strong>ملاحظات هامة ومؤشرات الأداء (KPIs)</strong><br>' + kpiBlockAr + '<br><br>' +
      '<strong>الخطوات التالية</strong><br>يُرجى تأكيد مدى توفرك وموافقتك على المشاركة في هذه الحملة واختيار المينيتشر المفضل لديك.<br><br>' +
      'إذا كان لديك أي استفسار، لا تتردد في التواصل معنا، متحمسون لرؤية إبداعك الحرفي!<br><br>' +
      'مع خالص التحيات،<br><strong>' + I.sender + '</strong><br>فريق تسويق نون';
  }

  var objectivesEn = [
    'Drive awareness and rapid conversions for Cutebee DIY miniature houses and book nooks exclusively available on the noon app & noon Supermall in the UAE.',
    'Highlight the convenience of 60-minute quick-commerce delivery and the exclusive flat 30% discount on noon.',
    'Showcase Cutebee as an aesthetic, screen-free creative hobby, a mindful me-time experience, and a stunning home décor piece.',
    'Promote your exclusive campaign promo code (<strong>' + effectiveCode + '</strong>) across video and story formats.'
  ];
  var kpiBlockEn = activeKpiTermsBlock(I.kpi, l, 'noon & Cutebee management', 'فريق نون والعلامة التجارية', false);

  return 'Hi <strong>' + inf + '</strong>,<br><br>' +
    'We hope you’re doing well ✨<br><br>' +
    'We’re excited to collaborate with you on the <strong>Cutebee x noon & noon Supermall Campaign 2026</strong> across the <strong>United Arab Emirates</strong>.<br><br>' +
    'Cutebee specializes in beautifully designed DIY miniature houses and book nooks that combine creativity, craftsmanship, and aesthetic home décor. This exclusive campaign in partnership with <strong>noon & noon Supermall</strong> brings these magical kits to audiences across the UAE with <strong>60-minute quick delivery</strong> and a flat <strong>30% discount</strong>.<br><br>' +
    '<strong>Campaign Objectives</strong><br>' + objectivesEn.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
    '<strong>Assigned Creative Direction Track</strong><br>' + phaseBox(phase, l) +
    '<div style="background-color: #f0f9ff; padding: 12px 14px; ' + rtl + ': 3px solid #38bdf8; border-radius: 6px; margin: 10px 0 16px 0; font-size: 13.5px; color: #0f172a; line-height: 1.65;">' +
    '<strong style="color: #0369a1;">🎬 Storyboard &amp; Video Creative Focus:</strong><br>• ' + actionHtml +
    '</div>' +
    discountHtml + '<br>' +
    cutebeeCollabBox(c, I, l) +
    cutebeeBrandGuidelinesBox(c, I, l) +
    '<strong>Content Guidelines &amp; Mandatory Elements</strong><br>' +
    '• <strong>Video Structure:</strong> Showcase the fully assembled glowing miniature in the first 3–5 seconds, capture detailed assembly clips with satisfying ASMR sounds, and finish with a warm reveal &amp; clear CTA.<br>' +
    '• <strong>Vibe &amp; Audio:</strong> Trendy background music; speaking is optional (aesthetic visuals, smooth transitions, and natural ASMR sounds are strongly encouraged).<br>' +
    '• <strong>noon Logo Rules:</strong> Introduce official noon logo at second 3 or 4 for <strong>5 seconds only then hide it</strong>. Strictly NO logo in seconds 00:00–00:02 or all video.<br>' +
    '• <strong>Brand Name Typography:</strong> Always spell <strong>\"noon\"</strong> in lowercase letters everywhere.<br>' +
    '• <strong>Exclusivity &amp; Delivery:</strong> Explicitly mention noon &amp; Supermall exclusivity, 60-minute delivery guarantee, and the flat 30% discount.<br><br>' +
    '<strong>Deliverables</strong><br>' +
    '• <strong>1 vertical video 9:16</strong> (Instagram Reel or TikTok, agreed platform: <strong>' + esc(I.platform || 'Instagram Reels / TikTok') + '</strong>)<br>' +
    '• Duration: Under 45 seconds (or longer if needed to properly showcase product assembly)<br>' +
    '• Stories supporting the video<br>' +
    '• Submit <strong>2 files for the video:</strong> (1) Fully Edited Video + (2) RAW unedited footage (no text, no filters)<br><br>' +
    '<strong>Submission &amp; Timeline</strong><br>' +
    'We need your draft video for review by <strong>' + sub + '</strong> at the latest, as the post will go live on <strong>' + live + '</strong>.<br>' +
    '<strong>Explicit written approval is strictly required before posting.</strong><br><br>' +
    '<strong>Payment Details</strong><br>Campaign fee: <strong>' + fee + '</strong><br><br>' +
    activePaymentHtml(l, false) +
    '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 Invoice Submission:</strong><br>Please generate your invoice through our portal below — your PDF is created and delivered to our team automatically, and you keep a copy:<br>🔗 <a href="' + portalLink + '" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">noon Invoice Portal</a></div><br>' +
    '<strong>Notes &amp; KPIs</strong><br>' + kpiBlockEn + '<br><br>' +
    '<strong>Next Steps</strong><br>Please confirm your availability and interest in participating in this campaign and your selected Cutebee miniature model.<br><br>' +
    'If you have any questions, feel free to reach out — we’d love to see your aesthetic crafting take!<br><br>' +
    'Best regards,<br><strong>' + I.sender + '</strong><br>noon Marketing Team';
}

function decOptionalBriefBlock(c, l, rtl, isBrief) {
  var briefTxt = l === 'ar' ? 'الدليل الإرشادي الشامل (Brief)' : 'Full Campaign Brief';
  var hasDualBrief = !!(c.briefUrlEn && c.briefUrlAr && c.briefUrlEn !== c.briefUrlAr);
  if (hasDualBrief) {
    var lblEn = l === 'ar' ? 'البريف بالإنجليزية (Brief EN)' : 'English Brief (EN)';
    var lblAr = l === 'ar' ? 'البريف بالعربية (Brief AR)' : 'Arabic Brief (AR)';
    var clickEn = l === 'ar' ? 'اضغط هنا لفتح البريف الإنجليزي' : 'Click Here for the English Brief';
    var clickAr = l === 'ar' ? 'اضغط هنا لفتح البريف العربي' : 'Click Here for the Arabic Brief';
    return (isBrief ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div><strong style="color:#0284c7; font-size:13px;' + (l === 'en' ? ' text-transform:uppercase;' : '') + '">📄 ' + (l === 'ar' ? 'ملف البريف الشامل (PDF)' : 'FULL CAMPAIGN BRIEF (PDF)') + '</strong><br><br>' : '') +
      '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 16px 0;"><strong>🔗 ' + briefTxt + ':</strong><br>' +
      (l === 'ar' ? 'يُرجى قراءة البريف المناسب للغتك بدقة قبل البدء بالتصوير:' : 'Please read the brief in your preferred language carefully before filming:') + '<br><br>' +
      '👉 <a href="' + c.briefUrlEn + '" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickEn + ' — ' + lblEn + '</a><br><br>' +
      '👉 <a href="' + c.briefUrlAr + '" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickAr + ' — ' + lblAr + '</a></div>' +
      (isBrief ? '' : '<br>');
  }
  var singleBriefUrl = c.briefUrl || c.briefUrlAr || c.briefUrlEn;
  if (singleBriefUrl) {
    var clickTxt = l === 'ar' ? 'اضغط هنا لفتح بريف حملة ديسمبر' : 'Click Here for the December Campaign Brief';
    return (isBrief ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div><strong style="color:#0284c7; font-size:13px;' + (l === 'en' ? ' text-transform:uppercase;' : '') + '">📄 ' + (l === 'ar' ? 'ملف البريف الشامل (PDF)' : 'FULL CAMPAIGN BRIEF (PDF)') + '</strong><br><br>' : '') +
      '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 16px 0;"><strong>🔗 ' + briefTxt + ':</strong><br>' +
      (l === 'ar' ? 'يُرجى قراءة ملف البريف الإرشادي التالي بدقة قبل البدء بالتصوير:' : 'Please read the full detailed brief carefully before filming:') + '<br>👉 <a href="' + singleBriefUrl + '" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickTxt + '</a></div>' +
      (isBrief ? '' : '<br>');
  }
  return '';
}

function buildDecEmail(c, I, phase, dis, l, STATIC) {
  var st = STATIC || {};
  var inf = I.name || (l === 'ar' ? '[الاسم]' : '[Name]');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? I.fee + ' AED' : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var rtl = l === 'ar' ? 'border-right' : 'border-left';
  var resolvedPhase = resolvePhaseForCountry(phase, I && I.country);
  var p = (resolvedPhase && resolvedPhase[l]) || {};
  var fallbackCode = (c && !c.optionalPromo) ? defaultCodeFor(I && I.country, c, I && I.phaseIx) : '';
  var displayCode = hasCustomPromoInput(I && I.code) ? String(I.code).trim() : fallbackCode;
  var hasCode = !!displayCode;
  var actionHtml = String(p.action || '').replace(/\{CODE\}/g, displayCode).replace(/\s+•\s+/g, '<br>• ');
  if (hasCode) {
    actionHtml += (l === 'ar'
      ? '<br>• الترويج لكود الخصم الخاص بالحملة (<strong>' + displayCode + '</strong>) عبر الفيديو وعلى الشاشة وفي الكابشن والستوري.'
      : '<br>• Promote campaign promo code (<strong>' + displayCode + '</strong>) in spoken audio, on-screen text, caption &amp; Stories.');
  }
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');
  var logoUrl = c.logoUrl || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';
  var guideUrl = c.guideUrl || 'https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view';
  var briefBlock = decOptionalBriefBlock(c, l, rtl, false);
  var optDiscountHtml = hasCode ? (decDiscountBox(dis, displayCode, l, st) + '<br>') : '';

  if (l === 'ar') {
    var objectivesAr = [
      'زيادة تنزيلات تطبيق نون في أسواق الخليج (ROGCC).',
      'توجيه الزيارات إلى صفحات الفئات عبر اللافتات (Banners) المخصصة داخل التطبيق.',
      'الترويج للمنتجات المحددة (SKUs) من نون في جميع تنسيقات الفيديو.'
    ];
    if (hasCode) {
      objectivesAr.push('الترويج لكود الخصم الخاص بالحملة (<strong>' + displayCode + '</strong>) عبر جميع تنسيقات المحتوى.');
    }
    var guidelinesAr = [
      '<strong>الرسائل الأساسية:</strong> التسوق مباشرة عبر تطبيق نون، تحميل التطبيق لاستكشاف العروض عبر البانر المخصص داخل التطبيق' + (hasCode ? '، واستخدام كود الخصم (<strong>' + displayCode + '</strong>).' : '.'),
      '<strong>الأسلوب والتنفيذ:</strong> فيديوهات قصيرة / ريلز سريعة الإيقاع مع خطّاف (Hook) قوي في أول 3 ثوانٍ ودمج طبيعي لنمط الحياة.',
      '<strong>يجب إظهار/ذكر التالي بوضوح:</strong><br>&nbsp;&nbsp;1. تسجيل شاشة واضح لتطبيق نون يظهر بنر المرحلة المخصصة<br>&nbsp;&nbsp;2. وضوح وتجربة المنتجات المحددة (SKUs) داخل الفيديو<br>&nbsp;&nbsp;3. دعوة واضحة للمشاهدين (تحميل التطبيق، الضغط على البانر، استكشاف الفئة' + (hasCode ? '، استخدام كود ' + displayCode : '') + ')<br>&nbsp;&nbsp;4. كتابة كلمة <strong>noon</strong> بحروف صغيرة دائماً (noon وليس NOON أو Noon)'
    ];
    var kpiBlockAr = activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', false);

    return 'مرحباً <strong>' + inf + '</strong>،<br><br>' +
      'نأمل أن تكون بخير ✨<br><br>' +
      'يسعدنا التعاون معك في <strong>' + c.nameAr + '</strong> في دول الخليج (قطر، الكويت، البحرين، وعُمان).<br><br>' +
      'تهدف هذه الحملة إلى زيادة عمليات تثبيت تطبيق نون، واستكشاف الفئات، والمشتريات في أسواق الخليج (ROGCC) عبر محتوى صانعي المحتوى خلال الفترة من 1 إلى 31 ديسمبر وفق جدول المراحل المعتمد، مع الترويج لفئات المنتجات والمنتجات المختارة (SKUs) وتوجيه الجمهور للبانرات المخصصة داخل التطبيق.<br><br>' +
      '<strong>أهداف الحملة</strong><br>' + objectivesAr.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>مرحلة الحملة المخصصة لك</strong><br>' + phaseBox(resolvedPhase, l) +
      '<div style="background-color: #f0f9ff; padding: 12px 14px; ' + rtl + ': 3px solid #38bdf8; border-radius: 6px; margin: 10px 0 16px 0; font-size: 13.5px; color: #0f172a; line-height: 1.65;">' +
      '<strong style="color: #0369a1;">🎬 متطلبات المحتوى والتفاصيل المقترحة للمرحلة:</strong><br>• ' + actionHtml +
      '</div>' +
      optDiscountHtml +
      collabAndHashtagsBox(c, I, l) +
      decBrandGuidelinesBox(c, I, l) +
      '<strong>إرشادات المحتوى والعناصر الإلزامية</strong><br>' + guidelinesAr.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>المخرجات المطلوبة (Deliverables)</strong><br>' +
      '• <strong>ريلز / فيديوهات قصيرة (Short Videos / Reels)</strong> — المنصة المتفق عليها: <strong>' + esc(I.platform || 'Instagram Reels / TikTok') + '</strong><br>' +
      '• ستوري داعمة لكل فيديو برابط مباشر للتطبيق<br>' +
      '• تسليم <strong>ملفين للفيديو:</strong> (1) الفيديو المعدل بالكامل (موسيقى، نصوص، مؤثرات) + (2) النسخة الخام (RAW) بدون نصوص أو فلاتر<br>' +
      '• تحميل الشعار الرسمي (يلتزم بقاعدة الـ 5 ثوانٍ في الثانية 3–4 ثم يختفي): <a href="' + logoUrl + '" target="_blank" style="color:#0284c7; font-weight:bold;">ملف شعارات نون الرسمية</a><br><br>' +
      '<strong>التسليم والجدول الزمني والموافقة المسبقة</strong><br>' +
      'نحتاج إلى استلام مسودة الفيديو والكابشن للمراجعة بحلول <strong>' + sub + '</strong> كحد أقصى، حيث سيتم النشر المباشر في <strong>' + live + '</strong> (ضمن نافذة المرحلة المعتمدة بين 1 و 31 ديسمبر).<br>' +
      '<strong>الموافقة الخطية المسبقة مطلوبة قبل النشر نهائياً — يُمنع النشر قبل اعتماد المسودة.</strong><br><br>' +
      '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 12px 0;"><strong>🎬 الدليل الإبداعي المرجعي (افعل ولا تفعل):</strong><br>👉 <a href="' + guideUrl + '" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 600; border-bottom: 1px solid #7dd3fc;">اضغط هنا لمشاهدة دليل التصوير الإبداعي</a></div>' +
      briefBlock +
      '<strong>تفاصيل الدفع</strong><br>قيمة الحملة: <strong>' + fee + '</strong><br><br>' +
      activePaymentHtml(l, true) +
      '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 الفاتورة المطلوبة:</strong><br>يُرجى إصدار فاتورتك عبر البورتال أدناه — سيتم توليد ملف الـ PDF وتسليمه لفريقنا تلقائياً، ويمكنك الاحتفاظ بنسخة من الفاتورة:<br>🔗 <a href="' + portalLink + '" target="_blank" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">بورتال فواتير نون (شهر ديسمبر)</a></div><br>' +
      '<strong>ملاحظات هامة ومؤشرات الأداء (KPIs)</strong><br>' + kpiBlockAr + '<br><br>' +
      '<strong>الخطوات التالية</strong><br>يُرجى تأكيد مدى توفرك وموافقتك على المشاركة في هذه الحملة.<br><br>إذا كان لديك أي استفسار، لا تتردد في التواصل معنا، متحمسون لرؤية إبداعك في حملة ديسمبر!<br><br>' +
      'مع خالص التحيات،<br><strong>' + I.sender + '</strong><br>فريق تسويق نون';
  }

  var objectivesEn = [
    'Increase noon app downloads across ROGCC markets.',
    'Drive traffic to category pages via dedicated in-app banners.',
    'Promote specific SKUs provided by noon across all video formats.'
  ];
  if (hasCode) {
    objectivesEn.push('Promote campaign promo code (<strong>' + displayCode + '</strong>) across all content formats.');
  }
  var guidelinesEn = [
    '<strong>Key Messaging:</strong> Shop directly through the noon app, download the app for exclusive offers, and explore deals through the dedicated in-app banner' + (hasCode ? ' using code (<strong>' + displayCode + '</strong>).' : '.'),
    '<strong>Style &amp; Format:</strong> Short Videos / Reels — fast-paced, trend-driven, strong 3-second hook with authentic lifestyle integration over hard selling.',
    '<strong>Must clearly show/mention:</strong><br>&nbsp;&nbsp;1. Native screen recording of the noon app &amp; the dedicated phase banner<br>&nbsp;&nbsp;2. Clear visibility and demonstration of assigned SKUs<br>&nbsp;&nbsp;3. Clear CTA (Download the noon app, click the banner, explore the category' + (hasCode ? ', use code ' + displayCode : '') + ')<br>&nbsp;&nbsp;4. Always spell <strong>"noon"</strong> strictly in lowercase everywhere'
  ];
  var kpiBlockEn = activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', false);

  return 'Hi <strong>' + inf + '</strong>,<br><br>' +
    'We hope you’re doing well ✨<br><br>' +
    'We’re excited to collaborate with you on the <strong>' + c.nameEn + '</strong> across Qatar, Kuwait, Bahrain, and Oman (ROGCC).<br><br>' +
    'This campaign aims to drive noon app installs, category exploration, and purchases across ROGCC markets between December 1 and December 31 according to the phased schedule. You will feature specific product categories and assigned SKUs while directing audiences to dedicated in-app banners.<br><br>' +
    '<strong>Campaign Objectives</strong><br>' + objectivesEn.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
    '<strong>Assigned Campaign Phase</strong><br>' + phaseBox(resolvedPhase, l) +
    '<div style="background-color: #f0f9ff; padding: 12px 14px; ' + rtl + ': 3px solid #38bdf8; border-radius: 6px; margin: 10px 0 16px 0; font-size: 13.5px; color: #0f172a; line-height: 1.65;">' +
    '<strong style="color: #0369a1;">🎬 Phase Content Requirements &amp; Creative Focus:</strong><br>• ' + actionHtml +
    '</div>' +
    optDiscountHtml +
    collabAndHashtagsBox(c, I, l) +
    decBrandGuidelinesBox(c, I, l) +
    '<strong>Content Guidelines &amp; Mandatory Elements</strong><br>' + guidelinesEn.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
    '<strong>Deliverables</strong><br>' +
    '• <strong>Short Videos / Reels</strong> (Primary Format — Agreed Platform: <strong>' + esc(I.platform || 'Instagram Reels / TikTok') + '</strong>)<br>' +
    '• Companion Stories supporting each Reel<br>' +
    '• Submit <strong>2 files for the video:</strong> (1) Fully Edited Video (music, text, effects) + (2) RAW Footage (unedited, no filters, no text)<br>' +
    '• Official noon Logo (5-second rule at 00:03–00:04 then hide): <a href="' + logoUrl + '" target="_blank" style="color:#0284c7; font-weight:bold;">Download Official noon Logos</a><br><br>' +
    '<strong>Submission, Timeline &amp; Pre-Approval</strong><br>' +
    'We need your draft video and caption for review by <strong>' + sub + '</strong> at the latest, with scheduled Go Live on <strong>' + live + '</strong> (strictly within your assigned December 1 – 31 phase window).<br>' +
    '<strong>Explicit written approval is strictly required before posting.</strong><br><br>' +
    '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 12px 0;"><strong>🎬 Creative Reference Guide (Do\'s &amp; Don\'ts):</strong><br>👉 <a href="' + guideUrl + '" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 600; border-bottom: 1px solid #7dd3fc;">Click Here to Watch the Creative Guide</a></div>' +
    briefBlock +
    '<strong>Payment Details</strong><br>Campaign fee: <strong>' + fee + '</strong><br><br>' +
    activePaymentHtml(l, true) +
    '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 Invoice Submission:</strong><br>Please generate your invoice through our portal below — your PDF is created and delivered to our team automatically, and you keep a copy:<br>🔗 <a href="' + portalLink + '" target="_blank" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">noon Invoice Portal (December)</a></div><br>' +
    '<strong>Notes &amp; KPIs</strong><br>' + kpiBlockEn + '<br><br>' +
    '<strong>Next Steps</strong><br>Please confirm your availability and interest in participating in this campaign.<br><br>If you have any questions, feel free to reach out — we\'d love to see your creative take on the December campaign!<br><br>Best regards,<br><strong>' + I.sender + '</strong><br>noon Marketing Team';
}

function buildEmail(c, I, phase, dis, l, STATIC) {
  phase = resolvePhaseForCountry(phase, I && I.country);
  if (c && c.brandProfile === 'dubai_mall') {
    return buildDubaiMallEmail(c, I, phase, dis, l, STATIC);
  }
  if (c && c.brandProfile === 'cutebee') {
    return buildCutebeeEmail(c, I, phase, dis, l, STATIC);
  }
  if (c && (c.brandProfile === 'noon_jan2027' || c.id === 'jan2027')) {
    return buildJan2027Email(c, I, phase, dis, l, STATIC);
  }
  if (c && (c.brandProfile === 'noon_dec' || c.id === 'dec2026')) {
    return buildDecEmail(c, I, phase, dis, l, STATIC);
  }
  var inf = I.name || (l === 'ar' ? '[الاسم]' : '[Name]');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? I.fee + ' AED' : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var briefTxt = l === 'ar' ? 'الدليل الإرشادي الشامل (Brief)' : 'Full Campaign Brief';
  var clickTxt = l === 'ar' ? 'اضغط هنا لفتح بريف حملة ' + c.monthAr : 'Click Here for the ' + c.monthEn + ' Campaign Brief';
  var rtl = l === 'ar' ? 'border-right' : 'border-left';

  var hasDualBrief = !!(c.briefUrlEn && c.briefUrlAr && c.briefUrlEn !== c.briefUrlAr);
  var briefBlock;
  if (hasDualBrief) {
    var lblEn = l === 'ar' ? 'البريف بالإنجليزية (Brief EN)' : 'English Brief (EN)';
    var lblAr = l === 'ar' ? 'البريف بالعربية (Brief AR)' : 'Arabic Brief (AR)';
    var clickEn = l === 'ar' ? 'اضغط هنا لفتح البريف الإنجليزي' : 'Click Here for the English Brief';
    var clickAr = l === 'ar' ? 'اضغط هنا لفتح البريف العربي' : 'Click Here for the Arabic Brief';
    briefBlock = '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 16px 0;"><strong>🔗 ' + briefTxt + ':</strong><br>' +
      (l === 'ar' ? 'يُرجى قراءة البريف المناسب للغتك بدقة قبل البدء بالتصوير لمعرفة كافة التفاصيل والرسائل المطلوبة:' : 'Please read the brief in your preferred language carefully before filming to understand all guidelines and messaging:') + '<br><br>' +
      '👉 <a href="' + c.briefUrlEn + '" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickEn + ' — ' + lblEn + '</a><br><br>' +
      '👉 <a href="' + c.briefUrlAr + '" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickAr + ' — ' + lblAr + '</a></div>';
  } else {
    var singleBriefUrl = c.briefUrl || c.briefUrlAr || c.briefUrlEn;
    briefBlock = singleBriefUrl
      ? '<div style="background-color: #f8fafc; padding: 12px; ' + rtl + ': 3px solid #64748b; border-radius: 6px; margin: 16px 0;"><strong>🔗 ' + briefTxt + ':</strong><br>' +
        (l === 'ar' ? 'يُرجى قراءة ملف البريف الإرشادي التالي بدقة قبل البدء بالتصوير لمعرفة كافة التفاصيل والرسائل المطلوبة:' : 'Please read the full detailed brief carefully before filming to understand all guidelines and messaging:') + '<br>👉 <a href="' + singleBriefUrl + '" style="color: #0284c7; text-decoration: none; font-weight: 500; border-bottom: 1px solid #7dd3fc;">' + clickTxt + '</a></div>'
      : '';
  }

  var showPromo = !(c && c.optionalPromo && !hasCustomPromoInput(I && I.code) && !defaultCodeFor(I.country, c, I.phaseIx));
  var briefHtml = briefBlock ? (briefBlock + '<br>') : '';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');

  var isArch = isLegacyArchivedCampaign(c);
  var genPayAr = isArch ? 'سيتم تحويل المبلغ إلى حسابك البنكي خلال 30 يومًا من انتهاء الحملة.<br><br>' : activePaymentHtml('ar', false);
  var genPayEn = isArch ? 'The payment will be transferred to your bank account within 30 days after the campaign ends.<br><br>' : activePaymentHtml('en', false);
  var genKpiAr = isArch
    ? '• <strong>الهدف (KPI):</strong> {KPI}<br>• في حال عدم تحقيق الهدف، قد يحتاج الفيديو إلى التمويل (Boost) أو إعادة النشر.<br>• يجب أن يظل المحتوى متاحاً لمدة عام واحد على الأقل.<br>• تحتفظ نون بالحق في استخدام المحتوى عبر منصاتها التسويقية / الإعلانية.'
    : STATIC.kpiAr;
  var genKpiEn = isArch
    ? '• <strong>KPI:</strong> {KPI}<br>• If the target is not met, the video may need boosting or reposting.<br>• The content must remain live for at least one year.<br>• noon reserves the right to use the content across its marketing/ advertising platforms.'
    : STATIC.kpiEn;

  var o;
  if (l === 'ar') {
    o = '<strong>أهداف الحملة</strong><br>' + STATIC.objectivesAr.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>مرحلة الحملة المخصصة لك</strong><br>' + phaseBox(phase, l) + '<br>' +
      (showPromo ? discountBox(dis, I.code, l, phase, STATIC) + '<br>' : '') +
      collabAndHashtagsBox(c, I, l) +
      spotTheBagBox(c, I, l) +
      brandGuidelinesBox(c, I, l) +
      '<strong>إرشادات المحتوى والعناصر الإلزامية</strong><br>' + STATIC.guidelinesAr.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>المخرجات المطلوبة (Deliverables)</strong><br>• ريلز / فيديوهات قصيرة (التنسيق الأساسي)<br>• ستوري داعمة لكل فيديو<br><br>' +
      '<strong>التسليم والجدول الزمني</strong><br>نحتاج إلى استلام الفيديو بحلول <strong>' + sub + '</strong> كحد أقصى، حيث سيتم النشر في <strong>' + live + '</strong>.<br>الموافقة النهائية مطلوبة قبل النشر.<br><br>' +
      briefHtml +
      '<strong>تفاصيل الدفع</strong><br>قيمة الحملة: <strong>' + fee + '</strong><br><br>' + genPayAr +
      '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 الفاتورة المطلوبة:</strong><br>يُرجى إصدار فاتورتك عبر البورتال أدناه — سيتم توليد ملف الـ PDF وتسليمه لفريقنا تلقائياً، ويمكنك الاحتفاظ بنسخة من الفاتورة:<br>🔗 <a href="' + portalLink + '" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">بورتال فواتير نون</a></div><br>' +
      '<strong>ملاحظات هامة ومؤشرات الأداء (KPIs)</strong><br>' + genKpiAr.replace('{KPI}', kpiText(I.kpi, l)) + '<br><br>' +
      '<strong>الخطوات التالية</strong><br>يُرجى تأكيد مدى توفرك واهتمامك بالمشاركة في هذه الحملة.<br><br>إذا كان لديك أي أسئلة، لا تتردد في التواصل معنا، نحن متحمسون لرؤية إبداعك في هذه الحملة.<br><br>مع خالص التحيات،<br><strong>' + I.sender + '</strong><br>فريق تسويق نون';
  } else {
    o = '<strong>Campaign Objectives</strong><br>' + STATIC.objectivesEn.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>Assigned Campaign Phase</strong><br>' + phaseBox(phase, l) + '<br>' +
      (showPromo ? discountBox(dis, I.code, l, phase, STATIC) + '<br>' : '') +
      collabAndHashtagsBox(c, I, l) +
      spotTheBagBox(c, I, l) +
      brandGuidelinesBox(c, I, l) +
      '<strong>Content Guidelines & Mandatory Elements</strong><br>' + STATIC.guidelinesEn.map(function (b) { return '• ' + b; }).join('<br>') + '<br><br>' +
      '<strong>Deliverables</strong><br>• Reels / Short Videos (Primary Format)<br>• Stories supporting each video<br><br>' +
      '<strong>Submission & Timeline</strong><br>We need the video by <strong>' + sub + '</strong> at the latest, as the post will go live on <strong>' + live + '</strong>.<br>Final approval is required before posting.<br><br>' +
      briefHtml +
      '<strong>Payment Details</strong><br>Campaign fee: <strong>' + fee + '</strong><br><br>' + genPayEn +
      '<div style="background-color: #f0fdf4; padding: 12px; ' + rtl + ': 3px solid #22c55e; border-radius: 6px; margin: 16px 0;"><strong>🧾 Invoice Submission:</strong><br>Please generate your invoice through our portal below — your PDF is created and delivered to our team automatically, and you keep a copy:<br>🔗 <a href="' + portalLink + '" style="color: #166534; text-decoration: none; font-weight: bold; border-bottom: 1px solid #86efac;">noon Invoice Portal</a></div><br>' +
      '<strong>Notes & KPIs</strong><br>' + genKpiEn.replace('{KPI}', kpiText(I.kpi, l)) + '<br><br>' +
      '<strong>Next Steps</strong><br>Please confirm your availability and interest in participating in this campaign.<br><br>If you have any questions, feel free to reach out, we\'d love to see your creative take on this campaign.<br><br>Best regards,<br><strong>' + I.sender + '</strong><br>noon Marketing Team';
  }

  var intro;
  if (l === 'ar') {
    intro = 'مرحباً <strong>' + inf + '</strong>،<br><br>نأمل أن تكون بخير ✨<br><br>يسعدنا التعاون معك في ' + c.nameAr + ' في دول الخليج (قطر، البحرين، عُمان، والكويت).<br><br>تهدف هذه الحملة إلى زيادة عمليات تثبيت تطبيق نون، واستكشاف الفئات، والمشتريات من خلال صانعي المحتوى. ستقوم بالترويج لفئات منتجات محددة بناءً على فترة الحملة المجدولة لك، وتوجيه الزيارات عبر لافتات (Banners) مخصصة داخل التطبيق.<br><br>';
  } else {
    intro = 'Hi <strong>' + inf + '</strong>,<br><br>We hope you’re doing well ✨<br><br>We’re excited to collaborate with you on the ' + c.nameEn + ' across Qatar, Bahrain, Oman, and Kuwait.<br><br>This campaign aims to drive noon app installs, category exploration, and purchases across GCC markets through influencer-generated content. You will promote specific product categories based on scheduled campaign periods, driving traffic via dedicated in-app banners.<br><br>';
  }
  return intro + o;
}

function buildDubaiMallBrief(c, I, phase, dis, l, STATIC) {
  var st = STATIC || {};
  var p = (phase && phase[l]) || {};
  var hasCode = hasCustomPromoInput(I && I.code);
  var displayCode = hasCode ? String(I.code).trim() : '';
  var actionText = (p.action || '').replace(/\{CODE\}/g, displayCode);
  var offerText = ((dis && dis[l]) ? dis[l] : '').replace(/\{CODE\}/g, displayCode);
  var angles = p.msg || '';
  var bullets = function (s) { return String(s || '').replace(/\s+•\s+/g, '<br>• '); };
  var list = function (arr) { return (arr || []).map(function (b) { return '<li style="margin-bottom:4px;">' + b + '</li>'; }).join(''); };
  var rule = l === 'ar' ? 'border-right' : 'border-left';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');
  var singleBriefUrl = c.briefUrl || (l === 'ar' ? (c.briefUrlAr || c.briefUrlEn) : (c.briefUrlEn || c.briefUrlAr));
  var feeDisplay = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);

  var optPromoSection = '';
  if (hasCode) {
    if (l === 'ar') {
      optPromoSection = '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
        '<strong style="color:#0284c7; font-size:13px;">🏆 كود الخصم (اختياري للحملة)</strong><br><br>' +
        '<div style="background-color:#fff7ed; padding:12px; ' + rule + ':3px solid #fb923c; border-radius:6px; margin-bottom:12px;">' +
        '<div style="font-size:14px; color:#c2410c; margin-bottom:4px; font-weight:bold;">كود الخصم الترويجي</div>' +
        '<div style="font-size:20px; font-weight:bold; color:#ea580c; letter-spacing:2px; margin-bottom:8px; display:inline-block; background-color:#ffedd5; padding:3px 12px; border-radius:4px; border:1px solid #fdba74;">' + displayCode + '</div>' +
        '<div style="color:#9a3412; font-size:14px;"><strong>تفاصيل الكود:</strong><br>' + (offerText || ('استخدم كود <strong>' + displayCode + '</strong> داخل تطبيق دبي مول أونلاين.')) + '</div>' +
        '</div>' +
        '<div style="color:#3f3f46; margin-top:8px; font-size:13px;"><em>يُذكر كود الخصم (' + displayCode + ') بشكل طبيعي وعفوي داخل الفيديو وعلى الشاشة وفي الوصف.</em></div>';
    } else {
      optPromoSection = '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
        '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🏆 CAMPAIGN PROMO CODE (OPTIONAL ADD-ON)</strong><br><br>' +
        '<div style="background-color:#fff7ed; padding:12px; ' + rule + ':3px solid #fb923c; border-radius:6px; margin-bottom:12px;">' +
        '<div style="font-size:14px; color:#c2410c; margin-bottom:4px; font-weight:bold; text-transform:uppercase;">Promo Code</div>' +
        '<div style="font-size:20px; font-weight:bold; color:#ea580c; letter-spacing:2px; margin-bottom:8px; display:inline-block; background-color:#ffedd5; padding:3px 12px; border-radius:4px; border:1px solid #fdba74;">' + displayCode + '</div>' +
        '<div style="color:#9a3412; font-size:14px;"><strong>Code Details:</strong><br>' + (offerText || ('Use promo code <strong>' + displayCode + '</strong> on the Dubai Mall Online application.')) + '</div>' +
        '</div>' +
        '<div style="color:#3f3f46; margin-top:8px; font-size:13px;"><em>Naturally integrate promo code (' + displayCode + ') within your storytelling, on-screen text, and caption.</em></div>';
    }
  }

  var guideSection = '';
  if (c.guideUrl) {
    guideSection = l === 'ar'
      ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div><strong style="color:#0284c7; font-size:13px;">🎬 شاهد قبل التصوير</strong><br><br><div style="color:#3f3f46; font-size:13px;">للاطلاع على الدليل الإرشادي للمحتوى:<br>👉 <a href="' + c.guideUrl + '" target="_blank">اضغط هنا لمشاهدة الدليل الإبداعي</a></div>'
      : '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div><strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎬 CREATIVE REFERENCE GUIDE</strong><br><br><div style="color:#3f3f46; font-size:13px;">Review our creative best practices reference before filming:<br>👉 <a href="' + c.guideUrl + '" target="_blank">Click Here to Watch the Creative Guide</a></div>';
  }

  var briefPdfSection = '';
  if (singleBriefUrl) {
    briefPdfSection = l === 'ar'
      ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div><strong style="color:#0284c7; font-size:13px;">📄 ملف البريف الشامل (PDF)</strong><br><br><div style="color:#3f3f46; font-size:13px;">للاطلاع على البريف وموجز الحملة الرسمي بالكامل:<br>👉 <a href="' + singleBriefUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; font-weight:bold; border-bottom:1px solid #7dd3fc;">اضغط هنا لفتح ملف البريف</a></div>'
      : '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div><strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📄 FULL CAMPAIGN BRIEF (PDF)</strong><br><br><div style="color:#3f3f46; font-size:13px;">Review the official campaign document:<br>👉 <a href="' + singleBriefUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; font-weight:bold; border-bottom:1px solid #7dd3fc;">Click Here to Open Campaign Brief</a></div>';
  }

  var typoAr = st.typographyAr || 'نص جريء متعدد الطبقات للريلز ثنائية اللغة (عربي/إنجليزي) بألوان دافئة وتباين قوي.<br><br><strong style="color:#000">الخطوط الموصى بها:</strong><br>• <strong>إنجليزي:</strong> Cairo, Elegant, Rubik.<br>• <strong>عربي:</strong> BLK القاهرة, BLK الإسكندرية, BLK تجول.';
  var typoEn = st.typographyEn || 'A bold, layered text style for bilingual reels (English and Arabic) with warm tones and strong typographic contrast is required.<br><br><strong style="color:#000">Recommended Font Pairings:</strong><br>• <strong>English:</strong> Cairo, Elegant, or Rubik.<br>• <strong>Arabic:</strong> BLK القاهرة, BLK الإسكندرية, or BLK تجول.';
  var approvalListAr = st.approvalAr || [
    '<strong>لا تنشر</strong> قبل الموافقة على مسودتك.',
    'كل المحتوى (فيديو + كابشن) لازم يتشارك قبل النشر.',
    'النشر مسموح فقط بعد <strong>موافقة خطية صريحة</strong> من مسؤول التواصل.'
  ];
  var approvalListEn = st.approvalEn || [
    '<strong>Do NOT post</strong> until your draft is approved.',
    'All content (video + caption) must be shared before posting.',
    'Posting allowed ONLY after <strong>explicit written approval</strong> from your contact.'
  ];

  if (l === 'ar') {
    var logoLineAr = c.logoUrl
      ? '<li style="margin-bottom:4px;"><strong>اللوجو (قاعدة الـ 5 ثوانٍ):</strong> استخدم الشعار الرسمي فقط. <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">يظهر في الثانية 3 أو 4 (00:03 - 00:04) لمدة 5 ثوانٍ فقط ثم يختفي</strong> (ممنوع في أول ثانيتين). التحميل: <a href="' + c.logoUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; border-bottom:1px solid #7dd3fc;">ملف اللوجو</a></li>'
      : '<li style="margin-bottom:4px;"><strong>اللوجو (قاعدة الـ 5 ثوانٍ):</strong> <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">يظهر الشعار الرسمي في الثانية 3 أو 4 (00:03 - 00:04) لمدة 5 ثوانٍ فقط ثم يختفي</strong> (ممنوع تماماً في 00:00 - 00:02 وممنوع إبقاؤه طوال الفيديو).</li>';

    return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameAr + '</div>' +
      '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px;">بريف المؤثر — حملة الإمارات (UAE Only)</div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎯 نظرة عامة على الحملة وأفكار التصوير</strong><br><br>' +
      '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">المسار الإبداعي: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">التركيز الأساسي:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">أفكار القصة المقترحة (Storyboards):</strong><div style="color:#000; margin-top:4px; line-height:1.65;">• ' + bullets(actionText) + '</div></div>' +
      optPromoSection +
      brandGuidelinesBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎨 التوجيه الإبداعي وأسلوب السرد القصصي</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' +
      '<li style="margin-bottom:4px;"><strong>الهدف الرئيسي:</strong> تعزيز الوعي وتحقيق تحويلات فورية لتطبيق <strong>Dubai Mall Online</strong> داخل الإمارات.</li>' +
      '<li style="margin-bottom:4px;"><strong>الأسلوب والنبرة:</strong> عفوي، واقعي، قريب من الجمهور، وسلس كجزء طبيعي من يومك بدون طابع إعلاني مصطنع.</li>' +
      '<li style="margin-bottom:4px;"><strong>السرد القصصي أولاً:</strong> اجعل التطبيق جزءاً من تجربتك ولا تحوّل الفيديو إلى شرح تعليمي جامد (Tutorial).</li>' +
      '<li style="margin-bottom:4px;"><strong>زوايا مقترحة للمحتوى:</strong> ' + angles + '</li>' +
      '<li style="margin-bottom:4px;"><strong>الانتقالات والتنفيذ:</strong> تجنب القطعات الجامدة بين المول والمنزل (No Stiff Transitions) واحرص على جودة صوت وإضاءة ممتازة.</li>' +
      '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🔤 الخطوط والترجمة</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">' + typoAr + '</div>' +
      guideSection +
      briefPdfSection +
      collabAndHashtagsBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">⏳ عملية المراجعة والموافقة</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + list(approvalListAr) + '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📦 المخرجات الإلزامية (Deliverables)</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">• <strong>1 فيديو إنستغرام ريلز أو تيك توك (1 Instagram Reel or TikTok Video)</strong><br>• ستوري داعمة إذا لزم الأمر<br><br><strong style="color:#000; font-size:13px;">يُسلم ملفان للفيديو:</strong><br><ol style="margin-top:4px; padding-right:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>فيديو معدل بالكامل</strong> (موسيقى، نصوص، مؤثرات)</li><li style="margin-bottom:4px;"><strong>فيديو خام (RAW)</strong> (بدون فلاتر، بدون نصوص)</li></ol></div>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📱 المنصة وتفاصيل النشر</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' +
      '<li style="margin-bottom:4px;"><strong>المنصة المتفق عليها:</strong> ' + esc(I.platform || 'Instagram Reels / TikTok') + '</li>' +
      '<li style="margin-bottom:4px;"><strong>TikTok:</strong> إن كانت من منصاتك، أرسل الـ Spark Code فوراً بعد النشر.</li>' +
      logoLineAr +
      '<li><strong>تاج المتاجر والكابشن:</strong> يُمنع تماماً ذكر أو منشن أي براندات أو محلات أخرى داخل دبي مول؛ تُعتمد صيغة الكابشن النهائي بعد الموافقة على المسودة.</li>' +
      '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📈 مؤشرات الأداء والجدول والدفع (KPIs &amp; Payment)</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
      '• <strong>موعد تسليم المسودة:</strong> ' + sub + ' | <strong>موعد النشر:</strong> ' + live + '<br>' +
      activePaymentBriefInline(feeDisplay, portalLink, 'بورتال الفواتير', l, false) +
      activeKpiTermsBlock(I.kpi, l, 'The brand / campaign team', 'فريق الحملة والعلامة التجارية', false) +
      '</div>';
  }

  var logoLineEn = c.logoUrl
    ? '<li style="margin-bottom:4px;"><strong>Logo (5s Rule):</strong> Use official logo only. <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">Appear at 00:03–00:04 for ONLY 5 seconds then disappear</strong> (zero logo in 00:00–00:02). Download: <a href="' + c.logoUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; border-bottom:1px solid #7dd3fc;">Logo Assets</a></li>'
    : '<li style="margin-bottom:4px;"><strong>Logo (5s Rule):</strong> <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">Show official logo specifically at 00:03–00:04 for ONLY 5 seconds then disappear</strong> (strictly NO logo in 00:00–00:02 or throughout the whole video).</li>';

  return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameEn + '</div>' +
    '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px; text-transform:uppercase; letter-spacing:1px;">Influencer Brief — UAE Only</div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎯 CAMPAIGN OVERVIEW &amp; STORYBOARD CONCEPTS</strong><br><br>' +
    '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">Creative Track: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">Creative Scope:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">Storyboard Concepts &amp; Execution:</strong><div style="color:#000; margin-top:4px; line-height:1.65;">• ' + bullets(actionText) + '</div></div>' +
    optPromoSection +
    brandGuidelinesBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎨 CREATIVE DIRECTION &amp; STORYTELLING FOCUS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' +
    '<li style="margin-bottom:4px;"><strong>Core Objective:</strong> Drive awareness and generate immediate conversions for the new <strong>Dubai Mall Online Application</strong> in the UAE.</li>' +
    '<li style="margin-bottom:4px;"><strong>Vibe &amp; Tone:</strong> Authentic, highly organic, relatable, and seamless — content should feel like a natural part of your day rather than a heavily produced ad.</li>' +
    '<li style="margin-bottom:4px;"><strong>Storytelling First:</strong> Let the app enhance the experience naturally without turning the Reel/TikTok into a rigid step-by-step tutorial.</li>' +
    '<li style="margin-bottom:4px;"><strong>Suggested Angles:</strong> ' + angles + '</li>' +
    '<li style="margin-bottom:4px;"><strong>Quality &amp; Flow:</strong> Strong opening hook (first 2–3s), good lighting, clear audio, and no stiff transitions between mall and home.</li>' +
    '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🔤 TYPOGRAPHY &amp; SUBTITLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">' + typoEn + '</div>' +
    guideSection +
    briefPdfSection +
    collabAndHashtagsBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">⏳ REVIEW &amp; APPROVAL PROCESS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + list(approvalListEn) + '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📦 MANDATORY DELIVERABLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">• <strong>1 Instagram Reel or TikTok Video</strong> (Primary Organic Format)<br>• Supporting Story if applicable<br><br><strong style="color:#000; font-size:13px;">Submit 2 files for the video:</strong><br><ol style="margin-top:4px; padding-left:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>Fully Edited Video</strong> (with music, text, effects)</li><li style="margin-bottom:4px;"><strong>RAW Footage</strong> (no filters, no text, unedited)</li></ol></div>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📱 PLATFORM &amp; POSTING DETAILS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' +
    '<li style="margin-bottom:4px;"><strong>Agreed Platform(s):</strong> ' + esc(I.platform || 'Instagram Reels / TikTok') + '</li>' +
    '<li style="margin-bottom:4px;"><strong>TikTok:</strong> If applicable, share Spark Code immediately after posting.</li>' +
    logoLineEn +
    '<li><strong>Store Tags &amp; Captions:</strong> Strictly NO mentions, tags, or names of other brands or mall tenants; final caption details confirmed upon draft approval.</li>' +
    '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📈 KPIs, TIMELINE &amp; PAYMENT</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
    '• <strong>Draft Submission:</strong> ' + sub + ' | <strong>Go Live:</strong> ' + live + '<br>' +
    activePaymentBriefInline(feeDisplay, portalLink, 'Invoice Portal', l, false) +
    activeKpiTermsBlock(I.kpi, l, 'The brand / campaign team', 'فريق الحملة والعلامة التجارية', false) +
    '</div>';
}

function buildCutebeeBrief(c, I, phase, dis, l, STATIC) {
  var p = (phase && phase[l]) || {};
  var effectiveCode = (I && I.code && I.code.trim() && I.code.trim() !== '{CODE}' && I.code.indexOf('ضع الكود') === -1)
    ? I.code.trim()
    : ((phase && phase.promoCode) || c.promoCode || 'CUTEBEE30');
  var actionText = p.action || '';
  var angles = p.msg || '';
  var bullets = function (s) { return String(s || '').replace(/\s+•\s+/g, '<br>• '); };
  var rule = l === 'ar' ? 'border-right' : 'border-left';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + '?camp=cutebee';
  var feeDisplay = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);

  var typoAr = 'نص جريء متعدد الطبقات للريلز ثنائية اللغة (عربي/إنجليزي) بألوان دافئة وتباين قوي.<br><br><strong style="color:#000">الخطوط الموصى بها:</strong><br>• <strong>إنجليزي:</strong> Cairo, Elegant, Rubik.<br>• <strong>عربي:</strong> BLK القاهرة, BLK الإسكندرية, BLK تجول.';
  var typoEn = 'A bold, layered text style for bilingual reels (English and Arabic) with warm tones and strong typographic contrast is required.<br><br><strong style="color:#000">Recommended Font Pairings:</strong><br>• <strong>English:</strong> Cairo, Elegant, or Rubik.<br>• <strong>Arabic:</strong> BLK القاهرة, BLK الإسكندرية, or BLK تجول.';

  var approvalListAr = [
    '<strong>لا تنشر</strong> قبل اعتماد مسودتك خطياً.',
    'كل المحتوى (فيديو + كابشن) لازم يتشارك للمراجعة قبل النشر.',
    'النشر مسموح فقط بعد <strong>موافقة صريحة</strong> من مسؤول التواصل.'
  ];
  var approvalListEn = [
    '<strong>Do NOT post</strong> until your draft is approved.',
    'All content (video + caption) must be shared before posting.',
    'Posting allowed ONLY after <strong>explicit written approval</strong> from your contact.'
  ];

  if (l === 'ar') {
    return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameAr + '</div>' +
      '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px;">بريف المؤثر المعتمد — حملة الإمارات (UAE Only) 🇦🇪</div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎯 نظرة عامة على الحملة والمسار الإبداعي</strong><br><br>' +
      '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">المسار الإبداعي: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">التركيز الأساسي:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">أفكار القصة المقترحة (Storyboards):</strong><div style="color:#000; margin-top:4px; line-height:1.65;">• ' + bullets(actionText) + '</div></div>' +
      cutebeeDiscountBox(dis, effectiveCode, l) +
      cutebeeBrandGuidelinesBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎨 التوجيه الإبداعي وأسلوب المحتوى</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' +
      '<li style="margin-bottom:4px;"><strong>الهدف الرئيسي:</strong> تحقيق مبيعات ووعي فوري لمجسمات كيوت بي المصغرة الحصرية على نون ونون سوبر مول في الإمارات.</li>' +
      '<li style="margin-bottom:4px;"><strong>الأسلوب والنبرة:</strong> هادئ، جمالي، عفوي، ومريح للأعصاب مع التركيز على أصوات ASMR الطبيعية أثناء التركيب.</li>' +
      '<li style="margin-bottom:4px;"><strong>هواية بعيداً عن الشاشات:</strong> إبراز التجربة كوقت مستقطع ممتع (Me-Time) وهواية يدوية راقية.</li>' +
      '<li style="margin-bottom:4px;"><strong>زوايا مقترحة:</strong> ' + angles + '</li>' +
      '<li style="margin-bottom:4px;"><strong>حصرية نون وسرعة التوصيل:</strong> التأكيد على حصرية نون وضمان التوصيل خلال 60 دقيقة في الإمارات.</li>' +
      '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🔤 الخطوط وتنسيق النصوص</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">' + typoAr + '</div>' +
      cutebeeCollabBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">⏳ عملية المراجعة والموافقة</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + approvalListAr.map(function(b){ return '<li style="margin-bottom:4px;">' + b + '</li>'; }).join('') + '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📦 المخرجات الإلزامية (Deliverables)</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">• <strong>1 فيديو إنستغرام ريلز أو تيك توك</strong> (أقل من 45 ثانية أو أطول إن لزم لاستعراض التركيب)<br>• ستوري داعمة لكل فيديو<br><br><strong style="color:#000; font-size:13px;">يُسلم ملفان للفيديو:</strong><br><ol style="margin-top:4px; padding-right:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>فيديو معدل بالكامل</strong> (موسيقى، نصوص، مؤثرات، أصوات ASMR)</li><li style="margin-bottom:4px;"><strong>فيديو خام (RAW)</strong> (بدون فلاتر، بدون نصوص)</li></ol></div>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📱 المنصة وتفاصيل النشر</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' +
      '<li style="margin-bottom:4px;"><strong>المنصة المتفق عليها:</strong> ' + esc(I.platform || 'Instagram Reels / TikTok') + '</li>' +
      '<li style="margin-bottom:4px;"><strong>قاعدة لوجو نون (5 ثوانٍ فقط):</strong> يظهر لوجو نون في الثانية 3 أو 4 ولمدة <strong>5 ثوانٍ فقط ثم يختفي</strong> (ممنوع في أول ثانيتين أو طوال الفيديو).</li>' +
      '<li style="margin-bottom:4px;"><strong>اسم نون:</strong> كتابة كلمة <strong>noon</strong> بحروف صغيرة دائماً.</li>' +
      '<li><strong>التاج والكابشن:</strong> الإشارة لـ @noon، دعوة كولاب مع @noon و @noon_uae، مع ذكر كود الخصم وخصم 30% والتوصيل بـ 60 دقيقة.</li>' +
      '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📈 مؤشرات الأداء والجدول والدفع (KPIs &amp; Payment)</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
      '• <strong>موعد تسليم المسودة:</strong> ' + sub + ' | <strong>موعد النشر المباشر:</strong> ' + live + '<br>' +
      activePaymentBriefInline(feeDisplay, portalLink, 'بورتال الفواتير', l, false) +
      activeKpiTermsBlock(I.kpi, l, 'noon & Cutebee management', 'فريق نون والعلامة التجارية', false) +
      '</div>';
  }

  return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameEn + '</div>' +
    '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px; text-transform:uppercase; letter-spacing:1px;">Influencer Campaign Brief — UAE Only 🇦🇪</div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎯 CAMPAIGN OVERVIEW &amp; CREATIVE TRACK</strong><br><br>' +
    '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">Creative Track: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">Creative Scope:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">Storyboard Execution:</strong><div style="color:#000; margin-top:4px; line-height:1.65;">• ' + bullets(actionText) + '</div></div>' +
    cutebeeDiscountBox(dis, effectiveCode, l) +
    cutebeeBrandGuidelinesBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎨 CREATIVE DIRECTION &amp; CONTENT VIBE</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' +
    '<li style="margin-bottom:4px;"><strong>Core Objective:</strong> Drive awareness and rapid sales for Cutebee DIY miniature houses &amp; book nooks on noon &amp; noon Supermall in the UAE.</li>' +
    '<li style="margin-bottom:4px;"><strong>Vibe &amp; Tone:</strong> Aesthetic, calming, hands-on, and authentic — emphasizing natural ASMR crafting sounds and intricate craftsmanship.</li>' +
    '<li style="margin-bottom:4px;"><strong>Screen-Free Me-Time:</strong> Position the kit as a relaxing, therapeutic hobby and beautiful home décor addition.</li>' +
    '<li style="margin-bottom:4px;"><strong>Suggested Angles:</strong> ' + angles + '</li>' +
    '<li style="margin-bottom:4px;"><strong>noon Exclusivity:</strong> Clearly state 60-minute quick delivery on noon Supermall and flat 30% discount on noon.</li>' +
    '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🔤 TYPOGRAPHY &amp; SUBTITLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">' + typoEn + '</div>' +
    cutebeeCollabBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">⏳ REVIEW &amp; APPROVAL PROCESS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + approvalListEn.map(function(b){ return '<li style="margin-bottom:4px;">' + b + '</li>'; }).join('') + '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📦 MANDATORY DELIVERABLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">• <strong>1 Instagram Reel or TikTok Video</strong> (Under 45s or longer if needed to showcase assembly)<br>• Supporting Stories<br><br><strong style="color:#000; font-size:13px;">Submit 2 files for the video:</strong><br><ol style="margin-top:4px; padding-left:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>Fully Edited Video</strong> (with music, text, ASMR effects)</li><li style="margin-bottom:4px;"><strong>RAW Footage</strong> (no filters, no text, unedited)</li></ol></div>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📱 PLATFORM &amp; POSTING DETAILS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' +
    '<li style="margin-bottom:4px;"><strong>Agreed Platform(s):</strong> ' + esc(I.platform || 'Instagram Reels / TikTok') + '</li>' +
    '<li style="margin-bottom:4px;"><strong>noon Logo Rule (5s Only):</strong> Introduce official noon logo at 00:03–00:04 for <strong>5 seconds only then hide it</strong> (zero logo in 00:00–00:02 or entire video).</li>' +
    '<li style="margin-bottom:4px;"><strong>Brand Typography:</strong> Always spell <strong>\"noon\"</strong> in lowercase letters.</li>' +
    '<li><strong>Tagging &amp; Captions:</strong> Tag @noon, invite @noon &amp; @noon_uae as Collaborator, mention promo code, 30% discount, and 60-min delivery.</li>' +
    '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📈 KPIs, TIMELINE &amp; PAYMENT</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
    '• <strong>Draft Submission:</strong> ' + sub + ' | <strong>Go Live:</strong> ' + live + '<br>' +
    activePaymentBriefInline(feeDisplay, portalLink, 'Invoice Portal', l, false) +
    activeKpiTermsBlock(I.kpi, l, 'noon & Cutebee management', 'فريق نون والعلامة التجارية', false) +
    '</div>';
}

function buildDecBrief(c, I, phase, dis, l, STATIC) {
  var st = STATIC || {};
  var resolvedPhase = resolvePhaseForCountry(phase, I && I.country);
  var p = (resolvedPhase && resolvedPhase[l]) || {};
  var fallbackCode = (c && !c.optionalPromo) ? defaultCodeFor(I && I.country, c, I && I.phaseIx) : '';
  var displayCode = hasCustomPromoInput(I && I.code) ? String(I.code).trim() : fallbackCode;
  var hasCode = !!displayCode;
  var actionText = (p.action || '').replace(/\{CODE\}/g, displayCode);
  if (hasCode) {
    actionText += (l === 'ar'
      ? ' • الترويج لكود الخصم (' + displayCode + ') في الفيديو وعلى الشاشة وفي الكابشن والستوري'
      : ' • Promote promo code (' + displayCode + ') across video audio, on-screen text, caption & Stories');
  }
  var angles = p.msg || '';
  var bullets = function (s) { return String(s || '').replace(/\s+•\s+/g, '<br>• '); };
  var list = function (arr) { return (arr || []).map(function (b) { return '<li style="margin-bottom:4px;">' + b + '</li>'; }).join(''); };
  var ol = function (arr) { return (arr || []).map(function (b) { return '<li style="margin-bottom:4px;">' + b + '</li>'; }).join(''); };
  var rule = l === 'ar' ? 'border-right' : 'border-left';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');
  var logoUrl = c.logoUrl || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';
  var guideUrl = c.guideUrl || 'https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view';
  var feeDisplay = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var optBriefSection = decOptionalBriefBlock(c, l, rule, true);
  var optPromoSection = hasCode
    ? ('<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
       '<strong style="color:#0284c7; font-size:13px;' + (l === 'en' ? ' text-transform:uppercase;' : '') + '">' +
       (l === 'ar' ? '🏆 القاعدة الذهبية — كود الخصم الترويجي' : '🏆 THE GOLDEN RULE — CAMPAIGN PROMO CODE') +
       '</strong><br><br>' + decDiscountBox(dis, displayCode, l, st))
    : '';

  var typoAr = st.typographyAr || 'نص جريء متعدد الطبقات للريلز ثنائية اللغة (عربي/إنجليزي) بألوان دافئة وتباين قوي.<br><br><strong style="color:#000">الخطوط الموصى بها:</strong><br>• <strong>إنجليزي:</strong> Cairo, Elegant, Rubik.<br>• <strong>عربي:</strong> BLK القاهرة, BLK الإسكندرية, BLK تجول.';
  var typoEn = st.typographyEn || 'A bold, layered text style for bilingual reels (English and Arabic) with warm tones and strong typographic contrast is required.<br><br><strong style="color:#000">Recommended Font Pairings:</strong><br>• <strong>English:</strong> Cairo, Elegant, or Rubik.<br>• <strong>Arabic:</strong> BLK القاهرة, BLK الإسكندرية, or BLK تجول.';
  var approvalListAr = st.approvalAr || [
    '<strong>لا تنشر</strong> قبل الموافقة على مسودتك.',
    'كل المحتوى (فيديو + كابشن) لازم يتشارك قبل النشر.',
    'النشر مسموح فقط بعد <strong>موافقة خطية صريحة</strong> من مسؤول التواصل.'
  ];
  var approvalListEn = st.approvalEn || [
    '<strong>Do NOT post</strong> until your draft is approved.',
    'All content (video + caption) must be shared before posting.',
    'Posting allowed ONLY after <strong>explicit written approval</strong> from your contact.'
  ];
  var delivAr = st.deliverablesAr || '• ريلز / فيديوهات قصيرة (التنسيق الأساسي)<br>• ستوري داعمة لكل ريل<br><br><strong style="color:#000; font-size:13px;">يُسلم ملفان للفيديو:</strong><br><ol style="margin-top:4px; padding-right:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>فيديو معدل بالكامل</strong> (موسيقى، نصوص، مؤثرات)</li><li style="margin-bottom:4px;"><strong>فيديو خام (RAW)</strong> (بدون فلاتر، بدون نصوص)</li></ol>';
  var delivEn = st.deliverablesEn || '• Reels / Short Videos (Primary Format)<br>• Stories supporting each Reel<br><br><strong style="color:#000; font-size:13px;">Submit 2 files for the video:</strong><br><ol style="margin-top:4px; padding-left:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>Fully Edited Video</strong> (with music, text, effects)</li><li style="margin-bottom:4px;"><strong>RAW Footage</strong> (no filters, no text, unedited)</li></ol>';

  if (l === 'ar') {
    var creativeListAr = [
      '<strong>الرسائل الأساسية:</strong> التسوق عبر تطبيق نون | عروض حصرية داخل التطبيق | حمّل التطبيق لاستكشاف البانر المخصص' + (hasCode ? ' | استخدم كود الخصم (' + displayCode + ') لتوفير إضافي.' : '.'),
      '<strong>الأسلوب والتنفيذ:</strong> فيديوهات قصيرة / ريلز سريعة الإيقاع، مواكبة للتريند، وخطّاف قوي في أول 3 ثوانٍ.',
      '<strong>التركيز:</strong> دمج نمط الحياة وإبراز المنتجات المحددة (SKUs) بعفوية بدلاً من البيع المباشر.',
      '<strong>زوايا مقترحة:</strong> ' + angles + '.',
      '<strong>الفئات الثمان المميزة في ديسمبر:</strong> الجمال (العطور، المكياج، أجهزة التجميل، العناية بالشعر)، الأجهزة الصغيرة، المنزل والمطبخ، الصحة والتغذية، منتجات الأطفال، الكاميرات، الألعاب، والأزياء.',
      '<strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">مهم:</strong> كلمة <strong>"noon"</strong> يجب أن تُكتب دائماً بأحرف صغيرة في كل مكان.'
    ];
    var mandatoryListAr = [
      'تسجيل شاشة واضح لتطبيق نون يظهر واجهة التطبيق.',
      'لافتة (Banner) المرحلة المخصصة داخل التطبيق.',
      'ظهور وتجربة المنتجات المحددة (SKUs) بوضوح داخل الفيديو.',
      'دعوة واضحة للمشاهدين (CTA): تحميل التطبيق / الضغط على البانر / استكشاف الفئة' + (hasCode ? ' / استخدام كود الخصم (' + displayCode + ')' : '') + '.'
    ];

    return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameAr + '</div>' +
      '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px;">بريف المؤثر — حملة ديسمبر لدول الخليج (ROGCC)</div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎯 نافذة الحملة والمرحلة المخصصة والفئات</strong><br><br>' +
      '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">المرحلة: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">الفئات والتركيز:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">متطلبات المحتوى:</strong><div style="color:#000; margin-top:4px; line-height:1.65;">• ' + bullets(actionText) + '</div></div>' +
      optPromoSection +
      decBrandGuidelinesBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎨 التوجيه الإبداعي وإرشادات المحتوى</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + list(creativeListAr) + '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">✅ عناصر إلزامية في المحتوى</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px; margin-bottom:8px;">يجب إظهار أو ذكر ما يلي بوضوح:</div>' +
      '<ol style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + ol(mandatoryListAr) + '</ol>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🔤 الخطوط والترجمة</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">' + typoAr + '</div>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎬 شاهد قبل التصوير</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">لضمان قبول الفيديو من أول مسودة، يرجى مشاهدة دليل "افعل ولا تفعل":<br>👉 <a href="' + guideUrl + '" target="_blank" style="color:#0284c7; font-weight:bold;">اضغط هنا لمشاهدة الدليل الإبداعي</a></div>' +
      optBriefSection +
      collabAndHashtagsBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">⏳ عملية المراجعة والموافقة</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + list(approvalListAr) + '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📦 المخرجات الإلزامية</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">' + delivAr + '</div>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📱 المنصة وتفاصيل النشر</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' +
      '<li style="margin-bottom:4px;"><strong>المنصة المتفق عليها:</strong> ' + esc(I.platform || '[المنصة]') + '</li>' +
      '<li style="margin-bottom:4px;"><strong>TikTok:</strong> إن كانت من منصاتك، أرسل الـ Spark Code فوراً بعد النشر.</li>' +
      '<li style="margin-bottom:4px;"><strong>اللوجو (قاعدة الـ 5 ثوانٍ):</strong> استخدم الشعار الرسمي فقط. <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">يجب أن يظهر في الثانية 3 أو 4 لمدة 5 ثوانٍ فقط ثم يختفي</strong>. التحميل: <a href="' + logoUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; border-bottom:1px solid #7dd3fc;">لينك Google Drive</a></li>' +
      '<li><strong>الكابشن والتاجات:</strong> التزم بتاج الدولة والهاشتاقات المعتمدة وتأكد من مراجعة الكابشن قبل النشر.</li>' +
      '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📈 مؤشرات الأداء والجدول والدفع (KPIs &amp; Payment)</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
      '• <strong>موعد تسليم المسودة:</strong> ' + sub + ' | <strong>موعد النشر المباشر:</strong> ' + live + '<br>' +
      activePaymentBriefInline(feeDisplay, portalLink, 'بورتال فواتير نون', l, true) +
      activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', false) +
      '</div>';
  }

  var creativeListEn = [
    '<strong>Key Messaging:</strong> Shop directly through the noon app | Exclusive deals inside the app | Download the app &amp; explore offers via the dedicated in-app banner' + (hasCode ? ' | Use code (' + displayCode + ') for extra savings.' : '.'),
    '<strong>Tone &amp; Format:</strong> Short Videos / Reels — fast-paced, trend-driven, strong hook in the first 3 seconds.',
    '<strong>Focus:</strong> Authentic lifestyle integration showcasing assigned SKUs over hard selling.',
    '<strong>Suggested Angles:</strong> ' + angles + '.',
    '<strong>Featured December Categories:</strong> Beauty (Fragrances, makeup, electric beauty products, hair care), Small Appliances, Home &amp; Kitchen, Health &amp; Nutrition, Baby Products, Cameras, Toys, and Fashion.',
    '<strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">Important:</strong> The word <strong>"noon"</strong> must ALWAYS be written in lowercase everywhere.'
  ];
  var mandatoryListEn = [
    'The noon app screen/interface (crisp native screen recording).',
    'The specific phase campaign banner inside the app.',
    'Clear visibility and demonstration of assigned SKUs.',
    'Clear CTA: Download the noon app / Click the banner / Explore the category' + (hasCode ? ' / Use code (' + displayCode + ')' : '') + '.'
  ];

  return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameEn + '</div>' +
    '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px; text-transform:uppercase; letter-spacing:1px;">Influencer Brief — ROGCC December Campaign</div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎯 CAMPAIGN WINDOW, ASSIGNED PHASE &amp; CATEGORIES</strong><br><br>' +
    '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">Phase: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">Categories:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">Content Requirements:</strong><div style="color:#000; margin-top:4px; line-height:1.65;">• ' + bullets(actionText) + '</div></div>' +
    optPromoSection +
    decBrandGuidelinesBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎨 CREATIVE DIRECTION &amp; CONTENT GUIDELINES</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + list(creativeListEn) + '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">✅ MANDATORY ELEMENTS IN CONTENT</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px; margin-bottom:8px;">Influencers must clearly show or mention:</div>' +
    '<ol style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + ol(mandatoryListEn) + '</ol>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🔤 TYPOGRAPHY &amp; SUBTITLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">' + typoEn + '</div>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎬 WATCH BEFORE FILMING</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">To ensure approval from the first draft, review the official "Do\'s &amp; Don\'ts" creative guide:<br>👉 <a href="' + guideUrl + '" target="_blank" style="color:#0284c7; font-weight:bold;">Click Here to Watch the Creative Guide</a></div>' +
    optBriefSection +
    collabAndHashtagsBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">⏳ REVIEW &amp; APPROVAL PROCESS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + list(approvalListEn) + '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📦 MANDATORY DELIVERABLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">' + delivEn + '</div>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📱 PLATFORM &amp; POSTING DETAILS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' +
    '<li style="margin-bottom:4px;"><strong>Agreed Platform(s):</strong> ' + esc(I.platform || '[Platform]') + '</li>' +
    '<li style="margin-bottom:4px;"><strong>TikTok:</strong> If applicable, share the Spark Code immediately after posting.</li>' +
    '<li style="margin-bottom:4px;"><strong>Logo (5s Rule):</strong> Use ONLY the official noon logo. <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">Appear at 00:03–00:04 for ONLY 5 seconds and then disappear</strong>. Download: <a href="' + logoUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; border-bottom:1px solid #7dd3fc;">Google Drive Link</a></li>' +
    '<li><strong>Captions &amp; Tags:</strong> Follow the mandatory territory tags &amp; phase hashtags and submit your caption for written approval before posting.</li>' +
    '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📈 KPIs, TIMELINE &amp; PAYMENT</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
    '• <strong>Draft Submission:</strong> ' + sub + ' | <strong>Go Live:</strong> ' + live + '<br>' +
    activePaymentBriefInline(feeDisplay, portalLink, 'noon Invoice Portal', l, true) +
    activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', false) +
    '</div>';
}

function buildBrief(c, I, phase, dis, l, STATIC) {
  phase = resolvePhaseForCountry(phase, I && I.country);
  if (c && c.brandProfile === 'dubai_mall') {
    return buildDubaiMallBrief(c, I, phase, dis, l, STATIC);
  }
  if (c && c.brandProfile === 'cutebee') {
    return buildCutebeeBrief(c, I, phase, dis, l, STATIC);
  }
  if (c && (c.brandProfile === 'noon_jan2027' || c.id === 'jan2027')) {
    return buildJan2027Brief(c, I, phase, dis, l, STATIC);
  }
  if (c && (c.brandProfile === 'noon_dec' || c.id === 'dec2026')) {
    return buildDecBrief(c, I, phase, dis, l, STATIC);
  }
  var p = phase[l];
  var phaseDefCode = (phase && phase.promoCode) ? phase.promoCode : defaultCodeFor(I.country, c, I.phaseIx);
  var effectiveCode = (I.code && I.code.trim() && I.code.trim() !== '{CODE}' && I.code.indexOf('ضع الكود') === -1 && I.code.indexOf('put the code') === -1)
    ? I.code.trim()
    : phaseDefCode;
  var hasCode = !!(effectiveCode && effectiveCode.trim());
  var displayCode = hasCode ? effectiveCode.trim() : (l === 'ar' ? '[ضع الكود هنا]' : '[put the code here]');
  var actionText = (p.action || '').replace(/\{CODE\}/g, displayCode);
  var offerText = (dis[l] || '').replace(/\{CODE\}/g, displayCode);
  var angles = p.msg || '';
  var bullets = function (s) { return String(s || '').replace(/\s+•\s+/g, '<br>• '); };
  var list = function (arr) { return arr.map(function (b) { return '<li style="margin-bottom:4px;">' + b + '</li>'; }).join(''); };
  var ol = function (arr) { return arr.map(function (b) { return '<li style="margin-bottom:4px;">' + b + '</li>'; }).join(''); };
  var rule = l === 'ar' ? 'border-right' : 'border-left';

  var isYfsHype = phase && phase.secondaryCode === 'YFS2026';
  var badge1Title = isYfsHype
    ? (l === 'ar' ? 'كود الخصم الفعّال حالياً (خصم 15%):' : 'ACTIVE PROMO CODE (15% OFF):')
    : (l === 'ar' ? 'كود المؤثر الحصري (خصم 25%):' : 'INFLUENCER CODE (25% OFF):');
  var badge2Title = isYfsHype
    ? (l === 'ar' ? 'كود الهايب للجمعة الصفراء (خصم 25% على نون إكسبريس من 19 نوفمبر):' : 'UPCOMING YFS HYPE CODE (25% OFF ON NOON EXPRESS FROM NOV 19):')
    : (l === 'ar' ? 'كود عروض التطبيق (اشترِ 1 واحصل على 1):' : 'ONSITE CODE (BUY 1 GET 1):');

  var codeBadge;
  if (phase && phase.secondaryCode) {
    codeBadge = '<div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:8px;">' +
      '<div>' +
      '<div style="font-size:11px; color:#c2410c; font-weight:bold; margin-bottom:2px;">' + badge1Title + '</div>' +
      (hasCode
        ? '<div style="font-size: 20px; font-weight: bold; color: #ea580c; letter-spacing: 2px; background-color: #ffedd5; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>'
        : '<div style="font-size: 16px; font-weight: bold; color: #dc2626; letter-spacing: 1px; background-color: #fee2e2; border: 1.5px dashed #ef4444; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + displayCode + '</div>') +
      '</div>' +
      '<div>' +
      '<div style="font-size:11px; color:#15803d; font-weight:bold; margin-bottom:2px;">' + badge2Title + '</div>' +
      '<div style="font-size: 20px; font-weight: bold; color: #166534; letter-spacing: 2px; background-color: #dcfce7; border:1px solid #86efac; display: inline-block; padding: 2px 10px; border-radius: 4px;">' + phase.secondaryCode + '</div>' +
      '</div>' +
      '</div>';
  } else {
    codeBadge = hasCode
      ? '<div style="font-size:20px; font-weight:bold; color:#ea580c; letter-spacing:2px; margin-bottom:8px; display:inline-block; background-color:#ffedd5; padding:3px 12px; border-radius:4px; border:1px solid #fdba74;">' + displayCode + '</div>'
      : '<div style="font-size:16px; font-weight:bold; color:#dc2626; letter-spacing:1px; margin-bottom:8px; display:inline-block; background-color:#fee2e2; border:1.5px dashed #ef4444; padding:4px 12px; border-radius:4px;">' + displayCode + '</div>';
  }

  var isArch = isLegacyArchivedCampaign(c);
  var kpiPayHtml = '';
  if (!isArch) {
    var genPortal = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');
    var genFee = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
    var genSub = dateStr(I.subDay, I.subMonth, l);
    var genLive = dateStr(I.liveDay, I.liveMonth, l);
    if (l === 'ar') {
      kpiPayHtml = '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
        '<strong style="color:#0284c7; font-size:13px;">📈 مؤشرات الأداء والجدول والدفع (KPIs &amp; Payment)</strong><br><br>' +
        '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
        '• <strong>موعد تسليم المسودة:</strong> ' + genSub + ' | <strong>موعد النشر المباشر:</strong> ' + genLive + '<br>' +
        activePaymentBriefInline(genFee, genPortal, 'بورتال فواتير نون', l, false) +
        activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', false) +
        '</div>';
    } else {
      kpiPayHtml = '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
        '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📈 KPIs, TIMELINE &amp; PAYMENT</strong><br><br>' +
        '<div style="color:#3f3f46; font-size:13px; line-height:1.65;">' +
        '• <strong>Draft Submission:</strong> ' + genSub + ' | <strong>Go Live:</strong> ' + genLive + '<br>' +
        activePaymentBriefInline(genFee, genPortal, 'noon Invoice Portal', l, false) +
        activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', false) +
        '</div>';
    }
  }

  var showPromo = !(c && c.optionalPromo && !hasCode);
  var singleBriefUrl = l === 'ar' ? (c.briefUrl || c.briefUrlAr || c.briefUrlEn) : (c.briefUrl || c.briefUrlEn || c.briefUrlAr);

  if (l === 'ar') {
    return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameAr + '</div>' +
      '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px;">بريف المؤثر</div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎯 نافذة الحملة والفئات</strong><br><br>' +
      '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">المرحلة: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">الفئات:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">متطلبات المحتوى:</strong><div style="color:#000; margin-top:4px;">• ' + bullets(actionText) + '</div></div>' +
      (showPromo
        ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
          '<strong style="color:#0284c7; font-size:13px;">' + (phase && phase.secondaryCode ? '🏆 القاعدة الذهبية — التحدث عن كلا الكودين إلزامي في الفيديو' : '🏆 القاعدة الذهبية — كود الخصم إلزامي') + '</strong><br><br>' +
          '<div style="background-color:#fff7ed; padding:12px; ' + rule + ':3px solid #fb923c; border-radius:6px; margin-bottom:12px;"><div style="font-size:14px; color:#c2410c; margin-bottom:4px; font-weight:bold;">' + (phase && phase.secondaryCode ? 'أكواد الخصم والعروض' : 'كود الخصم') + '</div>' + codeBadge + '<div style="color:#9a3412; font-size:14px;"><strong>تفاصيل العرض:</strong><br>' + offerText + '</div></div>' +
          (phase && phase.secondaryCode
            ? (isYfsHype
                ? '<div style="background-color: #fef2f2; border: 1.5px solid #f87171; border-radius: 6px; padding: 12px; margin: 10px 0; color: #991b1b; font-size: 13px; line-height: 1.6;"><strong style="font-size:13.5px; color:#b91c1c;">🚨 شرط إلزامي لصانع المحتوى (التحدث عن الكودين معاً وعمل هايب لكود YFS2026 على نون إكسبريس):</strong><br>في هذه الفترة (13 - 18 نوفمبر)، يجب عليك <strong>التحدث عن الكودين معاً بصوتك في الفيديو</strong>:<br>1. كود الخصم الفعّال <strong>(' + displayCode + ')</strong>: كود شغال ومفعّل حالياً لخصم ثابت 15% على طلباتكم اليومية.<br>2. كود الهايب والتشويق <strong>(' + phase.secondaryCode + ')</strong>: عمل هايب وتشويق قوي للإعلان أنه سينطلق رسمياً يوم 19 نوفمبر بخصم جبار 25% على <strong>منتجات نون إكسبريس (noon Express)</strong>! حث المتابعين على حفظ الكود وتجهيز سلاتهم من الآن.<br><em style="font-size:12px; color:#b91c1c;">* إلزامي نطق الكودين بصوتك وإظهارهما كنص بارز على الشاشة لـ 3 ثوانٍ على الأقل وفي أول سطرين من الكابشن والستوري.</em></div>'
                : '<div style="background-color: #fef2f2; border: 1.5px solid #f87171; border-radius: 6px; padding: 12px; margin: 10px 0; color: #991b1b; font-size: 13px; line-height: 1.6;"><strong style="font-size:13.5px; color:#b91c1c;">🚨 شرط إلزامي لقبول الفيديو في مرحلة 11.11 (التحدث عن الكودين معاً):</strong><br>يجب عليك <strong>التحدث عن الكودين معاً بصوتك في الفيديو</strong> وشرحهما للمتابعين:<br>1. كود المؤثر الحصري <strong>' + displayCode + '</strong>: لخصم 25% على الطلب.<br>2. كود عروض التطبيق <strong>' + phase.secondaryCode + '</strong>: لعرض اشترِ 1 واحصل على 1 مجاناً.<br><em style="font-size:12px; color:#b91c1c;">* يُمنع الاكتفاء بذكر كود واحد فقط، ويجب إظهار كلا الكودين في ترجمة الشاشة وأول سطرين من الكابشن والستوري.</em></div>')
            : '<div style="color:#3f3f46; margin-top:8px; font-size:13px;"><em>' + STATIC.goldenRuleAr.replace(/\{CODE\}/g, displayCode) + '</em></div>')
        : '') +
      spotTheBagBox(c, I, l) +
      brandGuidelinesBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎨 التوجيه الإبداعي وإرشادات المحتوى</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + list(STATIC.creativeAr.map(function (b) { return b.replace('{ANGLES}', angles); })) + '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">✅ عناصر إلزامية في المحتوى</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px; margin-bottom:8px;">يجب إظهار أو ذكر ما يلي بوضوح:</div>' +
      '<ol style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + ol(STATIC.mandatoryAr) + '</ol>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🔤 الخطوط والترجمة</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">' + STATIC.typographyAr + '</div>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">🎬 شاهد قبل التصوير</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">لضمان قبول الفيديو من أول مسودة، لازم تشوف دليل "افعل ولا تفعل":<br>👉 <a href="' + c.guideUrl + '" target="_blank">اضغط هنا لمشاهدة الدليل الإبداعي</a></div>' +
      (singleBriefUrl
        ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
          '<strong style="color:#0284c7; font-size:13px;">📄 ملف البريف الشامل (PDF)</strong><br><br>' +
          '<div style="color:#3f3f46; font-size:13px;">للاطلاع على البريف وموجز الحملة الرسمي بالكامل:<br>👉 <a href="' + singleBriefUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; font-weight:bold; border-bottom:1px solid #7dd3fc;">اضغط هنا لفتح ملف البريف (Google Drive)</a></div>'
        : '') +
      collabAndHashtagsBox(c, I, l) +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">⏳ عملية المراجعة والموافقة</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;">' + list(STATIC.approvalAr) + '</ul>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📦 المخرجات الإلزامية</strong><br><br>' +
      '<div style="color:#3f3f46; font-size:13px;">' + STATIC.deliverablesAr + '</div>' +
      '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
      '<strong style="color:#0284c7; font-size:13px;">📱 المنصة وتفاصيل النشر</strong><br><br>' +
      '<ul style="margin:0; padding-right:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>المنصة المتفق عليها:</strong> ' + esc(I.platform || '[المنصة]') + '</li><li style="margin-bottom:4px;"><strong>TikTok:</strong> إن كانت من منصاتك، أرسل الـ Spark Code فوراً بعد النشر.</li><li style="margin-bottom:4px;"><strong>اللوجو:</strong> استخدم الشعار الرسمي فقط. <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">يجب أن يظهر اللوجو لمدة 5 ثوانٍ فقط ثم يختفي</strong>. التحميل: <a href="' + (c.logoUrl || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS') + '" style="color:#0284c7; text-decoration:none; border-bottom:1px solid #7dd3fc;">لينك Google Drive</a></li><li><strong>الكابشن والهاشتاق:</strong> يُرسلان لك بعد الموافقة — لا تكتبهما بنفسك.</li></ul>' + kpiPayHtml;
  }

  return '<div style="font-size:15px; font-weight:800; color:#000; margin-bottom:2px;">' + c.nameEn + '</div>' +
    '<div style="font-size:12px; font-weight:600; color:#71717a; margin-bottom:16px; text-transform:uppercase; letter-spacing:1px;">Influencer Brief</div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎯 CAMPAIGN WINDOW & CATEGORIES</strong><br><br>' +
    '<div style="background-color:#f0f9ff; padding:12px; ' + rule + ':3px solid #38bdf8; border-radius:6px; margin-bottom:12px;"><strong style="color:#0c4a6e; font-size:14px;">Phase: ' + p.title + ' (' + p.date + ')</strong><br><br><strong style="color:#0369a1;">Categories:</strong> <span style="color:#000">' + p.categories + '</span><br><br><strong style="color:#0369a1;">Content Requirements:</strong><div style="color:#000; margin-top:4px;">• ' + bullets(actionText) + '</div></div>' +
    (showPromo
      ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
        '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">' + (phase && phase.secondaryCode ? '🏆 THE GOLDEN RULE — SPEAKING ABOUT BOTH CODES IN VIDEO IS MANDATORY' : '🏆 THE GOLDEN RULE — DISCOUNT CODE MANDATE') + '</strong><br><br>' +
        '<div style="background-color:#fff7ed; padding:12px; ' + rule + ':3px solid #fb923c; border-radius:6px; margin-bottom:12px;"><div style="font-size:14px; color:#c2410c; margin-bottom:4px; font-weight:bold; text-transform:uppercase;">' + (phase && phase.secondaryCode ? 'Discount & Offer Codes' : 'Discount Code') + '</div>' + codeBadge + '<div style="color:#9a3412; font-size:14px;"><strong>Offer Details:</strong><br>' + offerText + '</div></div>' +
        (phase && phase.secondaryCode
          ? (isYfsHype
              ? '<div style="background-color: #fef2f2; border: 1.5px solid #f87171; border-radius: 6px; padding: 12px; margin: 10px 0; color: #991b1b; font-size: 13px; line-height: 1.6;"><strong style="font-size:13.5px; color:#b91c1c;">🚨 Mandatory Creator Mandate (Dual Code Callout & YFS Hype on noon Express):</strong><br>In this phase (Nov 13 – 18), you MUST <strong>speak about BOTH codes out loud in your video</strong>:<br>1. Active Code <strong>(' + displayCode + ')</strong>: Currently active for flat 15% off daily orders.<br>2. Hype Code <strong>(' + phase.secondaryCode + ')</strong>: Build massive hype for the upcoming Yellow Friday Sale launching Nov 19 with 25% off on <strong>noon Express items</strong>! Urge followers to bookmark the code and build their noon Express wishlists.<br><em style="font-size:12px; color:#b91c1c;">* Speaking both codes aloud and displaying both on screen for 3+ seconds is mandatory.</em></div>'
              : '<div style="background-color: #fef2f2; border: 1.5px solid #f87171; border-radius: 6px; padding: 12px; margin: 10px 0; color: #991b1b; font-size: 13px; line-height: 1.6;"><strong style="font-size:13.5px; color:#b91c1c;">🚨 Mandatory Approval Requirement for 11.11 Phase (Both Codes Spoken in Video):</strong><br>You MUST <strong>speak about BOTH codes out loud in your video</strong> and explain both offers to your audience:<br>1. Creator Code <strong>' + displayCode + '</strong>: Exclusive 25% OFF discount.<br>2. Onsite Code <strong>' + phase.secondaryCode + '</strong>: Buy 1 Get 1 Free offer.<br><em>* Mentioning only one code is strictly forbidden. Both codes must be spoken aloud in the video, shown on screen for 3+ seconds, in the caption preview, and in Stories.</em></div>')
          : '<div style="color:#3f3f46; margin-top:8px; font-size:13px;">' + STATIC.goldenRuleEn.replace(/\{CODE\}/g, displayCode) + '</div>')
      : '') +
    spotTheBagBox(c, I, l) +
    brandGuidelinesBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎨 CREATIVE DIRECTION & CONTENT GUIDELINES</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + list(STATIC.creativeEn.map(function (b) { return b.replace('{ANGLES}', angles); })) + '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">✅ MANDATORY ELEMENTS IN CONTENT</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px; margin-bottom:8px;">Influencers must clearly show or mention:</div>' +
    '<ol style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + ol(STATIC.mandatoryEn) + '</ol>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🔤 TYPOGRAPHY & SUBTITLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">' + STATIC.typographyEn + '</div>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">🎬 WATCH BEFORE FILMING</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">To ensure the video gets approved from the first draft, you must watch this "Do\'s & Don\'ts" guide:<br>👉 <a href="' + c.guideUrl + '" target="_blank">Click Here to Watch the Creative Guide</a></div>' +
    (singleBriefUrl
      ? '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
        '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📄 FULL CAMPAIGN BRIEF (PDF)</strong><br><br>' +
        '<div style="color:#3f3f46; font-size:13px;">To view and review the complete official campaign brief:<br>👉 <a href="' + singleBriefUrl + '" target="_blank" style="color:#0284c7; text-decoration:none; font-weight:bold; border-bottom:1px solid #7dd3fc;">Click Here to Open Campaign Brief (Google Drive)</a></div>'
      : '') +
    collabAndHashtagsBox(c, I, l) +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">⏳ REVIEW & APPROVAL PROCESS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;">' + list(STATIC.approvalEn) + '</ul>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📦 MANDATORY DELIVERABLES</strong><br><br>' +
    '<div style="color:#3f3f46; font-size:13px;">' + STATIC.deliverablesEn + '</div>' +
    '<div style="border-top:1px solid #e4e4e7; margin:14px 0"></div>' +
    '<strong style="color:#0284c7; font-size:13px; text-transform:uppercase;">📱 PLATFORM & POSTING DETAILS</strong><br><br>' +
    '<ul style="margin:0; padding-left:20px; color:#3f3f46; font-size:13px;"><li style="margin-bottom:4px;"><strong>Agreed Platform(s):</strong> ' + esc(I.platform || '[Platform]') + '</li><li style="margin-bottom:4px;"><strong>TikTok:</strong> If applicable, provide the Spark Code immediately after posting.</li><li style="margin-bottom:4px;"><strong>Logo:</strong> Use ONLY the official logo. <strong style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px; color: #854d0e;">The logo must appear for ONLY 5 seconds and then disappear</strong>. Download: <a href="' + (c.logoUrl || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS') + '" style="color:#0284c7; text-decoration:none; border-bottom:1px solid #7dd3fc;">Google Drive Link</a></li><li><strong>Captions & Tags:</strong> Will be provided AFTER approval. Do NOT write your own.</li></ul>' + kpiPayHtml;
}

function stripHtml(s) {
  return String(s || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li>/gi, '• ')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function buildDubaiMallBriefText(c, I, phase, dis, l) {
  var p = (phase && phase[l]) || {};
  var hasCode = hasCustomPromoInput(I && I.code);
  var displayCode = hasCode ? String(I.code).trim() : '';
  var actionText = stripHtml((p.action || '').replace(/\{CODE\}/g, displayCode));
  var offerText = stripHtml(((dis && dis[l]) ? dis[l] : '').replace(/\{CODE\}/g, displayCode));
  var angles = p.msg || '';
  var hashtags = (c && c.hashtags) || '#DubaiMallOnline #DubaiMall #DubaiMallApp #TheDubaiMall #دبي_مول';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');
  var briefUrl = c.briefUrl || (l === 'ar' ? (c.briefUrlAr || c.briefUrlEn) : (c.briefUrlEn || c.briefUrlAr)) || '';
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المقابل المالي] AED' : '[Campaign Fee] AED');
  var sec = 1;

  if (l === 'ar') {
    var optPromoAr = '';
    if (hasCode) {
      sec++;
      optPromoAr = '--------------------------------------------------------------------------------\n' +
        '🏆 ' + sec + '. كود الخصم (اختياري للحملة):\n' +
        '• كود الخصم: ' + displayCode + '\n' +
        (offerText ? '• تفاصيل الكود: ' + offerText + '\n' : '') +
        '• طريقة الدمج: اذكر الكود بشكل طبيعي وعفوي في الفيديو وعلى الشاشة وفي الوصف.\n\n';
    }

    var optionalLinksAr = '';
    if (c.guideUrl) {
      optionalLinksAr += '• رابط الدليل الإبداعي:\n  ' + c.guideUrl + '\n\n';
    }
    if (briefUrl) {
      optionalLinksAr += '• رابط ملف البريف الرسمي:\n  ' + briefUrl + '\n\n';
    }
    if (c.logoUrl) {
      optionalLinksAr += '• رابط تحميل اللوجو الرسمي:\n  ' + c.logoUrl + '\n\n';
    }

    return '================================================================================\n' +
      'بريف المؤثرين الرسمي — حملة تطبيق دبي مول أونلاين (UAE Only)\n' +
      c.nameAr + '\n' +
      'الدولة المستهدفة: الإمارات العربية المتحدة 🇦🇪' + (I.name ? ' | صانع المحتوى: ' + I.name : '') + '\n' +
      '================================================================================\n\n' +
      '🎯 1. نظرة عامة على الحملة وأفكار القصة (Campaign Overview & Storyboard):\n' +
      '• المسار الإبداعي: ' + p.title + ' (' + p.date + ')\n' +
      '• المخرجات المطلوبة: 1 فيديو إنستغرام ريلز أو تيك توك (1 Instagram Reel or TikTok Video)\n' +
      '• الهدف: تعزيز الوعي وتحقيق تحويلات فورية لتطبيق Dubai Mall Online بأسلوب عفوي وواقعي.\n' +
      '• التركيز: ' + p.categories + '\n' +
      '• أفكار القصة والتصوير المقترحة:\n' +
      actionText + '\n\n' +
      optPromoAr +
      '--------------------------------------------------------------------------------\n' +
      '🎬 ' + (++sec) + '. القواعد الإرشادية للعلامة التجارية والإنتاج (Brand & Video Rules):\n' +
      '1. توقيت ومدة ظهور اللوجو (5 ثوانٍ فقط):\n' +
      '   يجب أن يظهر الشعار الرسمي عند الثانية 3 أو 4 (00:03 - 00:04) لمدة 5 ثوانٍ فقط ثم يختفي.\n' +
      '   (ممنوع تماماً في أول ثانيتين 00:00 - 00:02، وممنوع إبقاؤه ظاهراً طوال الفيديو).\n\n' +
      '2. السرد القصصي أولاً (Storytelling Over Direct Promo):\n' +
      '   اجعل التطبيق جزءاً طبيعياً من يومك وتجربتك، وتجنب الشرح التعليمي الجامد (Tutorial) أو اللغة الإعلانية المبالغ فيها.\n\n' +
      '3. منع ذكر المتاجر أو البراندات الأخرى (Strict Tenant Ban):\n' +
      '   يُمنع تماماً ذكر أو منشن أو تسمية أو إظهار تاجات لأي متجر أو براند آخر داخل دبي مول طوال الفيديو.\n\n' +
      '4. الانتقالات السلسة (No Stiff Transitions):\n' +
      '   تجنب الانتقالات الجامدة أو القطعات المتكلفة بين المول والمنزل؛ يجب أن يبدو التدرج طبيعياً كجزء من يومك.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '✅ ' + (++sec) + '. قائمة افعل ولا تفعل لضمان اعتماد المسودة (Do\'s & Don\'ts):\n' +
      'إرشادات إلزامية (افعل ✓):\n' +
      '✓ حافظ على محتوى عفوي، طبيعي، وقريب من متابعيك بأسلوبك ونبرة صوتك المعتادة.\n' +
      '✓ اجذب المشاهد منذ الثواني الأولى بخطّاف حقيقي، مع إضاءة ممتازة وصوت نقي وجودة عالية.\n' +
      '✓ شارك تجربتك الواقعية ورأيك الصادق وتأكد من دقة جميع المعلومات.\n' +
      '✓ أظهر اللوجو عند 00:03–00:04 (لمدة 5 ثوانٍ فقط ثم يختفي).\n' +
      (hasCode ? '✓ اذكر كود الخصم (' + displayCode + ') بشكل طبيعي في الفيديو وعلى الشاشة.\n' : '') +
      '✓ أرسل مسودة الفيديو للموافقة الخطية قبل النشر نهائياً.\n\n' +
      'محظورات تؤدي للرفض (لا تفعل ✗):\n' +
      '✗ لا تجعل المحتوى مصطنعاً أو ترويجياً مبالغاً فيه أو كأنك تقرأ من نص مكتوب.\n' +
      '✗ لا تقدم ادعاءات مبالغاً فيها أو معلومات غير دقيقة.\n' +
      '✗ يُمنع ذكر أو منشن أو تسمية أي براندات أو محلات أخرى داخل دبي مول طوال الفيديو.\n' +
      '✗ يُمنع وضع إشارات أو تاجات ترويجية لمستأجري المول الآخرين.\n' +
      '✗ تجنب الانتقالات الجامدة بين المول والمنزل؛ ولا تظهر اللوجو في 00:00–00:02 أو طوال الفيديو.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🎨 ' + (++sec) + '. التوجيه الإبداعي والخطوط (Creative Focus & Typography):\n' +
      '• الزوايا المقترحة: ' + angles + '\n' +
      '• الخطوط الموصى بها للريلز ثنائية اللغة: الإنجليزية (Cairo, Elegant, Rubik) | العربية (BLK القاهرة، BLK الإسكندرية، BLK تجول).\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '👥 ' + (++sec) + '. الحساب الرسمي والهاشتاقات المعتمدة — الإمارات 🇦🇪:\n' +
      '• الحساب الرسمي: @thedubaimall (https://www.instagram.com/thedubaimall/)\n' +
      '• تنبيه: يُمنع تاج أو منشن أي متاجر داخل المول؛ يتم اعتماد الكابشن والتاج النهائي مع اعتماد المسودة.\n' +
      '• الهاشتاقات المعتمدة:\n' +
      hashtags + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🔗 ' + (++sec) + '. الروابط الرسمية:\n' +
      optionalLinksAr +
      '• بورتال إصدار الفواتير (Invoice Portal):\n  ' + portalLink + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '📦 ' + (++sec) + '. المخرجات، الجدول الزمني، الدفع و KPIs:\n' +
      '• المنصة المتفق عليها: ' + (I.platform || 'Instagram Reels / TikTok') + '\n' +
      '• TikTok: إن كانت من منصاتك، أرسل الـ Spark Code فوراً بعد النشر.\n' +
      '• المخرجات: 1 فيديو إنستغرام ريلز أو تيك توك (+ ستوري داعمة إذا لزم الأمر).\n' +
      '• ملفات التسليم المطلوبة (ملفان): (1) الفيديو المعدل بالكامل + (2) الفيديو الخام (RAW) بدون نصوص أو فلاتر.\n' +
      '• موعد تسليم المسودة للمراجعة: ' + sub + ' (الموافقة الخطية مطلوبة قبل النشر).\n' +
      '• موعد النشر (Go Live): ' + live + '\n' +
      activePaymentPlainText(l, false, fee, null) +
      activeKpiTermsBlock(I.kpi, l, 'The brand & campaign team', 'فريق الحملة والعلامة التجارية', true) +
      'مرسل البريف: ' + I.sender + ' — فريق إدارة حملات المؤثرين\n' +
      '================================================================================';
  }

  var optPromoEn = '';
  if (hasCode) {
    sec++;
    optPromoEn = '--------------------------------------------------------------------------------\n' +
      '🏆 ' + sec + '. CAMPAIGN PROMO CODE (OPTIONAL ADD-ON):\n' +
      '• Promo Code: ' + displayCode + '\n' +
      (offerText ? '• Code Details: ' + offerText + '\n' : '') +
      '• Execution: Mention the code naturally in spoken audio, on-screen text, and caption.\n\n';
  }

  var optionalLinksEn = '';
  if (c.guideUrl) {
    optionalLinksEn += '• Creative Reference Guide:\n  ' + c.guideUrl + '\n\n';
  }
  if (briefUrl) {
    optionalLinksEn += '• Full Official Brief (PDF):\n  ' + briefUrl + '\n\n';
  }
  if (c.logoUrl) {
    optionalLinksEn += '• Official Logo Assets:\n  ' + c.logoUrl + '\n\n';
  }

  return '================================================================================\n' +
    'OFFICIAL INFLUENCER BRIEF — DUBAI MALL ONLINE (UAE ONLY)\n' +
    c.nameEn + '\n' +
    'Target Territory: United Arab Emirates 🇦🇪' + (I.name ? ' | Creator: ' + I.name : '') + '\n' +
    '================================================================================\n\n' +
    '🎯 1. CAMPAIGN OVERVIEW & STORYBOARD CONCEPTS:\n' +
    '• Assigned Track: ' + p.title + ' (' + p.date + ')\n' +
    '• Deliverable: 1 Instagram Reel or TikTok Video\n' +
    '• Core Objective: Drive awareness & immediate conversions for the new Dubai Mall Online Application.\n' +
    '• Vibe & Tone: Authentic, highly organic, relatable, and seamless.\n' +
    '• Creative Scope: ' + p.categories + '\n' +
    '• Storyboard Concepts:\n' +
    actionText + '\n\n' +
    optPromoEn +
    '--------------------------------------------------------------------------------\n' +
    '🎬 ' + (++sec) + '. BRAND & VIDEO PRODUCTION GUIDELINES:\n' +
    '1. Logo Timing & Duration (5 Seconds Only):\n' +
    '   Official logo must appear at second 3 or 4 (00:03 - 00:04) for ONLY 5 seconds then disappear.\n' +
    '   (Strictly NO logo in seconds 00:00 - 00:02; do NOT keep logo visible throughout the entire video).\n\n' +
    '2. Storytelling First (Natural Integration):\n' +
    '   Let the app be part of your real experience rather than the entire focus or a structured tutorial. Maintain your usual content style and tone of voice.\n\n' +
    '3. Strict Mall Tenant Exclusion:\n' +
    '   Do NOT mention, tag, or verbally name any other brands or stores inside Dubai Mall throughout the video.\n\n' +
    '4. No Stiff Transitions:\n' +
    '   Avoid jarring cuts between the mall and home; transitions must feel like a natural progression of the creator\'s day.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '✅ ' + (++sec) + '. CREATIVE DO\'S & DON\'TS CHECKLIST:\n' +
    'The Do\'s (✓):\n' +
    '✓ Keep content authentic, natural, relatable, and in your personal tone of voice.\n' +
    '✓ Hook viewers from the first 2-3 seconds with good lighting, clear audio, and crisp visuals.\n' +
    '✓ Use your genuine experience and ensure all shared details are accurate.\n' +
    '✓ Show official logo at 00:03 - 00:04 (for ONLY 5 seconds then hide it).\n' +
    (hasCode ? '✓ Naturally highlight promo code (' + displayCode + ') in the video & on screen.\n' : '') +
    '✓ Submit draft video + caption for written approval before publishing.\n\n' +
    'The Don\'ts (✗):\n' +
    '✗ Don\'t make content feel scripted, forced, overly promotional, or read directly from a brief.\n' +
    '✗ Don\'t make exaggerated claims or share misleading information.\n' +
    '✗ Don\'t mention, tag, or verbally name ANY other brands or stores inside Dubai Mall.\n' +
    '✗ Don\'t include visible brand tags, mentions, or promo references to other mall tenants.\n' +
    '✗ Avoid stiff transitions between mall & home; don\'t show logo in 00:00 - 00:02 or all video.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🎨 ' + (++sec) + '. CREATIVE FOCUS & TYPOGRAPHY:\n' +
    '• Suggested Angles: ' + angles + '\n' +
    '• Recommended Fonts: English (Cairo, Elegant, Rubik) | Arabic (BLK القاهرة, BLK الإسكندرية, BLK تجول).\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '👥 ' + (++sec) + '. OFFICIAL ACCOUNT & HASHTAGS — UAE ONLY 🇦🇪:\n' +
    '• Official Dubai Mall Account: @thedubaimall (https://www.instagram.com/thedubaimall/)\n' +
    '• Important: Do NOT tag/mention other stores in the mall; final caption/tags confirmed with approval.\n' +
    '• Campaign Hashtags:\n' +
    hashtags + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🔗 ' + (++sec) + '. ESSENTIAL LINKS:\n' +
    optionalLinksEn +
    '• Official Creator Invoice Submission Portal:\n  ' + portalLink + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '📦 ' + (++sec) + '. DELIVERABLES, TIMELINE, PAYMENT & KPIs:\n' +
    '• Agreed Platform(s): ' + (I.platform || 'Instagram Reels / TikTok') + '\n' +
    '• TikTok: If applicable, share Spark Code immediately after posting.\n' +
    '• Required Deliverable: 1 Instagram Reel or TikTok Video (+ Companion Story if applicable).\n' +
    '• Submit 2 Files: (1) Fully Edited Video (music/text/effects) + (2) RAW Footage (unedited, no filters/text).\n' +
    '• Draft Submission Deadline: ' + sub + ' (Explicit written approval required before posting).\n' +
    '• Scheduled Go Live Date: ' + live + '\n' +
    activePaymentPlainText(l, false, fee, null) +
    activeKpiTermsBlock(I.kpi, l, 'The brand & campaign team', 'فريق الحملة والعلامة التجارية', true) +
    'Sender: ' + I.sender + ' — Influencer Marketing Team\n' +
    '================================================================================';
}

function buildCutebeeBriefText(c, I, phase, dis, l) {
  var p = (phase && phase[l]) || {};
  var effectiveCode = (I && I.code && I.code.trim() && I.code.trim() !== '{CODE}' && I.code.indexOf('ضع الكود') === -1)
    ? I.code.trim()
    : ((phase && phase.promoCode) || c.promoCode || 'CUTEBEE30');
  var actionText = stripHtml(p.action || '');
  var angles = p.msg || '';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + '?camp=cutebee';
  var fee = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المبلغ] AED' : '[Fee] AED');
  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var hashtags = (c && c.hashtags) || '#Cutebee #noon #noonSupermall #DIYKit #BookNook #MiniatureHouse #HomeDecor #ASMR #نون #نون_سوبر_مول #عروض_نون';

  if (l === 'ar') {
    return '================================================================================\n' +
      '📋 بريف حملة كيوت بي x نون ونون سوبر مول 2026 (الإمارات 🇦🇪)\n' +
      '================================================================================\n\n' +
      '👤 المؤثر: ' + (I.name || '[الاسم]') + ' | الدولة: دولة الإمارات العربية المتحدة 🇦🇪\n' +
      '📅 تواريخ النشر المباشر المعتمدة: 26 و 30 نوفمبر\n' +
      '📦 المنتج: مجسمات وبيوت كيوت بي المصغرة (Cutebee Miniature House / Book Nook)\n' +
      '⚡ التوفر: حصرياً عبر تطبيق نون ونون سوبر مول مع توصيل خلال 60 دقيقة فقط!\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🎯 1. المسار الإبداعي المخصص لك:\n' +
      '• العنوان: ' + (p.title || '') + ' (' + (p.date || '') + ')\n' +
      '• الفئة والتركيز: ' + (p.categories || '') + '\n' +
      '• تفاصيل وأفكار التصوير:\n' + actionText + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🏆 2. العرض الحصري وكود الخصم:\n' +
      '• كود الخصم: ' + effectiveCode + '\n' +
      '• تفاصيل العرض: خصم ثابت 30% حصرياً على بيوت ومجسمات كيوت بي عبر تطبيق نون ونون سوبر مول مع توصيل فائق السرعة خلال 60 دقيقة في الإمارات!\n' +
      '• التنفيذ: يُذكر الكود صراحة مع التنويه على خصم 30% والتوصيل بـ 60 دقيقة في الفيديو وعلى الشاشة وفي الكابشن.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🎬 3. القواعد الإرشادية للعلامة التجارية ولوجو نون:\n' +
      '• قاعدة لوجو نون (5 ثوانٍ فقط): يظهر لوجو نون الرسمي في الثانية 3 أو 4 (00:03 - 00:05) ولمدة 5 ثوانٍ فقط ثم يختفي. ممنوع تماماً ظهور اللوجو في أول ثانيتين أو طوال الفيديو.\n' +
      '• اسم البراند: تُكتب كلمة noon بحروف صغيرة دائماً (noon وليس NOON أو Noon).\n' +
      '• هيكل الفيديو: الخطّاف (0-5 ثوانٍ) بالمجسم المكتمل ومضاءً، ثم فتح الصندوق والتركيب بلقطات مقربة وأصوات ASMR مريحة، ثم كشف نهائي جذاب ودعوة للشراء.\n' +
      '• الحصرية: ممنوع منعاً باتاً ذكر أو ظهور أي منصات أو متاجر منافسة (حصري لنون وسوبر مول).\n' +
      '• أسلوب المحتوى: عفوي، مريح، وتصوير عالي الجودة مع موسيقى تريند وأصوات طبيعية.\n' +
      '• روابط الهوية: شعارات نون: https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '👥 4. الحساب الرسمي، التاج والهاشتاقات — الإمارات 🇦🇪:\n' +
      '• حساب نون الرسمي: @noon و @noon_uae (دعوة تعاون كولاب إلزامية)\n' +
      '• الهاشتاقات المعتمدة:\n' + hashtags + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '📦 5. المخرجات، الجدول الزمني، الدفع و KPIs:\n' +
      '• المنصة المتفق عليها: ' + (I.platform || 'Instagram Reels / TikTok') + '\n' +
      '• المخرجات: 1 فيديو إنستغرام ريلز أو تيك توك (<45 ثانية أو أطول إن لزم) + ستوري داعمة.\n' +
      '• ملفات التسليم (ملفان): (1) الفيديو المعدل بالكامل + (2) الفيديو الخام (RAW) بدون نصوص أو فلاتر.\n' +
      '• موعد تسليم المسودة للمراجعة: ' + sub + ' (الموافقة الخطية مطلوبة قبل النشر).\n' +
      '• موعد النشر (Go Live): ' + live + '\n' +
      activePaymentPlainText(l, false, fee, portalLink) +
      activeKpiTermsBlock(I.kpi, l, 'noon & Cutebee management', 'فريق نون والعلامة التجارية', true) +
      'مرسل البريف: ' + I.sender + ' — فريق تسويق نون\n' +
      '================================================================================';
  }

  return '================================================================================\n' +
    '📋 CUTEBEE x NOON & NOON SUPERMALL CAMPAIGN BRIEF (UAE 🇦🇪)\n' +
    '================================================================================\n\n' +
    '👤 Influencer: ' + (I.name || '[Name]') + ' | Territory: United Arab Emirates 🇦🇪\n' +
    '📅 Scheduled Live Dates: November 26 & 30\n' +
    '📦 Product: Cutebee DIY Miniature House or Book Nook\n' +
    '⚡ Availability: Exclusively available on noon & noon Supermall with 60-minute quick delivery!\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🎯 1. ASSIGNED CREATIVE TRACK:\n' +
    '• Track: ' + (p.title || '') + ' (' + (p.date || '') + ')\n' +
    '• Focus & Scope: ' + (p.categories || '') + '\n' +
    '• Storyboard Concepts & Execution:\n' + actionText + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🏆 2. EXCLUSIVE OFFER & PROMO CODE:\n' +
    '• Promo Code: ' + effectiveCode + '\n' +
    '• Offer Details: Flat 30% OFF exclusively on Cutebee miniature houses & book nooks on the noon app & Supermall with 60-minute quick delivery across the UAE!\n' +
    '• Execution: Mention code clearly aloud and on-screen, highlighting the 30% discount and 60-min delivery in your video, text, and caption.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🎬 3. BRAND GUIDELINES & NOON LOGO RULES:\n' +
    '• noon Logo (5s Only): Introduce official noon logo at 00:03–00:04 for ONLY 5 seconds then hide it. Strictly NO logo in seconds 00:00–00:02 or entire video.\n' +
    '• Brand Typography: Always spell "noon" strictly in lowercase letters.\n' +
    '• Video Structure: Frame 1 Hook (0–5s) with glowing assembled miniature, Frame 2 Unboxing, Frame 3 Making process with satisfying ASMR close-ups, Frame 4 Final reveal & CTA.\n' +
    '• Strict Exclusivity: Strictly NO mentions or visuals of competing platforms or retailers.\n' +
    '• Content Vibe: Aesthetic, calming, hands-on, high quality lighting & sound, trendy background music.\n' +
    '• Brand Asset Link: Official noon Logos: https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '👥 4. OFFICIAL ACCOUNTS, COLLAB & HASHTAGS — UAE 🇦🇪:\n' +
    '• Official Accounts: @noon & @noon_uae (Mandatory Collab invite)\n' +
    '• Approved Hashtags:\n' + hashtags + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '📦 5. DELIVERABLES, TIMELINE, PAYMENT & KPIS:\n' +
    '• Agreed Platform: ' + (I.platform || 'Instagram Reels / TikTok') + '\n' +
    '• Deliverables: 1 vertical video (<45s or longer if needed) + supporting Stories.\n' +
    '• Submission Files (2 files): (1) Fully Edited Video + (2) RAW unedited footage (no text/filters).\n' +
    '• Draft Submission Deadline: ' + sub + ' (Explicit written approval required before posting).\n' +
    '• Go Live Date: ' + live + '\n' +
    activePaymentPlainText(l, false, fee, portalLink) +
    activeKpiTermsBlock(I.kpi, l, 'noon & Cutebee management', 'فريق نون والعلامة التجارية', true) +
    'Sender: ' + I.sender + ' — noon Marketing Team\n' +
    '================================================================================';
}

function buildDecBriefText(c, I, phase, dis, l) {
  var resolvedPhase = resolvePhaseForCountry(phase, I && I.country);
  var p = (resolvedPhase && resolvedPhase[l]) || {};
  var fallbackCode = (c && !c.optionalPromo) ? defaultCodeFor(I && I.country, c, I && I.phaseIx) : '';
  var displayCode = hasCustomPromoInput(I && I.code) ? String(I.code).trim() : fallbackCode;
  var hasCode = !!displayCode;
  var actionText = stripHtml((p.action || '').replace(/\{CODE\}/g, displayCode));
  var offerText = stripHtml(((dis && dis[l]) ? dis[l] : '').replace(/\{CODE\}/g, displayCode));
  var angles = p.msg || '';

  var countryTagMap = { QA: '@noon_Qar', KW: '@noon_kuwt', BH: '@noon_bahr', OM: '@noon_Omn', AE: '@noon_uae', SA: '@noon_ksa' };
  var countryUrlMap = {
    QA: 'https://www.instagram.com/noon_qar/',
    KW: 'https://www.instagram.com/noon_kuwt/',
    BH: 'https://www.instagram.com/noon_bahr/',
    OM: 'https://www.instagram.com/noon_omn/',
    AE: 'https://www.instagram.com/noon_uae/',
    SA: 'https://www.instagram.com/noon_ksa/'
  };
  var countryNameMap = {
    QA: { ar: 'قطر 🇶🇦', en: 'Qatar 🇶🇦' },
    KW: { ar: 'الكويت 🇰🇼', en: 'Kuwait 🇰🇼' },
    BH: { ar: 'البحرين 🇧🇭', en: 'Bahrain 🇧🇭' },
    OM: { ar: 'عُمان 🇴🇲', en: 'Oman 🇴🇲' },
    AE: { ar: 'الإمارات العربية المتحدة 🇦🇪', en: 'United Arab Emirates 🇦🇪' },
    SA: { ar: 'السعودية 🇸🇦', en: 'Saudi Arabia 🇸🇦' }
  };
  var cTag = countryTagMap[I.country] || '@noon';
  var cUrl = countryUrlMap[I.country] || 'https://www.instagram.com/noon/';
  var cName = countryNameMap[I.country] ? countryNameMap[I.country][l] : I.country;
  var hashtags = (resolvedPhase && resolvedPhase.countryHashtags && resolvedPhase.countryHashtags[I.country]) ||
                 (resolvedPhase && resolvedPhase.hashtags) ||
                 c.hashtags ||
                 '#noon';

  var guideUrl = c.guideUrl || 'https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view';
  var briefUrl = l === 'ar' ? (c.briefUrlAr || c.briefUrl || '') : (c.briefUrlEn || c.briefUrl || '');
  var logoUrl = c.logoUrl || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');

  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? (I.fee + ' AED') : (l === 'ar' ? '[المقابل المالي] AED' : '[Campaign Fee] AED');
  var sec = 1;

  if (l === 'ar') {
    var optPromoAr = '';
    if (hasCode) {
      sec++;
      optPromoAr = '--------------------------------------------------------------------------------\n' +
        '🏆 ' + sec + '. القاعدة الذهبية — كود الخصم الترويجي:\n' +
        '• كود الخصم: ' + displayCode + '\n' +
        (offerText ? '• تفاصيل العرض: ' + offerText + '\n' : '') +
        '• مواضع الظهور الإلزامية (4 مواضع): منطوقاً بصوتك في الفيديو، مكتوباً على الشاشة لـ 3+ ثوانٍ، في أول سطرين من الكابشن، وفي الستوري مع رابط مباشر.\n\n';
      actionText += '\n• الترويج لكود الخصم (' + displayCode + ') بصوتك وعلى الشاشة وفي الكابشن والستوري.';
    }

    var briefLineAr = briefUrl
      ? '• رابط ملف البريف الشامل الرسمي (PDF على Google Drive):\n  ' + briefUrl + '\n\n'
      : '';

    return '================================================================================\n' +
      'بريف المؤثرين الرسمي — شركة نون (noon ROGCC — ديسمبر 2026)\n' +
      c.nameAr + '\n' +
      'الدولة المستهدفة: ' + cName + (I.name ? ' | صانع المحتوى: ' + I.name : '') + '\n' +
      '================================================================================\n\n' +
      '🎯 1. نافذة الحملة والمرحلة المخصصة لك:\n' +
      '• المرحلة: ' + (p.title || '') + ' (' + (p.date || '') + ')\n' +
      '• الفئات المستهدفة: ' + (p.categories || '') + '\n' +
      '• الفئات الثمان المميزة في ديسمبر: الجمال (العطور، المكياج، أجهزة التجميل، العناية بالشعر)، الأجهزة الصغيرة، المنزل والمطبخ، الصحة والتغذية، منتجات الأطفال، الكاميرات، الألعاب، والأزياء.\n' +
      '• متطلبات المحتوى والمهام:\n' +
      actionText + '\n\n' +
      optPromoAr +
      '--------------------------------------------------------------------------------\n' +
      '🎬 ' + (++sec) + '. إرشادات تصوير الفيديو وقواعد هوية نون:\n' +
      '🚨 شروط إلزامية لاعتماد الفيديو:\n' +
      '1. توقيت ومدة ظهور اللوجو (5 ثوانٍ فقط):\n' +
      '   يجب أن يظهر لوجو نون الرسمي في الثانية 3 أو 4 (00:03 - 00:04) ولمدة 5 ثوانٍ فقط ثم يختفي تماماً.\n' +
      '   (ممنوع تماماً في أول ثانيتين 00:00 - 00:02 للحفاظ على الخطّاف العفوي، وممنوع إبقاؤه طوال الفيديو).\n\n' +
      '2. كرتونة / بوكس نون الأصفر:\n' +
      '   مرحب بظهور كرتونة نون والتحدث عنها أو تصوير فتح الصندوق (Unboxing) بعفوية؛ ولا مانع من ظهور اللوجو معها باحترافية.\n\n' +
      '3. كتابة اسم البراند بالإنجليزية:\n' +
      '   تُكتب كلمة noon دائماً بحروف صغيرة بالإنجليزية (noon وليس NOON أو Noon في كل مكان).\n\n' +
      '4. تسجيل شاشة التطبيق والمنتجات (SKUs):\n' +
      '   إظهار تسجيل شاشة واقعي وعالي الدقة لتطبيق نون يوضح النقر على بنر المرحلة، مع وضوح وتجربة المنتجات المحددة (SKUs)' +
      (hasCode ? ' وتطبيق كود الخصم (' + displayCode + ') عند الدفع.' : '.') + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '✅ ' + (++sec) + '. قائمة افعل ولا تفعل لضمان قبول الفيديو (Do\'s & Don\'ts):\n' +
      'إرشادات وممارسات إلزامية (افعل ✓):\n' +
      '✓ ابدأ بخطّاف مشوق وعفوي في أول 3 ثوانٍ.\n' +
      '✓ أظهر لوجو نون الرسمي في الثانية 3 أو 4 (لمدة 5 ثوانٍ فقط ثم يختفي).\n' +
      '✓ أبرز المنتجات المحددة (SKUs) بوضوح وأسلوب نمط حياة طبيعي.\n' +
      '✓ استخدم تسجيل شاشة مباشر وعالي النقاء لتطبيق نون يوضح بنر المرحلة.\n' +
      (hasCode ? '✓ انطق كود الخصم (' + displayCode + ') بصوتك واعرضه على الشاشة لـ 3+ ثوانٍ.\n' : '') +
      '✓ أرسل المسودة (فيديو + كابشن) للموافقة الخطية قبل النشر.\n\n' +
      'محظورات تؤدي لرفض الفيديو فوراً (لا تفعل ✗):\n' +
      '✗ لا تظهر لوجو نون في أول ثانيتين إطلاقاً (00:00 - 00:02).\n' +
      '✗ لا تترك لوجو نون ظاهراً طوال مدة الفيديو (5 ثوانٍ فقط ثم يختفي).\n' +
      '✗ لا تصور شاشة جوال آخر بكاميرا خارجية (تسجيل الشاشة المباشر إلزامي).\n' +
      '✗ لا تكتب كلمة noon بحروف كبيرة (ممنوع NOON أو Noon).\n' +
      (hasCode ? '✗ لا تكتفِ بوضع الكود في الكابشن فقط؛ النطق والعرض الشاشي إلزاميان.\n' : '') +
      '✗ لا تنشر قبل استلام الموافقة الخطية الصريحة.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🎨 ' + (++sec) + '. التوجيه الإبداعي والعناصر الإلزامية والخطوط:\n' +
      '• الرسائل الأساسية: التسوق عبر تطبيق نون | استكشاف العروض عبر البانر المخصص | تحميل التطبيق' + (hasCode ? ' | استخدام كود الخصم (' + displayCode + ')' : '') + '.\n' +
      '• الأسلوب: فيديوهات قصيرة / ريلز سريعة الإيقاع، مواكبة للتريند، وخطّاف قوي في أول 3 ثوانٍ.\n' +
      '• زوايا مقترحة للمحتوى: ' + angles + '\n' +
      '• عناصر إلزامية في المحتوى (يجب إظهار أو ذكر التالي بوضوح):\n' +
      '  1. تسجيل شاشة واضح لتطبيق نون يظهر واجهة التطبيق.\n' +
      '  2. لافتة (Banner) المرحلة المخصصة داخل التطبيق.\n' +
      '  3. ظهور وتجربة المنتجات المحددة (SKUs) بوضوح داخل الفيديو.\n' +
      '  4. دعوة واضحة للمشاهدين (CTA): تحميل التطبيق / الضغط على البانر / استكشاف الفئة' + (hasCode ? ' / استخدام كود الخصم (' + displayCode + ')' : '') + '.\n' +
      '• الخطوط الموصى بها: الإنجليزية (Cairo, Elegant, Rubik) | العربية (BLK القاهرة، BLK الإسكندرية، BLK تجول).\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '👥 ' + (++sec) + '. دعوات التعاون الإلزامية على إنستغرام (Instagram Collab Invites):\n' +
      'عند النشر، أرسل دعوة تعاون رسمي (Collab Invite) إلى:\n' +
      '1. حساب نون للدولة الخاصة بك (إلزامي):\n' +
      '   • ' + cTag + ': ' + cUrl + '\n' +
      '2. حسابات نون الرسمية الرئيسية (إلزامية لجميع المؤثرين):\n' +
      '   • حساب نون الأساسي (@noon): https://www.instagram.com/noon/\n' +
      '   • حساب نون الإمارات (@noon_uae): https://www.instagram.com/noon_uae/\n\n' +
      'الهاشتاقات المعتمدة للمرحلة:\n' +
      hashtags + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🔗 ' + (++sec) + '. الروابط الرسمية:\n' +
      '• رابط الدليل الإبداعي ومقطع "افعل ولا تفعل":\n  ' + guideUrl + '\n\n' +
      briefLineAr +
      '• رابط تحميل شعارات ولوجو نون الرسمي عالي الدقة (Google Drive):\n  ' + logoUrl + '\n\n' +
      '• رابط بورتال إصدار وتسليم الفواتير (شهر ديسمبر — noon Invoice Portal):\n  ' + portalLink + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '⏳ ' + (++sec) + '. عملية المراجعة والموافقة المسبقة:\n' +
      '• لا تنشر قبل الموافقة على مسودتك.\n' +
      '• كل المحتوى (فيديو + كابشن) يجب أن يُشارك للمراجعة قبل النشر.\n' +
      '• النشر مسموح فقط بعد موافقة خطية صريحة من مسؤول التواصل.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '📦 ' + (++sec) + '. المخرجات، المنصة، الجدول الزمني، الدفع و KPIs:\n' +
      '• المنصة المتفق عليها: ' + (I.platform || '[المنصة]') + '\n' +
      '• TikTok: إن كانت من منصاتك، أرسل الـ Spark Code فوراً بعد النشر.\n' +
      '• المخرجات المطلوبة: 1 ريلز / فيديو قصير (9:16) + ستوري مرافقة لكل فيديو.\n' +
      '• ملفات التسليم (ملفان): (1) الفيديو المعدل بالكامل + (2) النسخة الخام (RAW) بدون نصوص أو فلاتر.\n' +
      '• موعد تسليم مسودة الفيديو والكابشن للمراجعة: ' + sub + ' (الموافقة الخطية المسبقة مطلوبة قبل النشر).\n' +
      '• موعد النشر المباشر (Go Live): ' + live + '\n' +
      activePaymentPlainText(l, true, fee, null) +
      activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', true) +
      'مرسل البريف: ' + I.sender + ' — فريق تسويق نون\n' +
      '================================================================================';
  }

  var optPromoEn = '';
  if (hasCode) {
    sec++;
    optPromoEn = '--------------------------------------------------------------------------------\n' +
      '🏆 ' + sec + '. THE GOLDEN RULE — CAMPAIGN PROMO CODE:\n' +
      '• Promo Code: ' + displayCode + '\n' +
      (offerText ? '• Offer Details: ' + offerText + '\n' : '') +
      '• Mandatory 4 Touchpoints: Spoken aloud in video, on-screen text for 3+ seconds, top/middle of caption, and Instagram Story with direct link sticker.\n\n';
    actionText += '\n• Promote promo code (' + displayCode + ') across video audio, on-screen text, caption & Stories.';
  }

  var briefLineEn = briefUrl
    ? '• Full Campaign PDF Brief (Google Drive Link):\n  ' + briefUrl + '\n\n'
    : '';

  return '================================================================================\n' +
    'OFFICIAL INFLUENCER BRIEF — noon ROGCC (DECEMBER 2026)\n' +
    c.nameEn + '\n' +
    'Target Territory: ' + cName + (I.name ? ' | Creator: ' + I.name : '') + '\n' +
    '================================================================================\n\n' +
    '🎯 1. CAMPAIGN WINDOW & ASSIGNED PHASE:\n' +
    '• Phase: ' + (p.title || '') + ' (' + (p.date || '') + ')\n' +
    '• Featured Categories: ' + (p.categories || '') + '\n' +
    '• December Hero Categories: Beauty (Fragrances, makeup, electric beauty products, hair care), Small Appliances, Home & Kitchen, Health & Nutrition, Baby Products, Cameras, Toys, and Fashion.\n' +
    '• Content Requirements & Deliverables:\n' +
    actionText + '\n\n' +
    optPromoEn +
    '--------------------------------------------------------------------------------\n' +
    '🎬 ' + (++sec) + '. BRAND VIDEO PRODUCTION GUIDELINES & LOGO RULES:\n' +
    '🚨 Mandatory Video Approval Guidelines:\n' +
    '1. Logo Timing & Duration (5 Seconds Only):\n' +
    '   The official noon logo must appear specifically at second 3 or 4 (00:03 - 00:04) for ONLY 5 seconds then disappear.\n' +
    '   (Strictly NO logo in seconds 00:00 - 00:02 to preserve an organic hook; do NOT keep logo visible throughout the entire video).\n\n' +
    '2. noon Delivery Box:\n' +
    '   You are welcome to feature the yellow noon delivery box, talk about it, or film an unboxing naturally in your script; showing the logo with the box is allowed.\n\n' +
    '3. Brand Name Typography:\n' +
    '   Always type "noon" strictly in lowercase letters everywhere (never "NOON" or "Noon" in captions or overlays).\n\n' +
    '4. Direct App Screen Recording & SKU Demo:\n' +
    '   Include a crisp native screen recording of the noon app showing the dedicated phase banner, while visibly demonstrating your assigned SKUs' +
    (hasCode ? ' and applying promo code (' + displayCode + ') at checkout.' : '.') + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '✅ ' + (++sec) + '. CREATIVE DO\'S & DON\'TS CHECKLIST:\n' +
    'Mandatory Best Practices (DO ✓):\n' +
    '✓ Hook viewers in the first 3 seconds with relatable lifestyle storytelling.\n' +
    '✓ Introduce the official noon logo at second 3 or 4 (for 5 seconds only then hide it).\n' +
    '✓ Visibly feature and demonstrate assigned SKUs within your video.\n' +
    '✓ Include crisp native in-app screen recording showing the dedicated phase banner.\n' +
    (hasCode ? '✓ Pronounce code (' + displayCode + ') aloud and display on screen for 3+ seconds.\n' : '') +
    '✓ Submit draft (video + caption) for written approval before posting.\n\n' +
    'Immediate Rejection Triggers (DON\'T ✗):\n' +
    '✗ Do NOT flash noon logo in the first 2 seconds (00:00 - 00:02).\n' +
    '✗ Do NOT keep the noon logo visible throughout the entire video (5 seconds only).\n' +
    '✗ Do NOT film another phone screen with an external camera (native screen recording required).\n' +
    '✗ Do NOT capitalize "noon" (never NOON or Noon).\n' +
    (hasCode ? '✗ Do NOT hide code in caption only; spoken audio & on-screen text are mandatory.\n' : '') +
    '✗ Do NOT post prior to receiving explicit written approval.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🎨 ' + (++sec) + '. CREATIVE DIRECTION, MANDATORY ELEMENTS & TYPOGRAPHY:\n' +
    '• Key Messaging: Shop directly through noon app | Explore offers via in-app banner | Download noon app' + (hasCode ? ' | Use code (' + displayCode + ')' : '') + '.\n' +
    '• Format & Tone: Short Videos / Reels — fast-paced, trend-driven, strong 3-second hook, lifestyle integration.\n' +
    '• Suggested Angles: ' + angles + '\n' +
    '• Mandatory Elements in Content (Influencers must clearly show or mention):\n' +
    '  1. The noon app screen/interface (crisp native screen recording).\n' +
    '  2. The specific phase campaign banner inside the app.\n' +
    '  3. Clear visibility and demonstration of assigned SKUs.\n' +
    '  4. Clear CTA: Download the noon app / Click the banner / Explore the category' + (hasCode ? ' / Use code (' + displayCode + ')' : '') + '.\n' +
    '• Recommended Fonts: English (Cairo, Elegant, Rubik) | Arabic (BLK القاهرة, BLK الإسكندرية, BLK تجول).\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '👥 ' + (++sec) + '. MANDATORY INSTAGRAM COLLAB INVITES & HASHTAGS:\n' +
    'Prior to posting, send official Instagram Collab Invites to:\n' +
    '1. Your Territory Account (Mandatory):\n' +
    '   • ' + cTag + ': ' + cUrl + '\n' +
    '2. Official Main noon Accounts (Mandatory across all ROGCC markets):\n' +
    '   • Main noon (@noon): https://www.instagram.com/noon/\n' +
    '   • noon UAE (@noon_uae): https://www.instagram.com/noon_uae/\n\n' +
    'Approved Phase Hashtags:\n' +
    hashtags + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🔗 ' + (++sec) + '. ESSENTIAL OFFICIAL LINKS:\n' +
    '• Creative Direction & "Do\'s & Don\'ts" Video Guide:\n  ' + guideUrl + '\n\n' +
    briefLineEn +
    '• Official High-Res noon Logos (Google Drive Folder):\n  ' + logoUrl + '\n\n' +
    '• Official noon Invoice Submission Portal (December):\n  ' + portalLink + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '⏳ ' + (++sec) + '. REVIEW & APPROVAL PROCESS:\n' +
    '• Do NOT post until your draft is approved.\n' +
    '• All content (video + caption) must be shared before posting.\n' +
    '• Posting allowed ONLY after explicit written approval from your contact.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '📦 ' + (++sec) + '. DELIVERABLES, PLATFORM, TIMELINE, PAYMENT & KPIs:\n' +
    '• Agreed Platform(s): ' + (I.platform || '[Platform]') + '\n' +
    '• TikTok: If applicable, share the Spark Code immediately after posting.\n' +
    '• Required Deliverables: 1 Short Video / Reel (9:16 vertical) + Companion Stories.\n' +
    '• Submit 2 Files: (1) Fully Edited Video (music/text/effects) + (2) RAW Footage (unedited, no filters/text).\n' +
    '• Draft Submission Deadline: ' + sub + ' (Explicit written approval required before posting).\n' +
    '• Scheduled Go Live Date: ' + live + '\n' +
    activePaymentPlainText(l, true, fee, null) +
    activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', true) +
    'Sender: ' + I.sender + ' — noon Marketing Team\n' +
    '================================================================================';
}

function buildBriefText(c, I, phase, dis, l) {
  phase = resolvePhaseForCountry(phase, I && I.country);
  if (c && c.brandProfile === 'dubai_mall') {
    return buildDubaiMallBriefText(c, I, phase, dis, l);
  }
  if (c && c.brandProfile === 'cutebee') {
    return buildCutebeeBriefText(c, I, phase, dis, l);
  }
  if (c && (c.brandProfile === 'noon_jan2027' || c.id === 'jan2027')) {
    return buildJan2027BriefText(c, I, phase, dis, l);
  }
  if (c && (c.brandProfile === 'noon_dec' || c.id === 'dec2026')) {
    return buildDecBriefText(c, I, phase, dis, l);
  }
  var p = phase[l];
  var isYfsHype = phase && phase.secondaryCode === 'YFS2026';
  var phaseDefCode = (phase && phase.promoCode) ? phase.promoCode : defaultCodeFor(I.country, c, I.phaseIx);
  var effectiveCode = (I.code && I.code.trim() && I.code.trim() !== '{CODE}' && I.code.indexOf('ضع الكود') === -1 && I.code.indexOf('put the code') === -1)
    ? I.code.trim()
    : phaseDefCode;
  var hasCode = !!(effectiveCode && effectiveCode.trim());
  var displayCode = hasCode ? effectiveCode.trim() : (l === 'ar' ? '[ضع الكود هنا]' : '[put the code here]');
  var actionText = stripHtml((p.action || '').replace(/\{CODE\}/g, displayCode));
  var offerText = stripHtml((dis[l] || '').replace(/\{CODE\}/g, displayCode));
  var angles = p.msg || '';

  var countryTagMap = { QA: '@noon_qar', KW: '@noon_kuwt', BH: '@noon.bahr', OM: '@noon_omn', AE: '@noon_uae', SA: '@noon_ksa' };
  var countryUrlMap = {
    QA: 'https://www.instagram.com/noon_qar/',
    KW: 'https://www.instagram.com/noon_kuwt/',
    BH: 'https://www.instagram.com/noon.bahr/',
    OM: 'https://www.instagram.com/noon_omn/',
    AE: 'https://www.instagram.com/noon_uae/',
    SA: 'https://www.instagram.com/noon_ksa/'
  };
  var countryNameMap = {
    QA: { ar: 'قطر 🇶🇦', en: 'Qatar 🇶🇦' },
    KW: { ar: 'الكويت 🇰🇼', en: 'Kuwait 🇰🇼' },
    BH: { ar: 'البحرين 🇧🇭', en: 'Bahrain 🇧🇭' },
    OM: { ar: 'عُمان 🇴🇲', en: 'Oman 🇴🇲' },
    AE: { ar: 'الإمارات العربية المتحدة 🇦🇪', en: 'United Arab Emirates 🇦🇪' },
    SA: { ar: 'السعودية 🇸🇦', en: 'Saudi Arabia 🇸🇦' }
  };
  var cTag = countryTagMap[I.country] || '@noon';
  var cUrl = countryUrlMap[I.country] || 'https://www.instagram.com/noon/';
  var cName = countryNameMap[I.country] ? countryNameMap[I.country][l] : I.country;
  var hashtags = c.hashtags || '#noon #noonGCC #YellowFridaySale #noonYFS #YFS2026 #SingleDay1111 #الجمعة_الصفراء #عروض_نون #عروض_11_11';

  var guideUrl = c.guideUrl || 'https://drive.google.com/file/d/1P90keB5KUI1Why8l2_FqvuzxPBJ5mAK9/view';
  var briefUrl = (c && c.optionalPromo)
    ? ((l === 'ar' ? (c.briefUrlAr || c.briefUrl) : (c.briefUrlEn || c.briefUrl)) || '')
    : ((l === 'ar' ? (c.briefUrlAr || c.briefUrl) : (c.briefUrlEn || c.briefUrl)) || 'https://drive.google.com/file/d/1NPPoABim03gPoQCldtpanwKG--TRtTOV/view?usp=drive_link');
  var logoUrl = c.logoUrl || 'https://drive.google.com/drive/folders/17Mp6al1btsHeSDRo19z6J0DLT4177JAS';
  var portalLink = (c.portalUrl || 'https://noon-invoice.vercel.app/') + (c.monthEn ? ((c.portalUrl || '').indexOf('?') === -1 ? '?' : '&') + 'month=' + encodeURIComponent(c.monthEn) : '');
  var showPromoText = !(c && c.optionalPromo && !hasCode);

  var sub = dateStr(I.subDay, I.subMonth, l);
  var live = dateStr(I.liveDay, I.liveMonth, l);
  var fee = I.fee ? (I.fee + (l === 'ar' ? ' دولار / ما يعادلها بالعملة المحلية' : ' USD / Local Equivalent')) : (l === 'ar' ? '[المقابل المالي]' : '[Campaign Fee]');

  if (l === 'ar') {
    var codeSection = '';
    if (!showPromoText) {
      codeSection = '';
    } else if (phase && phase.secondaryCode) {
      if (isYfsHype) {
        codeSection = '🏆 2. القاعدة الذهبية — أكواد الحملة الإلزامية (كود التخفيض الحالي + تشويق وهايب كود الجمعة الصفراء على نون إكسبريس):\n' +
          '• كود الخصم الفعّال حالياً (خصم 15%): ' + displayCode + '\n' +
          '• كود الهايب للجمعة الصفراء (خصم 25% على نون إكسبريس من 19 نوفمبر): ' + phase.secondaryCode + '\n\n' +
          'تفاصيل العرض ونسب الخصم:\n' + offerText + '\n\n' +
          '🚨 شرط إلزامي لصانع المحتوى (التحدث عن الكودين معاً وعمل هايب لكود YFS2026 على نون إكسبريس):\n' +
          'في هذه الفترة (13 - 18 نوفمبر)، يجب عليك التحدث عن الكودين معاً بصوتك في الفيديو:\n' +
          '1. كود الخصم الفعّال (' + displayCode + '): كود شغال ومفعّل حالياً لخصم ثابت 15% على طلباتكم اليومية المعتادة.\n' +
          '2. كود الهايب والتشويق (' + phase.secondaryCode + '): عمل هايب وتشويق ضخم للإعلان أنه سينطلق رسمياً يوم 19 نوفمبر بخصم جبار 25% على منتجات نون إكسبريس (noon Express)! حث المتابعين على حفظ الكود وتجهيز سلاتهم من الآن.\n' +
          '* إلزامي التحدث عن الكودين معاً بصوتك في الفيديو وإظهارهما كنص بارز على الشاشة لـ 3 ثوانٍ على الأقل وفي أول سطرين من الكابشن والستوري.';
      } else {
        codeSection = '🏆 2. القاعدة الذهبية — أكواد الخصم والعروض الإلزامية:\n' +
          '• كود المؤثر الحصري (خصم 25%): ' + displayCode + '\n' +
          '• كود عروض التطبيق (اشترِ 1 واحصل على 1 مجاناً): ' + phase.secondaryCode + '\n\n' +
          'تفاصيل العرض ونسب الخصم:\n' + offerText + '\n\n' +
          '🚨 تنبيه إلزامي لصانع المحتوى (التحدث عن الكودين معاً بصوتك):\n' +
          'في هذه المرحلة (عروض 11.11)، يجب عليك التحدث عن الكودين معاً بصوتك في الفيديو وشرحهما للمتابعين:\n' +
          '1. كود المؤثر الحصري (' + displayCode + '): خصم 25% على إجمالي الطلب.\n' +
          '2. كود عروض التطبيق (' + phase.secondaryCode + '): عرض اشترِ 1 واحصل على 1 مجاناً على المنتجات المؤهلة.\n' +
          '* يُمنع الاكتفاء بكود واحد فقط، ويجب إظهار كلا الكودين في ترجمة الشاشة وأول سطرين من الكابشن والستوري.';
      }
    } else {
      codeSection = '🏆 2. القاعدة الذهبية — كود الخصم الإلزامي:\n' +
        '• كود الخصم: ' + displayCode + '\n\n' +
        'تفاصيل العرض:\n' + offerText + '\n\n' +
        'القاعدة الذهبية لاستخدام الكود:\n' +
        'يجب أن يظهر كود الخصم المخصص لك (' + displayCode + ') ويتم الترويج له في 4 مواضع بالتزامن:\n' +
        '1. منطوقاً بصوتك في الفيديو بوضوح.\n' +
        '2. مكتوباً على الشاشة في نص بارز لمدة 3 ثوانٍ على الأقل.\n' +
        '3. في أول سطرين من النص المكتوب (Caption) قبل زر "المزيد".\n' +
        '4. في قصص إنستغرام (Stories) مع ستيكر رابط مباشر للشراء.';
    }

    var spotTheBagText = '';
    var isSep = (c && c.monthEn && c.monthEn.toLowerCase().indexOf('sep') !== -1) || (c && c.id === 'sep2026') || (c && c.nameEn && c.nameEn.toLowerCase().indexOf('september') !== -1);
    if (I.country === 'BH' && isSep) {
      spotTheBagText = '\n--------------------------------------------------------------------------------\n' +
        '🚨 تحديث هام وإلزامي (خاص بمملكة البحرين) — فعالية SPOT THE BAG (#SpotTheNoonBag):\n' +
        '• الفكرة: 20 مروّجاً يحملون أكياس نون صفراء عملاقة عليها كود QR في أكبر المولات بالبحرين.\n' +
        '• الجائزة: الدخول في سحب رسمي للفوز بجهاز iPhone 18 Pro جديد لمن يمسح الكود.\n' +
        '• المطلوب: 1x فيديو ريلز/تيك توك حماسي للإعلان عن الفعالية وتحدي الجمهور + 1x ستوري تغطية حية يوم الفعالية.\n' +
        '• الهاشتاق المعتمد: #SpotTheNoonBag ومنشن لحساب @noon.bahr\n';
    }

    return '================================================================================\n' +
      'بريف المؤثرين الرسمي — شركة نون (noon GCC)\n' +
      c.nameAr + '\n' +
      'الدولة المستهدفة: ' + cName + (I.name ? ' | صانع المحتوى: ' + I.name : '') + '\n' +
      '================================================================================\n\n' +
      '🎯 1. نافذة الحملة والمرحلة المخصصة لك:\n' +
      '• المرحلة: ' + p.title + ' (' + p.date + ')\n' +
      '• الفئات المستهدفة: ' + p.categories + '\n' +
      '• متطلبات المحتوى والمهام:\n' +
      actionText + '\n\n' +
      (codeSection ? ('--------------------------------------------------------------------------------\n' + codeSection + '\n') : '') +
      spotTheBagText + '\n' +
      '--------------------------------------------------------------------------------\n' +
      '🎬 3. إرشادات تصوير الفيديو وقواعد العلامة التجارية الصارمة:\n' +
      '🚨 شروط إلزامية لاعتماد الفيديو:\n' +
      '1. توقيت ومدة ظهور اللوجو (5 ثوانٍ فقط):\n' +
      '   يجب أن يظهر لوجو نون في الثانية 3 أو 4 (00:03 - 00:05) ولمدة 5 ثوانٍ فقط ثم يختفي تماماً.\n' +
      '   (ممنوع تماماً ظهور اللوجو في أول ثانيتين للحفاظ على خطّاف عفوي طبيعي، وممنوع إبقاؤه ظاهراً طوال مدة الفيديو).\n\n' +
      '2. كرتونة / بوكس نون الأصفر:\n' +
      '   مرحب بظهور كرتونة نون والتحدث عنها أو تصوير فتح الصندوق (Unboxing) بسلاسة وعفوية في أي وقت من الاسكريبت.\n' +
      '   (إذا ظهر البوكس، ليس ممنوعاً وضع اللوجو معه؛ يمكن ظهورهما معاً باحترافية حسب سياق الفيديو).\n\n' +
      '3. كتابة اسم البراند بالإنجليزية:\n' +
      '   تُكتب كلمة noon دائماً بحروف صغيرة بالإنجليزية (noon وليس NOON أو Noon في النصوص والكابشن).\n\n' +
      '4. تسجيل شاشة التطبيق:\n' +
      '   إظهار تسجيل شاشة واقعي وعالي الدقة لتطبيق نون يوضح النقر على بنر الحملة وتطبيق كود الخصم في صفحة الدفع (ممنوع تصوير شاشة جوال بكاميرا أخرى).\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '✅ 4. قائمة افعل ولا تفعل لضمان قبول الفيديو (Do\'s & Don\'ts):\n' +
      'إرشادات وممارسات إلزامية (افعل ✓):\n' +
      '✓ ابدأ بخطّاف مشوق وعفوي في أول ثانيتين (مشكلة يومية، مظهر جمالي، أو صدمة السعر والتوفير).\n' +
      '✓ أظهر لوجو نون في الثانية 3 أو 4 (يظهر لمدة 5 ثوانٍ فقط ثم يختفي)، ومرحب بظهور الكرتونة أو فتح الصندوق.\n' +
      '✓ لا مانع من ظهور اللوجو مع الكرتونة في نفس المشهد إذا خدم سياق الاسكريبت.\n' +
      '✓ استخدم تسجيل شاشة مباشر وعالي النقاء لتطبيق نون يوضح بنر العروض وإدخال الكود.\n' +
      '✓ انطق كود الخصم بصوتك بوضوح وضعه في ترجمة الشاشة بحجم كبير لـ 3 ثوانٍ على الأقل (وفي 11.11 انطق واشرح الكودين معاً).\n\n' +
      'محظورات تؤدي لرفض الفيديو فوراً (لا تفعل ✗):\n' +
      '✗ لا تظهر لوجو نون في أول ثانيتين إطلاقاً، اترك البداية طبيعية وعفوية.\n' +
      '✗ لا تترك لوجو نون ظاهراً طوال مدة الفيديو (اللوجو يظهر لمدة 5 ثوانٍ فقط ثم يختفي).\n' +
      '✗ لا تصور شاشة جوال آخر بكاميرا خارجية (تسجيل الشاشة المباشر إلزامي).\n' +
      '✗ لا تكتفِ بوضع الكود في الكابشن فقط أو التحدث عن كود واحد في 11.11؛ النطق والعرض الشاشي إلزاميان.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🎨 5. التوجيه الإبداعي والعناصر الإلزامية في المحتوى:\n' +
      '• الرسائل الأساسية: التسوق عبر تطبيق نون | عروض حصرية داخل التطبيق | حمّل التطبيق للوصول للعروض | استخدم كود الخصم لتوفير إضافي.\n' +
      '• الأسلوب: سريع الإيقاع، مواكب للتريند، وخطّاف قوي (Hook) في أول ثانيتين إلى 3 ثوانٍ.\n' +
      '• التركيز: دمج نمط الحياة والقصة العفوية بدلاً من أسلوب الإعلانات التلفزيونية المباشرة.\n' +
      '• زوايا مقترحة للمحتوى: ' + angles + '\n' +
      '• الخطوط والترجمة: استخدم خطوط عربية واضحة ومقروءة بدون تعقيد مع تباين ألوان قوي وسهل القراءة.\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '👥 6. دعوات التعاون الإلزامية على إنستغرام (Instagram Collab Invites):\n' +
      'عند تجهيز المنشور وقبل النشر النهائي، أرسل دعوة تعاون رسمي (Collab Invite) للحسابات التالية:\n' +
      '1. حساب نون للدولة الخاصة بك (إلزامي):\n' +
      '   • ' + cTag + ': ' + cUrl + '\n' +
      '2. حسابات نون الرسمية الرئيسية (إلزامية لجميع المؤثرين):\n' +
      '   • حساب نون الأساسي (@noon): https://www.instagram.com/noon/\n' +
      '   • حساب نون الإمارات (@noon_uae): https://www.instagram.com/noon_uae/\n\n' +
      'الهاشتاقات المعتمدة للحملة:\n' +
      hashtags + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '🔗 7. روابط هامة ومستندات رسمية (روابط مباشرة قابلة للنسخ والاستخدام):\n' +
      '• رابط الدليل الإبداعي ومقطع "افعل ولا تفعل":\n' +
      '  ' + guideUrl + '\n\n' +
      (briefUrl ? ('• رابط ملف البريف الشامل الرسمي (PDF على Google Drive):\n' + '  ' + briefUrl + '\n\n') : '') +
      '• رابط تحميل شعارات ولوجو نون الرسمي عالي الدقة (Google Drive Folder):\n' +
      '  ' + logoUrl + '\n\n' +
      '• رابط بورتال إصدار وتسليم الفواتير (noon Invoice Portal):\n' +
      '  ' + portalLink + '\n\n' +
      '--------------------------------------------------------------------------------\n' +
      '📦 8. المخرجات والجدول الزمني وتفاصيل الدفع:\n' +
      '• المنصة المتفق عليها: ' + (I.platform || '[المنصة]') + '\n' +
      '• المخرجات المطلوبة: ريلز / فيديو قصير (التنسيق الأساسي) + ستوري مرافقة لكل فيديو برابط شراء مباشر.\n' +
      '• موعد تسليم مسودة الفيديو للمراجعة: ' + sub + ' (الموافقة المسبقة مطلوبة قبل النشر).\n' +
      '• موعد النشر بعد الموافقة: ' + live + '\n' +
      '• المقابل المالي المتفق عليه: ' + fee + '\n' +
      (isLegacyArchivedCampaign(c)
        ? ('• شروط الدفع: يتم التحويل إلى حسابك البنكي خلال 30 يوماً من انتهاء الحملة بعد تسليم الفاتورة عبر البورتال.\n' +
           '• مؤشر الأداء المستهدف (KPI): ' + kpiText(I.kpi, l).replace(/<[^>]+>/g, '') + '\n\n')
        : (activePaymentPlainText(l, false, null, null) + activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', true))) +
      'مرسل البريف: ' + I.sender + ' — فريق تسويق نون\n' +
      '================================================================================';
  }

  var codeSectionEn = '';
  if (!showPromoText) {
    codeSectionEn = '';
  } else if (phase && phase.secondaryCode) {
    if (isYfsHype) {
      codeSectionEn = '🏆 2. THE GOLDEN RULE — MANDATORY CAMPAIGN CODES (ACTIVE PROMO CODE + UPCOMING YFS HYPE CODE):\n' +
        '• Active Promo Code (15% OFF): ' + displayCode + '\n' +
        '• Upcoming YFS Hype Code (25% OFF on noon Express from Nov 19): ' + phase.secondaryCode + '\n\n' +
        'Offer Details & Discount Limits:\n' + offerText + '\n\n' +
        '🚨 MANDATORY CREATOR MANDATE (NOV 13 – 18) — SPEAK ABOUT BOTH CODES & HYPE UP YFS2026:\n' +
        'In this phase (Nov 13 – 18), you MUST speak about BOTH codes out loud in your video:\n' +
        '1. Active Code (' + displayCode + '): Currently active for flat 15% off regular daily orders.\n' +
        '2. Upcoming Hype Code (' + phase.secondaryCode + '): Build massive hype for the upcoming Yellow Friday Sale launching Nov 19 with 25% off exclusively on noon Express items! Urge followers to bookmark the code and build their noon Express wishlists.\n' +
        '* Speaking both codes aloud and displaying both on screen for 3+ seconds is mandatory.';
    } else {
      codeSectionEn = '🏆 2. THE GOLDEN RULE — DUAL PROMO CODES MANDATE:\n' +
        '• Creator Exclusive Code (25% OFF): ' + displayCode + '\n' +
        '• Onsite App Code (Buy 1 Get 1 Free): ' + phase.secondaryCode + '\n\n' +
        'Offer Details & Discount Limits:\n' + offerText + '\n\n' +
        '🚨 MANDATORY CREATOR REQUIREMENT (SPEAK ABOUT BOTH CODES IN VIDEO):\n' +
        'In this phase (11.11 Single\'s Day), you MUST speak about BOTH codes aloud in your video and explain both offers:\n' +
        '1. Creator Code (' + displayCode + '): 25% OFF your order.\n' +
        '2. Onsite Code (' + phase.secondaryCode + '): Buy 1 Get 1 Free on eligible items.\n' +
        '* Mentioning only one code is strictly prohibited. Both codes must be spoken aloud in the video, shown on screen for 3+ seconds, in the first two caption lines, and in Stories.';
    }
  } else {
    codeSectionEn = '🏆 2. THE GOLDEN RULE — PROMO CODE MANDATE:\n' +
      '• Mandatory Promo Code: ' + displayCode + '\n\n' +
      'Offer Details:\n' + offerText + '\n\n' +
      'The Golden Rule for Promo Code Execution:\n' +
      'Your discount code (' + displayCode + ') MUST appear across all 4 touchpoints simultaneously:\n' +
      '1. Spoken Audio in Video: Clearly pronounced aloud with your voice.\n' +
      '2. On-Screen Text: High-contrast overlay text displayed for at least 3 seconds.\n' +
      '3. First Two Lines of Caption: Placed clearly in caption preview before "more".\n' +
      '4. Instagram Story Link Sticker: Companion story with direct link sticker to noon.';
  }

  var spotTheBagTextEn = '';
  var isSepEn = (c && c.monthEn && c.monthEn.toLowerCase().indexOf('sep') !== -1) || (c && c.id === 'sep2026') || (c && c.nameEn && c.nameEn.toLowerCase().indexOf('september') !== -1);
  if (I.country === 'BH' && isSepEn) {
    spotTheBagTextEn = '\n--------------------------------------------------------------------------------\n' +
      '🚨 CRITICAL MANDATORY EVENT (BAHRAIN ONLY) — SPOT THE BAG (#SpotTheNoonBag):\n' +
      '• Concept: 20 roaming ushers carrying giant yellow noon bags with a massive QR code across top Bahrain malls.\n' +
      '• Reward: Shoppers scan the QR code to enter the draw for a new iPhone 18 Pro.\n' +
      '• Deliverables: 1x energetic announcement Reel/TikTok challenging audience to spot ushers + 1x live story on event day.\n' +
      '• Official Hashtag: #SpotTheNoonBag with tag @noon.bahr\n';
  }

  return '================================================================================\n' +
    'OFFICIAL INFLUENCER BRIEF — NOON GCC\n' +
    c.nameEn + '\n' +
    'Target Territory: ' + cName + (I.name ? ' | Creator: ' + I.name : '') + '\n' +
    '================================================================================\n\n' +
    '🎯 1. CAMPAIGN WINDOW & ASSIGNED PHASE:\n' +
    '• Phase: ' + p.title + ' (' + p.date + ')\n' +
    '• Featured Categories: ' + p.categories + '\n' +
    '• Content Requirements & Deliverables:\n' +
    actionText + '\n\n' +
    (codeSectionEn ? ('--------------------------------------------------------------------------------\n' + codeSectionEn + '\n') : '') +
    spotTheBagTextEn + '\n' +
    '--------------------------------------------------------------------------------\n' +
    '🎬 3. STRICT BRAND VIDEO PRODUCTION GUIDELINES:\n' +
    '🚨 Mandatory Video Approval Guidelines:\n' +
    '1. Logo Timing & Duration (5 Seconds Only):\n' +
    '   The official noon logo must appear specifically at second 3 or 4 (00:03 - 00:05) for ONLY 5 seconds then disappear.\n' +
    '   (Strictly NO logo in the first 2 seconds 00:00 - 00:02 to maintain organic hook; strictly do NOT keep logo visible throughout the entire video).\n\n' +
    '2. noon Delivery Box:\n' +
    '   You are welcome to feature the yellow noon delivery box, talk about it, or film an unboxing naturally at any suitable point in your script.\n' +
    '   (If the box appears, it is NOT forbidden to show the logo with it; both can appear together naturally according to video context).\n\n' +
    '3. Brand Name Typography:\n' +
    '   Always type "noon" entirely in lowercase letters (strictly "noon", never "NOON" or "Noon" in captions or on-screen text).\n\n' +
    '4. Direct App Screen Recording:\n' +
    '   Include a crisp, authentic screen recording of the noon app demonstrating banner navigation, product selection, and checkout promo code entry (never film another phone with an external camera).\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '✅ 4. CREATIVE DO\'S & DON\'TS CHECKLIST:\n' +
    'Mandatory Best Practices (DO ✓):\n' +
    '✓ Hook viewers in 00:00 - 00:02 with relatable real-life problem or shocking discount news.\n' +
    '✓ Introduce noon logo at second 3 or 4 (for 5 seconds only then hide it); unboxings and featuring the noon box are welcome.\n' +
    '✓ You MAY show the box and logo together whenever natural to your script.\n' +
    '✓ Include clean native in-app screen recording showing banner and promo code.\n' +
    '✓ Pronounce promo code aloud with your voice and display text for 3+ seconds (during 11.11, speak & explain BOTH codes).\n\n' +
    'Immediate Rejection Triggers (DON\'T ✗):\n' +
    '✗ Do NOT flash noon logo in the first 2 seconds; keep the opening 100% organic.\n' +
    '✗ Do NOT keep the noon logo visible throughout the entire video (allowed for 5 seconds only).\n' +
    '✗ Do NOT film an external phone screen with an outside camera.\n' +
    '✗ Do NOT hide code in caption only or mention only one code during 11.11; spoken audio and on-screen text for BOTH codes are mandatory.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🎨 5. CREATIVE DIRECTION & MANDATORY ELEMENTS:\n' +
    '• Key Messaging: Shop directly through noon app | Exclusive in-app deals | Download app to access offers | Use code for extra savings.\n' +
    '• Tone: Fast-paced, trend-driven, strong hook in first 2-3 seconds.\n' +
    '• Focus: Relatable lifestyle integration over hard selling.\n' +
    '• Suggested Creative Angles: ' + angles + '\n' +
    '• Typography & Subtitles: Use clean, bold, highly legible fonts with strong contrast and subtle drop-shadow.\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '👥 6. MANDATORY INSTAGRAM COLLAB INVITES:\n' +
    'Prior to posting, send official Instagram Collab Invites to the following accounts:\n' +
    '1. Territory Account (Mandatory for your country):\n' +
    '   • ' + cTag + ': ' + cUrl + '\n' +
    '2. Official Main noon Accounts (Mandatory for all creators across all markets):\n' +
    '   • Main noon (@noon): https://www.instagram.com/noon/\n' +
    '   • noon UAE (@noon_uae): https://www.instagram.com/noon_uae/\n\n' +
    'Official Campaign Hashtags:\n' +
    hashtags + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '🔗 7. ESSENTIAL OFFICIAL LINKS (COPYABLE DIRECT URLS):\n' +
    '• Creative Direction & "Do\'s & Don\'ts" Video Guide:\n' +
    '  ' + guideUrl + '\n\n' +
    (briefUrl ? ('• Full Campaign PDF Brief (Google Drive Link):\n' + '  ' + briefUrl + '\n\n') : '') +
    '• Official High-Res noon Logos (Google Drive Folder):\n' +
    '  ' + logoUrl + '\n\n' +
    '• Official Creator Invoice Submission Portal:\n' +
    '  ' + portalLink + '\n\n' +
    '--------------------------------------------------------------------------------\n' +
    '📦 8. DELIVERABLES, TIMELINE & PAYMENT:\n' +
    '• Agreed Platform(s): ' + (I.platform || '[Platform]') + '\n' +
    '• Required Deliverables: Reel / Short Video (Primary) + Companion Story with direct purchase link sticker.\n' +
    '• Submission Deadline: ' + sub + ' (Final approval required before going live).\n' +
    '• Scheduled Live Date: ' + live + '\n' +
    '• Campaign Fee: ' + fee + '\n' +
    (isLegacyArchivedCampaign(c)
      ? ('• Payment Terms: Transferred to bank account within 30 days after campaign ends and invoice submission.\n' +
         '• Target KPI: ' + kpiText(I.kpi, l).replace(/<[^>]+>/g, '') + '\n\n')
      : (activePaymentPlainText(l, false, null, null) + activeKpiTermsBlock(I.kpi, l, 'noon', 'فريق نون', true))) +
    'Sender: ' + I.sender + ' — noon Marketing Team\n' +
    '================================================================================';
}

function generateAllOutputs(data, body) {
  const STATIC = data && data.static ? data.static : {};
  const campaigns = Array.isArray(data && data.campaigns) ? data.campaigns : [];
  const campaignId = body && body.campaignId;
  const c = campaigns.find(x => x.id === campaignId) || pickDefaultCampaign(campaigns);
  if (!c) return null;

  const allowedCountries = (c && Array.isArray(c.countries) && c.countries.length)
    ? c.countries
    : ['QA', 'KW', 'BH', 'OM'];
  let country = String((body && body.country) || allowedCountries[0] || 'QA').trim().toUpperCase();
  if (allowedCountries.indexOf(country) === -1) {
    country = allowedCountries[0];
  }
  const phaseIxRaw = parseInt(
    (body && body.phaseIx !== undefined) ? body.phaseIx : ((body && body.phaseIndex !== undefined) ? body.phaseIndex : '0'),
    10
  );
  const phaseIx = Number.isNaN(phaseIxRaw) || phaseIxRaw < 0 ? 0 : phaseIxRaw;
  const rawCode = body && body.code !== undefined ? String(body.code).trim() : '';
  const defCode = defaultCodeFor(country, c, phaseIx);
  const resolvedCode = (rawCode && rawCode !== '{CODE}' && rawCode.indexOf('ضع الكود') === -1 && rawCode.indexOf('put the code') === -1)
    ? rawCode
    : defCode;

  const I = {
    name: esc(body && body.name ? String(body.name).trim() : ''),
    country,
    code: esc(resolvedCode),
    phaseIx,
    platform: body && body.platform ? String(body.platform).trim() : '',
    subDay: esc(body && body.subDay ? String(body.subDay).trim() : ''),
    subMonth: (body && body.subMonth) ? String(body.subMonth) : '01',
    liveDay: esc(body && body.liveDay ? String(body.liveDay).trim() : ''),
    liveMonth: (body && body.liveMonth) ? String(body.liveMonth) : '01',
    fee: esc(body && body.fee ? String(body.fee).trim() : ''),
    kpi: esc(body && body.kpi ? String(body.kpi).trim() : ''),
    sender: esc((body && body.sender ? String(body.sender).trim() : '') || c.sender || 'Mahmoud')
  };

  const rawPhase = (c.phases && c.phases[I.phaseIx]) || (c.phases && c.phases[0]) || { en: {}, ar: {} };
  const phase = resolvePhaseForCountry(rawPhase, country);
  const dis = (phase && phase.countryDiscounts && phase.countryDiscounts[country]) || (c.countryDiscounts && c.countryDiscounts[country]) || {};

  return {
    subjects: {
      'email-en': c.nameEn + ' | Collaboration Opportunity – ' + (COUNTRIES[country] || ''),
      'email-ar': c.nameAr,
      'brief-en': c.nameEn + ' — Influencer Brief',
      'brief-ar': c.nameAr + ' — بريف المؤثر',
      'brief-txt-en': c.nameEn + ' — Influencer Brief (Text)',
      'brief-txt-ar': c.nameAr + ' — بريف المؤثر (نصي)'
    },
    emailEn: buildEmail(c, I, phase, dis, 'en', STATIC),
    emailAr: buildEmail(c, I, phase, dis, 'ar', STATIC),
    briefEn: buildBrief(c, I, phase, dis, 'en', STATIC),
    briefAr: buildBrief(c, I, phase, dis, 'ar', STATIC),
    briefTxtEn: buildBriefText(c, I, phase, dis, 'en'),
    briefTxtAr: buildBriefText(c, I, phase, dis, 'ar')
  };
}

module.exports = {
  COUNTRIES,
  MONTHS_AR,
  MONTHS_EN,
  esc,
  hasCustomPromoInput,
  defaultCodeFor,
  dateStr,
  kpiText,
  isLegacyArchivedCampaign,
  getGccTodayIso,
  isCampaignExpired,
  isCampaignActiveNow,
  pickDefaultCampaign,
  jan2027TagInfo,
  jan2027KpiHtml,
  jan2027SectionBar,
  buildJan2027Email,
  buildJan2027Brief,
  buildJan2027BriefText,
  resolvePhaseForCountry,
  activePaymentHtml,
  activePaymentBriefInline,
  activePaymentPlainText,
  activeKpiTermsBlock,
  phaseBox,
  discountBox,
  decDiscountBox,
  spotTheBagBox,
  decBrandGuidelinesBox,
  brandGuidelinesBox,
  collabAndHashtagsBox,
  decOptionalBriefBlock,
  buildDecEmail,
  buildEmail,
  buildDecBrief,
  buildBrief,
  stripHtml,
  buildDecBriefText,
  buildBriefText,
  generateAllOutputs
};
