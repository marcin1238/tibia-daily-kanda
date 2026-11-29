export const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();

export const escapeMarkdown = value => clean(value).replace(/([*_`~|])/g, '\\$1').replace(/@/g, '@\u200b');
