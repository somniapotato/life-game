"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEIGHTING_OPTIONS = exports.MINUTES_OPTIONS = exports.ERA_OPTIONS = exports.FOCUS_OPTIONS = exports.CAUSE_LABELS = exports.SEX_LABELS = exports.CAREER_LABELS = exports.EDUCATION_LABELS = void 0;
exports.educationLabel = educationLabel;
exports.careerLabel = careerLabel;
exports.focusLabel = focusLabel;
exports.EDUCATION_LABELS = {
    noSchool: '没有正式上学',
    primary: '小学',
    secondary: '中学',
    tertiary: '大学',
};
exports.CAREER_LABELS = {
    noJob: '还没有工作',
    agriculture: '农业',
    industry: '工业与手艺',
    services: '服务业',
    outside: '灵活就业',
    homework: '家务',
};
exports.SEX_LABELS = {
    male: '男',
    female: '女',
};
exports.CAUSE_LABELS = {
    childhood: '幼年',
    illness: '疾病',
    later: '年老',
};
exports.FOCUS_OPTIONS = [
    { key: 'balance', label: '平衡', detail: '健康 +1 · 幸福 +1 · 关系 +1' },
    { key: 'work', label: '工作', detail: '知识 +1 · 幸福 -2 · 健康 -1' },
    { key: 'family', label: '家庭', detail: '关系 +3 · 幸福 +1' },
    { key: 'health', label: '健康', detail: '健康 +3 · 幸福 +1' },
    { key: 'study', label: '学习', detail: '知识 +3 · 幸福 -1' },
    { key: 'hobbies', label: '爱好', detail: '幸福 +3 · 知识 +1' },
    { key: 'invest', label: '理财', detail: '知识 +1 · 幸福 +1' },
];
exports.ERA_OPTIONS = [
    { key: 'today', label: '2026', sub: '现在' },
    { key: 'past', label: '1986', sub: '过去' },
    { key: 'future', label: '2066', sub: '未来' },
    { key: 'any', label: '随机', sub: '由种子决定' },
];
exports.MINUTES_OPTIONS = [
    { value: 30, label: '30 分钟' },
    { value: 60, label: '60 分钟' },
    { value: 90, label: '90 分钟' },
];
exports.WEIGHTING_OPTIONS = [
    { key: 'births', label: '按出生数' },
    { key: 'population', label: '按人口' },
];
function educationLabel(education) {
    var _a;
    return (_a = exports.EDUCATION_LABELS[education]) !== null && _a !== void 0 ? _a : education;
}
function careerLabel(career) {
    var _a;
    return (_a = exports.CAREER_LABELS[career]) !== null && _a !== void 0 ? _a : career;
}
function focusLabel(focus) {
    var _a, _b;
    return (_b = (_a = exports.FOCUS_OPTIONS.find((item) => item.key === focus)) === null || _a === void 0 ? void 0 : _a.label) !== null && _b !== void 0 ? _b : focus;
}
