// Рендеры шаблонов подписи. Вёрстка — email-safe: таблицы, инлайн-стили,
// atributes width/height (важно для Outlook на Windows, движок Word).
//
// Изменение макета шаблона выполняется правкой этого файла (через Claude).
// Настройки соцсетей и ссылок хранятся в data/templates.json и меняются в интерфейсе.

// Каталог поддерживаемых соцсетей: иконки лежат в assets/icons/social/.
export const NETWORKS = [
  { id: 'linkedin',  label: 'LinkedIn',  icon: 'assets/icons/social/linkedin.png' },
  { id: 'telegram',  label: 'Telegram',  icon: 'assets/icons/social/telegram.png' },
  { id: 'whatsapp',  label: 'WhatsApp',  icon: 'assets/icons/social/whatsapp.png' },
  { id: 'instagram', label: 'Instagram', icon: 'assets/icons/social/instagram.png' },
  { id: 'facebook',  label: 'Facebook',  icon: 'assets/icons/social/facebook.png' },
  { id: 'youtube',   label: 'YouTube',   icon: 'assets/icons/social/youtube.png' },
  { id: 'vk',        label: 'VK Video',  icon: 'assets/icons/social/vk.png' },
  { id: 'twitter',   label: 'Twitter/X', icon: 'assets/icons/social/twitter.png' },
];

// Поля сотрудника, которые администратор может пометить обязательными в шаблоне.
export const EMPLOYEE_FIELDS = [
  { id: 'firstName',  label: 'Имя' },
  { id: 'lastName',   label: 'Фамилия' },
  { id: 'position',   label: 'Должность' },
  { id: 'department', label: 'Отдел' },
  { id: 'mobile',     label: 'Мобильный телефон' },
  { id: 'email',      label: 'Email' },
  { id: 'photo',      label: 'Фотография' },
];

// Незаполненные обязательные поля шаблона — пока список не пуст,
// кнопки установки подписи неактивны.
export function missingRequired(template, employee) {
  const req = template.config.required || [];
  return EMPLOYEE_FIELDS.filter((f) => {
    if (!req.includes(f.id)) return false;
    if (f.id === 'photo') return !employee.photo;
    return !String(employee[f.id] || '').trim();
  });
}

// Конфиг по умолчанию для нового шаблона, создаваемого администратором.
export function defaultTemplateConfig() {
  return {
    required: ['firstName', 'lastName', 'position', 'email'],
    greeting: 'С уважением,',
    greetingEn: 'Best regards,',
    companyName: 'EstateCRM',
    logo: { src: 'assets/logo.png', width: 169, height: 29, alt: 'EstateCRM', href: 'https://www.estatecrm.io' },
    companyPhone: '+7 495 256-22-25',
    website: { label: 'www.estatecrm.io', url: 'https://www.estatecrm.io' },
    colors: { accent: '#1D325C', text: '#212121' },
    socials: NETWORKS.map((n) => ({ network: n.id, enabled: false, url: '', perEmployee: false })),
    button: {
      enabled: false,
      image: 'assets/icons/zoom-button.png',
      width: 174,
      height: 39,
      url: '',
      alt: 'Meet me on Zoom',
    },
  };
}

export function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function telHref(phone) {
  return 'tel:' + String(phone || '').replace(/[^+\d]/g, '');
}

