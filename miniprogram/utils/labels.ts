import type { Career, Education, Focus } from '../engine/types';

export const EDUCATION_LABELS: Record<Education, string> = {
  noSchool: '没有正式上学',
  primary: '小学',
  secondary: '中学',
  tertiary: '大学',
};

export const CAREER_LABELS: Record<Career, string> = {
  noJob: '还没有工作',
  agriculture: '农业',
  industry: '工业与手艺',
  services: '服务业',
  outside: '灵活就业',
  homework: '家务',
};

export const SEX_LABELS = {
  male: '男',
  female: '女',
} as const;

export const CAUSE_LABELS = {
  childhood: '幼年',
  illness: '疾病',
  later: '年老',
} as const;

export interface FocusOption {
  key: Focus;
  label: string;
  detail: string;
}

export const FOCUS_OPTIONS: FocusOption[] = [
  { key: 'balance', label: '平衡', detail: '健康 +1 · 幸福 +1 · 关系 +1' },
  { key: 'work', label: '工作', detail: '知识 +1 · 幸福 -2 · 健康 -1' },
  { key: 'family', label: '家庭', detail: '关系 +3 · 幸福 +1' },
  { key: 'health', label: '健康', detail: '健康 +3 · 幸福 +1' },
  { key: 'study', label: '学习', detail: '知识 +3 · 幸福 -1' },
  { key: 'hobbies', label: '爱好', detail: '幸福 +3 · 知识 +1' },
  { key: 'invest', label: '理财', detail: '知识 +1 · 幸福 +1' },
];

export const ERA_OPTIONS = [
  { key: 'today', label: '2026', sub: '现在' },
  { key: 'past', label: '1986', sub: '过去' },
  { key: 'future', label: '2066', sub: '未来' },
  { key: 'any', label: '随机', sub: '由种子决定' },
] as const;

export const MINUTES_OPTIONS = [
  { value: 30, label: '30 分钟' },
  { value: 60, label: '60 分钟' },
  { value: 90, label: '90 分钟' },
] as const;

export const WEIGHTING_OPTIONS = [
  { key: 'births', label: '按出生数' },
  { key: 'population', label: '按人口' },
] as const;

export function educationLabel(education: Education): string {
  return EDUCATION_LABELS[education] ?? education;
}

export function careerLabel(career: Career): string {
  return CAREER_LABELS[career] ?? career;
}

export function focusLabel(focus: Focus): string {
  return FOCUS_OPTIONS.find((item) => item.key === focus)?.label ?? focus;
}
