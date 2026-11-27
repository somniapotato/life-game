"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatNumber = formatNumber;
exports.formatCompact = formatCompact;
exports.formatMoney = formatMoney;
exports.formatPercent = formatPercent;
exports.formatAge = formatAge;
exports.signed = signed;
exports.truncate = truncate;
exports.pluralYears = pluralYears;
function formatNumber(value) {
    if (!Number.isFinite(value))
        return '—';
    const rounded = Math.round(value);
    const sign = rounded < 0 ? '-' : '';
    const digits = String(Math.abs(rounded));
    return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function formatCompact(value) {
    if (!Number.isFinite(value))
        return '—';
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 100000000)
        return `${sign}${(abs / 100000000).toFixed(2)} 亿`;
    if (abs >= 10000)
        return `${sign}${(abs / 10000).toFixed(1)} 万`;
    return sign + formatNumber(abs);
}
/** 金额以 PPP 国际元计，超过万/亿时缩写。 */
function formatMoney(value) {
    return formatCompact(value);
}
function formatPercent(value, digits = 2) {
    if (!Number.isFinite(value))
        return '—';
    return `${(value * 100).toFixed(digits)}%`;
}
function formatAge(age) {
    const rounded = Math.round(age * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
function signed(value) {
    return value > 0 ? `+${value}` : String(value);
}
function truncate(text, max = 72) {
    return text.length > max ? `${text.slice(0, max)}…` : text;
}
function pluralYears(n) {
    return `${Math.abs(n).toFixed(1)} 年`;
}