// Единый формат отображения российских номеров: +7 XXX XXX-XX-XX.
// Номера в другом формате (иностранные, с добавочными) выводятся как введены.
export function formatPhone(phone) {
  const raw = String(phone || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (/^[78]\d{10}$/.test(digits)) {
    const d = '7' + digits.slice(1);
    return `+7 ${d.slice(1, 4)} ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
  }
  return raw;
}

function absUrl(path, baseUrl) {
  if (!path) return '';
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return baseUrl + path;
}

function photoUrl(employee, baseUrl) {
  if (!employee.photo) return '';
  const url = absUrl(employee.photo, baseUrl);
  if (/^(blob:|data:)/.test(employee.photo)) return url;
  const v = employee.photoVersion || 1;
  return v > 1 ? `${url}?v=${v}` : url;
}

// Активные соцсети шаблона с учётом персональных ссылок сотрудника.
export function resolvedSocials(template, employee) {
  const list = [];
  for (const s of template.config.socials || []) {
    if (!s.enabled) continue;
    const net = NETWORKS.find(n => n.id === s.network);
    if (!net) continue;
    let url = s.url;
    if (s.perEmployee && employee && employee.socials && employee.socials[s.network]) {
      url = employee.socials[s.network];
    }
    if (!url) continue;
    list.push({ ...net, url });
  }
  return list;
}

const FONT = "Arial,Helvetica,sans-serif";

// Основной рендер — воспроизводит образец EstateCRM (WiseStamp):
// приветствие, логотип, карточка (фото + имя/должность + соцсети),
// контакты между двумя линиями, кнопка видеозвонка.
function renderEstateCrmClassic(template, employee, baseUrl, opts = {}) {
  const cfg = template.config;
  const fam = opts.fontFamily || FONT;
  const k = (opts.fontSize || 14) / 14;
  const px = (n) => Math.max(10, Math.round(n * k));
  const accent = cfg.colors?.accent || '#1D325C';
  const textColor = cfg.colors?.text || '#212121';
  const fullName = `${employee.firstName} ${employee.lastName}`.trim();
  const photo = photoUrl(employee, baseUrl);
  const socials = resolvedSocials(template, employee);

  const linkStyle = `font-family:${fam};color:${textColor};text-decoration:none;`;
  const iconImg = (icon, alt) =>
    `<img src="${absUrl(icon, baseUrl)}" width="13" height="13" alt="${alt}" style="width:13px;height:13px;border:0;vertical-align:middle;"><!--[if mso]><span>&nbsp;</span><![endif]-->`;

  // Контактная строка: каждый элемент — атомарная мини-таблица (align=left).
  // Такие блоки переносятся на новую строку ЦЕЛИКОМ (иконка вместе с текстом),
  // даже если почтовая программа вычистит запреты переносов у текста —
  // это надёжнее спанов с white-space:nowrap.
  const contactItem = (icon, alt, href, text) =>
    `<table align="left" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr><td style="font-family:${fam};font-size:${px(12)}px;line-height:1.5;color:${textColor};white-space:nowrap;padding:0 12px 2px 0;">${iconImg(icon, alt)}<a href="${href}" target="_blank" rel="nofollow noreferrer" style="${linkStyle}"><span style="color:${textColor};white-space:nowrap;">&nbsp;${escapeHtml(text)}</span></a></td></tr></table>`;

  const contactItems = [];
  if (cfg.companyPhone) {
    contactItems.push(contactItem('assets/icons/phone.png', 'тел', telHref(cfg.companyPhone), formatPhone(cfg.companyPhone)));
  }
  if (employee.mobile) {
    contactItems.push(contactItem('assets/icons/mobile.png', 'моб', telHref(employee.mobile), formatPhone(employee.mobile)));
  }
  if (cfg.website && cfg.website.url) {
    contactItems.push(contactItem('assets/icons/globe.png', 'сайт', escapeHtml(cfg.website.url), cfg.website.label || cfg.website.url));
  }
  const contactsLine1 = contactItems.join('');
  const contactsLine2 = employee.email
    ? contactItem('assets/icons/email.png', 'email', `mailto:${escapeHtml(employee.email)}`, employee.email)
    : '';

  // Иконки соцсетей — ячейки одной строки таблицы: строка таблицы не переносится,
  // поэтому иконки всегда стоят в один горизонтальный ряд (и на мобильных).
  const socialsHtml = socials.length
    ? `<table cellpadding="0" cellspacing="0" border="0" align="right" style="border-collapse:collapse;"><tr>${socials.map(s =>
      `<td style="padding:0 0 0 6px;"><a href="${escapeHtml(s.url)}" target="_blank" rel="nofollow noreferrer" style="text-decoration:none;"><img src="${absUrl(s.icon, baseUrl)}" width="25" height="25" alt="${s.label}" style="width:25px;height:25px;border:0;display:block;"></a></td>`
    ).join('')}</tr></table>`
    : '';

  // Должность и компания: соединяем запятой, только если есть обе части
  const titleLine = [employee.position, cfg.companyName]
    .filter(Boolean).map(escapeHtml).join(', ');

  // Блок контактов: пустые строки не рендерим; без контактов — нет и линий
  const contactsRows = [];
  if (contactsLine1) contactsRows.push(`<tr><td style="padding:0;">${contactsLine1}</td></tr>`);
  if (contactsLine2) contactsRows.push(`<tr><td style="padding:${contactsLine1 ? '4px' : '0'} 0 0 0;">${contactsLine2}</td></tr>`);
  const contactsBlock = contactsRows.length
    ? `<tr><td colspan="2" style="border-top:2px solid ${accent};border-bottom:2px solid ${accent};padding:10px 0;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${contactsRows.join('\n')}</table>
</td></tr>`
    : '';

  // Начало подписи — ОБЫЧНЫЕ абзацы (plain text), вне таблицы: пустая строка,
  // «полосочка», пустая строка, «С уважением, …». В письме их можно
  // редактировать и удалять построчно, как обычный текст.
  const pStyle = `margin:0;font-family:${fam};font-size:${px(14)}px;line-height:1.4;color:${textColor};`;
  const head = `<p style="${pStyle}">&nbsp;</p>
<p style="${pStyle}">—</p>
<p style="${pStyle}">&nbsp;</p>`
    + (cfg.greeting
      ? `
<p style="margin:0 0 14px 0;font-family:${fam};font-size:${px(14)}px;line-height:1.4;color:${textColor};">${escapeHtml(cfg.greeting)}<br>${escapeHtml(fullName)}</p>`
      : '');

  let logoSrc = cfg.logo && cfg.logo.src ? absUrl(cfg.logo.src, baseUrl) : '';
  if (logoSrc && cfg.logo.v > 1 && !/^(data:|blob:)/.test(cfg.logo.src)) logoSrc += `?v=${cfg.logo.v}`;
  const logo = logoSrc
    ? `<tr><td style="padding:0 0 16px 0;"><a href="${escapeHtml(cfg.logo.href || '#')}" target="_blank" rel="nofollow noreferrer" style="text-decoration:none;"><img src="${logoSrc}" width="${cfg.logo.width}" height="${cfg.logo.height}" alt="${escapeHtml(cfg.logo.alt || '')}" style="border:0;display:block;width:${cfg.logo.width}px;height:${cfg.logo.height}px;"></a></td></tr>`
    : '';

  const photoCell = photo
    ? `<td width="65" valign="top" style="width:65px;vertical-align:top;"><img src="${photo}" width="65" height="65" alt="Фото" style="display:block;width:65px;height:65px;border-radius:0;"></td>`
    : '';

  const socialsCell = socialsHtml
    ? `<td valign="bottom" align="right" style="vertical-align:bottom;text-align:right;padding:0 0 12px 30px;">${socialsHtml}</td>`
    : '';

  const button = cfg.button && cfg.button.enabled && cfg.button.url
    ? `<tr><td style="padding:16px 0 0 0;"><a href="${escapeHtml(cfg.button.url)}" target="_blank" rel="nofollow noreferrer" style="text-decoration:none;display:block;font-size:0;"><img src="${absUrl(cfg.button.image, baseUrl)}" width="${cfg.button.width}" height="${cfg.button.height}" alt="${escapeHtml(cfg.button.alt || '')}" style="border:0;display:block;width:${cfg.button.width}px;height:${cfg.button.height}px;"></a></td></tr>`
    : '';

  return `<div dir="ltr">${head}<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
${logo}<tr><td><table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:${fam};color:${textColor};">
<tr>${photoCell}<td valign="top" style="vertical-align:top;${photo ? 'padding:0 0 0 12px;' : ''}">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
<tr><td style="font-family:${fam};line-height:1.1;padding:0 0 12px 0;"><p style="margin:0;line-height:1.12;"><span style="font-weight:bold;font-family:${fam};color:${accent};font-size:${px(18)}px;white-space:nowrap;">${escapeHtml(fullName)}</span>${titleLine ? `<br><span style="font-weight:bold;font-family:${fam};color:${textColor};font-size:${px(14)}px;">${titleLine}</span>` : ''}</p></td>
${socialsCell}</tr>
${contactsBlock}
</table>
</td></tr>
</table></td></tr>
${button}</table></div>`;
}

// Фирменный макет 2026: знак компании 64×64 слева, справа имя, должность,
// телефоны, сайт и email. Шрифт и размеры фиксированы макетом, поэтому opts
// не используются; фото, соцсети, цвета и кнопка в этом макете не выводятся.
function brandLines(template, employee) {
  const cfg = template.config;
  const phones = [cfg.companyPhone, employee.mobile].filter(Boolean).map(formatPhone);
  return {
    fullName: `${employee.firstName} ${employee.lastName}`.trim(),
    title: [employee.position, cfg.companyName].filter(Boolean).join(', '),
    phones,
    site: cfg.website && cfg.website.url
      ? { url: cfg.website.url, label: cfg.website.label || cfg.website.url } : null,
    email: employee.email || '',
  };
}

// Размеры заданы явно у каждой строки: без этого почтовая программа подставляет
// свой, и приветствие расходится с контактами. 12pt — стандарт Outlook.
const BRAND_FONT = 'font-family:Helvetica,Arial,sans-serif;';
const BRAND_TEXT = `${BRAND_FONT}font-size:12pt;line-height:17pt;`;
const BRAND_NAME = `${BRAND_FONT}font-size:14pt;line-height:19pt;`;

function renderBrandCompact(template, employee, baseUrl) {
  const cfg = template.config;
  const { fullName, title, phones, site, email } = brandLines(template, employee);
  const link = (href, text) =>
    `<a href="${escapeHtml(href)}" style="color:#6f758c;text-decoration:none;white-space:nowrap;">${escapeHtml(text)}</a>`;
  const row = (html) => (html ? `<div style="${BRAND_TEXT}color:#6f758c;">${html}</div>` : '');

  const phonesHtml = phones.map((p) => link(telHref(p), p)).join(' &middot; ');
  const webHtml = [
    site && link(site.url, site.label),
    email && link(`mailto:${email}`, email),
  ].filter(Boolean).join(' &middot; ');

  let logoSrc = cfg.logo && cfg.logo.src ? absUrl(cfg.logo.src, baseUrl) : '';
  if (logoSrc && cfg.logo.v > 1 && !/^(data:|blob:)/.test(cfg.logo.src)) logoSrc += `?v=${cfg.logo.v}`;
  const { width: w, height: h } = cfg.logo || {};
  const logoCell = logoSrc
    ? `<td width="${w}" valign="middle" style="width:${w}px;padding:0;vertical-align:middle;"><a href="${escapeHtml(cfg.logo.href || '#')}" style="text-decoration:none;"><img src="${escapeHtml(logoSrc)}" width="${w}" height="${h}" alt="${escapeHtml(cfg.logo.alt)}" style="display:block;width:${w}px;height:${h}px;border:0;"></a></td>`
    : '';
  const greeting = cfg.greeting
    ? `<div style="${BRAND_TEXT}">${escapeHtml(cfg.greeting)}<br>${escapeHtml(fullName)}</div><div style="${BRAND_TEXT}">&nbsp;</div>`
    : '';

  // Первая строка — пустая: отделяет подпись от текста письма.
  return `<div style="${BRAND_TEXT}">&nbsp;</div>`
    + `<div style="${BRAND_TEXT}"><div style="${BRAND_TEXT}">&mdash;</div><div style="${BRAND_TEXT}">&nbsp;</div>${greeting}`
    + `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tbody><tr>${logoCell}`
    + `<td valign="middle" style="padding:0 0 0 ${logoCell ? 14 : 0}px;vertical-align:middle;${BRAND_TEXT}">`
    + `<div style="${BRAND_NAME}"><b>${escapeHtml(fullName)}</b></div>`
    + `${row(escapeHtml(title))}${row(phonesHtml)}${row(webHtml)}</td></tr></tbody></table></div>`;
}

function plainBrandCompact(template, employee) {
  const { fullName, title, phones, site, email } = brandLines(template, employee);
  const greeting = template.config.greeting ? [template.config.greeting, fullName, ''] : [];
  const card = [
    fullName, title, phones.join(' · '),
    [site && site.label, email].filter(Boolean).join(' · '),
  ].filter(Boolean);
  return ['', '—', '', ...greeting, ...card, ''].join('\n');
}

const RENDERERS = {
  'estatecrm-classic': renderEstateCrmClassic,
  'brand-compact': renderBrandCompact,
};

// Макет с фиксированным оформлением: выбор шрифта, соцсети, цвета и кнопка
// на подпись не влияют, интерфейс их не показывает.
export function isFixedDesign(template) {
  return template.renderer === 'brand-compact';
}

export function renderSignature(template, employee, baseUrl, opts) {
  const renderer = RENDERERS[template.renderer];
  if (!renderer) throw new Error(`Неизвестный рендер шаблона: ${template.renderer}`);
  return renderer(template, employee, baseUrl, opts);
}

// Текстовая версия — попадает в буфер обмена как text/plain (запасной вариант).
export function renderPlainText(template, employee) {
  if (template.renderer === 'brand-compact') return plainBrandCompact(template, employee);
  const cfg = template.config;
  const lines = [];
  if (cfg.greeting) lines.push(cfg.greeting, `${employee.firstName} ${employee.lastName}`.trim(), '');
  else lines.push(`${employee.firstName} ${employee.lastName}`.trim());
  lines.push(`${employee.position || ''}${cfg.companyName ? ', ' + cfg.companyName : ''}`);
  const contacts = [];
  if (cfg.companyPhone) contacts.push(cfg.companyPhone);
  if (employee.mobile) contacts.push(employee.mobile);
  if (cfg.website && cfg.website.label) contacts.push(cfg.website.label);
  if (contacts.length) lines.push(contacts.join('  |  '));
  if (employee.email) lines.push(employee.email);
  return lines.join('\n');
}

// Полный HTML-документ (для скачивания .htm под Outlook Windows).
export function fullHtmlDocument(signatureHtml, title) {
  return `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body>${signatureHtml}</body></html>`;
}
